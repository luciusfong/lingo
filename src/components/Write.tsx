import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ModuleProps, SpeakerIcon, say } from "./common";
import type { Language } from "../data/types";
import { graphemes } from "../lib/text";
import {
  INK_WIDTH,
  PASS_SCORE,
  compareMasks,
  drawGuideText,
  drawStrokes,
  fitStrokes,
  inkMask,
  targetMask,
  type Stroke,
  type WritingScore,
} from "../lib/handwriting";

interface WriteItem {
  id: string;
  /** Characters written one per square; spaces are skipped. */
  cells: string[];
  /** What the learner is asked to write, in English. */
  prompt: string;
  /** Spoken aloud to help. */
  speak: string;
}

const MAX_WORD_CELLS = 6;

function letterItems(lang: Language): WriteItem[] {
  return lang.letters.map((l) => {
    // Alphabets with cases: practise the capital and the small letter.
    // Locale-aware so Turkish I pairs with ı and İ with i.
    const small = l.char.toLocaleLowerCase(lang.bcp47);
    const cells = small === l.char ? [l.char] : [l.char, small];
    return { id: `l:${l.char}`, cells, prompt: l.sound, speak: l.example };
  });
}

function wordItems(lang: Language): WriteItem[] {
  const out: WriteItem[] = [];
  const seen = new Set<string>();
  const add = (id: string, text: string, prompt: string) => {
    const clean = text.replace(/[.,!?;:«»¿¡؟،؛।།'’]/g, "").trim();
    // Tibetan syllable dots aren't written on their own. Arabic letters join, so a word is one square.
    const letters = graphemes(clean.replace(/་/g, "")).filter((c) => c !== " ");
    if (lang.code === "ar" && (clean.includes(" ") || letters.length > MAX_WORD_CELLS)) return;
    const cells = lang.code === "ar" ? [clean] : letters;
    if (cells.length < 1 || cells.length > MAX_WORD_CELLS || seen.has(clean)) return;
    if (lang.code === "ko" && cells.length < 2) return; // single syllables are covered by letters
    seen.add(clean);
    out.push({ id: `w:${id}`, cells, prompt, speak: clean });
  };
  for (const p of lang.phrases) add(p.id, p.text, p.meaning);
  for (const l of lang.letters) if (l.exampleMeaning) add(l.example, l.example, l.exampleMeaning);
  return out;
}

function guideFont(lang: Language) {
  if (lang.code === "ko") return `"Noto Sans KR", sans-serif`;
  if (lang.code === "ru") return `"Golos Text", "Noto Sans", sans-serif`;
  if (lang.code === "th") return `"Noto Sans Thai Looped", sans-serif`;
  if (lang.code === "bo") return `"Noto Serif Tibetan", serif`;
  if (lang.code === "ar") return `"Noto Naskh Arabic", serif`;
  if (lang.code === "bn") return `"Noto Sans Bengali", sans-serif`;
  return `"Noto Sans", sans-serif`; // Latin letters with accents, Greek and Hindi
}

function useLocalFlag(key: string, initial: boolean) {
  const [v, setV] = useState(() => {
    const raw = localStorage.getItem(key);
    return raw === null ? initial : raw === "1";
  });
  useEffect(() => localStorage.setItem(key, v ? "1" : "0"), [key, v]);
  return [v, setV] as const;
}

function pick<T>(pool: T[], last?: T): T {
  const c = pool.length > 1 ? pool.filter((x) => x !== last) : pool;
  return c[Math.floor(Math.random() * c.length)];
}

interface CellResult {
  score: WritingScore;
  /** Strokes as shown after checking (moved to fit when written from memory). */
  strokes: Stroke[];
}

export function Write({ lang, voice, progress, update }: ModuleProps) {
  const [mode, setMode] = useState<"letters" | "words">("letters");
  const [guide, setGuide] = useLocalFlag("lingo.write.guide", true);
  const pool = useMemo(() => (mode === "letters" ? letterItems(lang) : wordItems(lang)), [lang, mode]);
  const [item, setItem] = useState<WriteItem>(() => pick(pool));
  const [cell, setCell] = useState(0);
  const [results, setResults] = useState<(CellResult | null)[]>([]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [fontReady, setFontReady] = useState(false);

  const font = guideFont(lang);
  const target = item.cells[cell];
  const current = results[cell] ?? null;
  const done = results.length === item.cells.length && results.every(Boolean);

  useEffect(() => {
    setItem(pick(pool));
    setCell(0);
    setResults([]);
    setStrokes([]);
  }, [pool]);

  // Load the guide font before drawing or scoring, so both use the same shapes.
  useEffect(() => {
    let live = true;
    setFontReady(false);
    const text = pool.flatMap((i) => i.cells).join("");
    document.fonts
      .load(`500 48px ${font}`, text)
      .catch(() => undefined)
      .then(() => live && setFontReady(true));
    return () => {
      live = false;
    };
  }, [font, pool]);

  function check() {
    if (!strokes.length) return;
    const t = targetMask(target, font, 1);
    const shown = guide ? strokes : fitStrokes(strokes, t, 1);
    const score = compareMasks(t, inkMask(shown, 1));
    const next = item.cells.map((_, i) => (i === cell ? { score, strokes: shown } : results[i] ?? null));
    setResults(next);
    if (next.every(Boolean)) {
      const avg = next.reduce((s, r) => s + r!.score.score, 0) / next.length;
      update((p) => ({
        ...p,
        writing: { correct: p.writing.correct + (avg >= PASS_SCORE ? 1 : 0), total: p.writing.total + 1 },
      }));
    }
  }

  function retry() {
    setResults((r) => r.map((x, i) => (i === cell ? null : x)));
    setStrokes([]);
  }

  function nextItem() {
    const it = pick(pool, item);
    setItem(it);
    setCell(0);
    setResults([]);
    setStrokes([]);
    if (!guide) say(lang, voice, it.speak, { slow: true });
  }

  const avg = done ? Math.round(results.reduce((s, r) => s + r!.score.score, 0) / results.length) : 0;

  return (
    <div className="module module-narrow">
      <div className="chips" role="tablist" aria-label="Writing mode">
        <button role="tab" className="chip" aria-selected={mode === "letters"} onClick={() => setMode("letters")}>
          Letters
        </button>
        <button role="tab" className="chip" aria-selected={mode === "words"} onClick={() => setMode("words")}>
          Words
        </button>
        <label className="toggle write-toggle">
          <input type="checkbox" checked={guide} onChange={(e) => setGuide(e.target.checked)} /> Trace over a guide
        </label>
      </div>

      <section className="stage write-stage">
        <div className="stage-meta">
          <span>
            {progress.writing.total > 0
              ? `All time ${progress.writing.correct}/${progress.writing.total} written well`
              : guide
                ? "Trace the grey shape with your finger or pen"
                : "Write it from memory, then check"}
          </span>
        </div>

        <div className="write-prompt">
          {guide || done ? (
            <span className="write-target" lang={lang.bcp47}>
              {item.cells.join("")}
            </span>
          ) : null}
          <span className="meaning">{mode === "letters" ? `Sound: ${item.prompt}` : item.prompt}</span>
          {!lang.noSpeech && (
            <button className="btn btn-quiet" onClick={() => say(lang, voice, item.speak, { slow: true })}>
              <SpeakerIcon /> Hear it
            </button>
          )}
        </div>

        {item.cells.length > 1 && (
          <ol className="write-cells" aria-label="Squares to write">
            {item.cells.map((c, i) => {
              const r = results[i];
              const cls = [i === cell ? "current" : "", r ? (r.score.score >= PASS_SCORE ? "good" : "try") : ""].join(" ");
              return (
                <li key={i} className={cls} lang={lang.bcp47}>
                  <button onClick={() => {
                      setCell(i);
                      setStrokes([]);
                    }} aria-label={`Square ${i + 1}`}>
                    {guide || r || done ? c : "·"}
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        <WritingPad
          key={`${item.id}:${cell}`}
          text={target}
          font={font}
          fontReady={fontReady}
          showGuide={guide || !!current}
          strokes={current ? current.strokes : strokes}
          missed={current?.score.missed ?? null}
          locked={!!current}
          onChange={setStrokes}
          lang={lang}
        />

        <div className="controls write-controls">
          {!current ? (
            <>
              <button className="btn btn-quiet" disabled={!strokes.length} onClick={() => setStrokes((s) => s.slice(0, -1))}>
                Undo
              </button>
              <button className="btn btn-quiet" disabled={!strokes.length} onClick={() => setStrokes([])}>
                Clear
              </button>
              <button className="btn btn-seal" disabled={!strokes.length || !fontReady} onClick={check}>
                Check
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-quiet" onClick={retry}>
                Try again
              </button>
              {done ? (
                <button className="btn btn-seal" onClick={nextItem}>
                  Next {mode === "letters" ? "letter" : "word"}
                </button>
              ) : (
                <button
                  className="btn btn-seal"
                  onClick={() => {
                    const after = results.findIndex((r, i) => i > cell && !r);
                    setCell(after >= 0 ? after : results.findIndex((r) => !r));
                    setStrokes([]);
                  }}
                >
                  Next square
                </button>
              )}
            </>
          )}
        </div>

        {current && (
          <div className="result">
            <p className="score">
              <strong>{feedbackTitle(current.score.score)}</strong>{" "}
              <span>{feedbackDetail(current.score)}</span>
            </p>
            {done && item.cells.length > 1 && (
              <p className="note">
                Whole {mode === "letters" ? "pair" : "word"}: {avg}%
              </p>
            )}
          </div>
        )}
        <p className="note write-note">Shapes are checked, not stroke order or direction yet.</p>
      </section>
    </div>
  );
}

function feedbackTitle(score: number) {
  if (score >= 85) return `${score}%, very clean.`;
  if (score >= PASS_SCORE) return `${score}%, good.`;
  if (score >= 50) return `${score}%, nearly.`;
  return `${score}%, try again.`;
}

function feedbackDetail(s: WritingScore) {
  if (s.coverage < 0.7 && s.precision >= 0.7) return "Some parts are missing; they're shown in red.";
  if (s.precision < 0.7 && s.coverage >= 0.7) return "Some lines went outside the letter.";
  if (s.coverage < 0.7) return "Missing parts are shown in red, and some lines went outside.";
  return "Red marks any part you missed.";
}

function WritingPad({
  text,
  font,
  fontReady,
  showGuide,
  strokes,
  missed,
  locked,
  onChange,
  lang,
}: {
  text: string;
  font: string;
  fontReady: boolean;
  showGuide: boolean;
  strokes: Stroke[];
  missed: WritingScore["missed"] | null;
  locked: boolean;
  onChange: (s: Stroke[]) => void;
  lang: Language;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState(0);
  const live = useRef<Stroke | null>(null);
  const pointer = useRef<number | null>(null);
  const penSeen = useRef(false);

  useLayoutEffect(() => {
    const el = wrapRef.current!;
    const ro = new ResizeObserver(() => setSize(Math.floor(el.clientWidth)));
    ro.observe(el);
    setSize(Math.floor(el.clientWidth));
    return () => ro.disconnect();
  }, []);

  const draw = useCallback(() => {
    const c = canvasRef.current;
    if (!c || !size) return;
    const dpr = window.devicePixelRatio || 1;
    const px = Math.round(size * dpr);
    if (c.width !== px) {
      c.width = px;
      c.height = px;
    }
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // Manuscript square with a dashed cross, like practice paper.
    ctx.strokeStyle = "#dbe7df";
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (showGuide && fontReady) {
      ctx.fillStyle = "rgba(26, 34, 51, 0.13)";
      drawGuideText(ctx, text, font, size, size);
    }

    if (missed) {
      const off = document.createElement("canvas");
      off.width = missed.w;
      off.height = missed.h;
      const octx = off.getContext("2d")!;
      const img = octx.createImageData(missed.w, missed.h);
      for (let i = 0; i < missed.data.length; i++) {
        if (!missed.data[i]) continue;
        img.data[i * 4] = 179;
        img.data[i * 4 + 1] = 38;
        img.data[i * 4 + 2] = 30;
        img.data[i * 4 + 3] = 150;
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, size, size);
    }

    ctx.strokeStyle = locked ? "#2e6b4f" : "#1a2233";
    const all = live.current ? [...strokes, live.current] : strokes;
    drawStrokes(ctx, all, size, size, INK_WIDTH * size);
  }, [size, showGuide, fontReady, text, font, missed, strokes, locked]);

  useEffect(draw, [draw]);

  function pos(e: { clientX: number; clientY: number }) {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  }

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    if (locked || pointer.current !== null) return;
    if (e.pointerType === "pen") penSeen.current = true;
    // With a stylus in use, ignore the palm resting on the screen.
    if (e.pointerType === "touch" && penSeen.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    live.current = [pos(e)];
    draw();
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (pointer.current !== e.pointerId || !live.current) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of events.length ? events : [e.nativeEvent]) live.current.push(pos(ev));
    draw();
  }

  function up(e: React.PointerEvent<HTMLCanvasElement>) {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    const s = live.current;
    live.current = null;
    if (s && s.length) onChange([...strokes, s]);
  }

  return (
    <div ref={wrapRef} className={`write-pad${locked ? " locked" : ""}`}>
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        role="img"
        aria-label={`Writing square for ${text}`}
        lang={lang.bcp47}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
    </div>
  );
}
