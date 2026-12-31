/**
 * Handwriting scoring without stroke-order data.
 *
 * The target text is rendered as a bitmap mask and compared with a bitmap of
 * the learner's strokes, both at a small fixed resolution. Two numbers come out:
 * - coverage: how much of the letter the strokes went over
 * - precision: how much of the ink stayed on the letter
 * Each allows a small distance tolerance, so wobbly lines still count.
 */

export interface Point {
  /** 0..1 across the pad width. */
  x: number;
  /** 0..1 down the pad height. */
  y: number;
}
export type Stroke = Point[];

export interface Mask {
  w: number;
  h: number;
  data: Uint8Array;
}

export interface WritingScore {
  /** 0..100, the lower of coverage and precision. */
  score: number;
  coverage: number;
  precision: number;
  /** Target pixels the strokes missed, for drawing feedback. */
  missed: Mask;
}

/** A practised piece counts as written well at or above this score. */
export const PASS_SCORE = 70;

/** Height of the scoring grid in cells; width follows the pad's aspect ratio. */
export const GRID_H = 96;
/** Ink and letter stroke thickness, as a share of pad height. */
export const INK_WIDTH = 0.075;
/** How far a stroke may stray and still count, as a share of pad height. */
const TOLERANCE = 0.06;

/** Font size of the guide text, as a share of pad height. */
export const GUIDE_SIZE = 0.72;

export function count(m: Mask): number {
  let n = 0;
  for (let i = 0; i < m.data.length; i++) n += m.data[i];
  return n;
}

/** Square dilation (Chebyshev distance r), done as two separable passes. */
export function dilate(m: Mask, r: number): Mask {
  const { w, h, data } = m;
  const tmp = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r) && !v; k++) v = data[y * w + k];
      tmp[y * w + x] = v;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r) && !v; k++) v = tmp[k * w + x];
      out[y * w + x] = v;
    }
  }
  return { w, h, data: out };
}

/** Compare a stroke mask with a target mask of the same size. */
export function compareMasks(target: Mask, ink: Mask): WritingScore {
  const r = Math.max(1, Math.round(TOLERANCE * target.h));
  const nearTarget = dilate(target, r);
  const nearInk = dilate(ink, r);
  let inkTotal = 0;
  let inkOn = 0;
  let targetTotal = 0;
  let targetHit = 0;
  const missed = new Uint8Array(target.data.length);
  for (let i = 0; i < target.data.length; i++) {
    if (ink.data[i]) {
      inkTotal++;
      if (nearTarget.data[i]) inkOn++;
    }
    if (target.data[i]) {
      targetTotal++;
      if (nearInk.data[i]) targetHit++;
      else missed[i] = 1;
    }
  }
  const coverage = targetTotal ? targetHit / targetTotal : 0;
  const precision = inkTotal ? inkOn / inkTotal : 0;
  // The weaker of the two decides: a stray scribble across a letter covers
  // part of it with ink that mostly lands nearby, which an average would reward.
  return { score: Math.round(Math.min(coverage, precision) * 100), coverage, precision, missed: { w: target.w, h: target.h, data: missed } };
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function strokesBox(strokes: Stroke[]): Box | null {
  let b: Box | null = null;
  for (const s of strokes)
    for (const p of s) {
      if (!b) b = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      else {
        b.x0 = Math.min(b.x0, p.x);
        b.y0 = Math.min(b.y0, p.y);
        b.x1 = Math.max(b.x1, p.x);
        b.y1 = Math.max(b.y1, p.y);
      }
    }
  return b;
}

function maskBox(m: Mask): Box | null {
  let b: Box | null = null;
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++) {
      if (!m.data[y * m.w + x]) continue;
      const px = (x + 0.5) / m.w;
      const py = (y + 0.5) / m.h;
      if (!b) b = { x0: px, y0: py, x1: px, y1: py };
      else {
        b.x0 = Math.min(b.x0, px);
        b.y0 = Math.min(b.y0, py);
        b.x1 = Math.max(b.x1, px);
        b.y1 = Math.max(b.y1, py);
      }
    }
  return b;
}

/**
 * Move and scale strokes so their bounding box lines up with the target's,
 * keeping their proportions. Used when writing from memory, where the learner
 * has no guide to match position and size.
 */
export function fitStrokes(strokes: Stroke[], target: Mask, aspect: number): Stroke[] {
  const sb = strokesBox(strokes);
  const tb = maskBox(target);
  if (!sb || !tb) return strokes;
  // Work in a space where x and y have the same units (pad height = 1).
  const sw = (sb.x1 - sb.x0) * aspect;
  const sh = sb.y1 - sb.y0;
  const tw = (tb.x1 - tb.x0) * aspect;
  const th = tb.y1 - tb.y0;
  const k = Math.min(tw / Math.max(sw, 1e-3), th / Math.max(sh, 1e-3));
  const scx = ((sb.x0 + sb.x1) / 2) * aspect;
  const scy = (sb.y0 + sb.y1) / 2;
  const tcx = ((tb.x0 + tb.x1) / 2) * aspect;
  const tcy = (tb.y0 + tb.y1) / 2;
  return strokes.map((s) => s.map((p) => ({ x: (tcx + (p.x * aspect - scx) * k) / aspect, y: tcy + (p.y - scy) * k })));
}

function canvasMask(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Mask {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  draw(ctx);
  const px = ctx.getImageData(0, 0, w, h).data;
  const data = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) data[i] = px[i * 4 + 3] > 100 ? 1 : 0;
  return { w, h, data };
}

/** Scripts without capitals or a shared letter height: each piece is scaled to fill the square by itself. */
const fillsSquare = (text: string) => /^[\u3131-\u318e]$|[\u0600-\u06ff\u0900-\u0fff]/.test(text);

/**
 * Draws the target text centred in a w×h canvas; shared by the guide and the scorer so they line up.
 * A lone Hangul letter (jamo) is drawn small in fonts, so it is scaled up to fill the square, and so are
 * Arabic, Hindi, Bengali, Thai and Tibetan, whose marks above and below would otherwise run off it.
 * Other text keeps its font proportions, so small Cyrillic letters stay smaller than capitals;
 * it is centred on a reference capital or syllable, so it sits on a consistent baseline.
 */
export function drawGuideText(ctx: CanvasRenderingContext2D, text: string, font: string, w: number, h: number) {
  const setSize = (px: number) => (ctx.font = `500 ${px}px ${font}`);
  let size = h * GUIDE_SIZE;
  setSize(size);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let m = ctx.measureText(text);
  const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  if (fillsSquare(text)) {
    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = (h * GUIDE_SIZE) / Math.max(inkW, inkH, 1);
    size *= k;
  } else if (inkW > w * 0.9) {
    size *= (w * 0.9) / inkW;
  }
  setSize(size);
  m = ctx.measureText(text);
  const left = w / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
  let baseline: number;
  if (fillsSquare(text)) {
    baseline = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  } else {
    const ref = ctx.measureText(/[\uac00-\ud7a3]/.test(text) ? "한" : "Н");
    baseline = h / 2 + (ref.actualBoundingBoxAscent - ref.actualBoundingBoxDescent) / 2;
  }
  ctx.fillText(text, left, baseline);
}

export function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Stroke[], w: number, h: number, width: number) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = width;
  for (const s of strokes) {
    if (s.length === 0) continue;
    ctx.beginPath();
    ctx.moveTo(s[0].x * w, s[0].y * h);
    if (s.length === 1) ctx.lineTo(s[0].x * w + 0.01, s[0].y * h);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x * w, s[i].y * h);
    ctx.stroke();
  }
}

export function targetMask(text: string, font: string, aspect: number): Mask {
  const h = GRID_H;
  const w = Math.round(h * aspect);
  return canvasMask(w, h, (ctx) => drawGuideText(ctx, text, font, w, h));
}

export function inkMask(strokes: Stroke[], aspect: number): Mask {
  const h = GRID_H;
  const w = Math.round(h * aspect);
  return canvasMask(w, h, (ctx) => drawStrokes(ctx, strokes, w, h, INK_WIDTH * h));
}
