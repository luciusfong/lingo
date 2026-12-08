import type { ReactNode } from "react";
import type { Chord } from "../data/chords";
import type { TabNote } from "../data/melodies";
import { STRING_LABELS } from "../theory";

export type MarkTone = "plain" | "target" | "good" | "bad" | "root" | "dim";

export interface FretMark {
  string: number;
  fret: number;
  label?: string;
  tone?: MarkTone;
}

const FRET_W = 54;
const STR_GAP = 26;
const INLAYS = [3, 5, 7, 9, 15, 17];

/** Horizontal fretboard, high e on top like tab. Open strings sit left of the nut. */
export function Fretboard({
  marks = [],
  maxFret = 12,
  onTap,
  label = "Fretboard",
}: {
  marks?: FretMark[];
  maxFret?: number;
  onTap?: (string: number, fret: number) => void;
  label?: string;
}) {
  const left = 56;
  const top = 18;
  const w = left + (maxFret + 0.4) * FRET_W;
  const h = top * 2 + STR_GAP * 5 + 14;
  const y = (s: number) => top + (5 - s) * STR_GAP;
  const x = (f: number) => (f === 0 ? left - 20 : left + (f - 0.5) * FRET_W);
  return (
    <div className="fretboard-wrap">
      <svg className="fretboard" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label}>
        <rect x={left} y={top - 6} width={maxFret * FRET_W} height={STR_GAP * 5 + 12} className="fb-wood" />
        {INLAYS.filter((f) => f <= maxFret).map((f) => (
          <circle key={f} cx={x(f)} cy={top + STR_GAP * 2.5} r={5} className="fb-inlay" />
        ))}
        {maxFret >= 12 && (
          <>
            <circle cx={x(12)} cy={top + STR_GAP * 1.5} r={5} className="fb-inlay" />
            <circle cx={x(12)} cy={top + STR_GAP * 3.5} r={5} className="fb-inlay" />
          </>
        )}
        {Array.from({ length: maxFret + 1 }, (_, f) => (
          <line
            key={f}
            x1={left + f * FRET_W}
            x2={left + f * FRET_W}
            y1={top - 6}
            y2={top + STR_GAP * 5 + 6}
            className={f === 0 ? "fb-nut" : "fb-fret"}
          />
        ))}
        {[0, 1, 2, 3, 4, 5].map((s) => (
          <g key={s}>
            <text x={2} y={y(s) + 4} className="fb-label">
              {STRING_LABELS[s]}
            </text>
            <line x1={left - 40} x2={w} y1={y(s)} y2={y(s)} className="fb-string" strokeWidth={0.8 + (5 - s) * 0.35} />
          </g>
        ))}
        {Array.from({ length: maxFret }, (_, i) => i + 1)
          .filter((f) => INLAYS.includes(f) || f === 12)
          .map((f) => (
            <text key={f} x={x(f)} y={h - 2} className="fb-num">
              {f}
            </text>
          ))}
        {onTap &&
          [0, 1, 2, 3, 4, 5].flatMap((s) =>
            Array.from({ length: maxFret + 1 }, (_, f) => (
              <rect
                key={`${s}-${f}`}
                x={f === 0 ? left - 40 : left + (f - 1) * FRET_W}
                y={y(s) - STR_GAP / 2}
                width={f === 0 ? 40 : FRET_W}
                height={STR_GAP}
                className="fb-hit"
                onClick={() => onTap(s, f)}
              >
                <title>{`${STRING_LABELS[s]} string, ${f === 0 ? "open" : `fret ${f}`}`}</title>
              </rect>
            )),
          )}
        {marks.map((m, i) => (
          <g key={i} className={`fb-mark fb-${m.tone ?? "plain"}`} pointerEvents="none">
            <circle cx={x(m.fret)} cy={y(m.string)} r={11} />
            {m.label && (
              <text x={x(m.fret)} y={y(m.string) + 4}>
                {m.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Classic vertical chord box: low E on the left, nut at the top. */
export function ChordDiagram({ chord, size = 1, showName = true }: { chord: Chord; size?: number; showName?: boolean }) {
  const played = chord.frets.filter((f) => f > 0);
  const maxF = Math.max(...played, 1);
  const minF = Math.min(...played, 99);
  const base = maxF > 4 ? minF : 1;
  const rows = 4;
  const sx = 16;
  const sy = 20;
  const ox = 18;
  const oy = showName ? 40 : 18;
  const W = ox * 2 + sx * 5;
  const H = oy + sy * rows + 10;
  const X = (s: number) => ox + s * sx;
  const Y = (f: number) => oy + (f - base + 0.5) * sy;
  return (
    <svg
      className="chord-diagram"
      viewBox={`0 0 ${W} ${H}`}
      width={W * size}
      height={H * size}
      role="img"
      aria-label={`${chord.name} chord`}
    >
      {showName && (
        <text x={W / 2} y={16} className="cd-name">
          {chord.name}
        </text>
      )}
      {Array.from({ length: rows + 1 }, (_, r) => (
        <line key={r} x1={X(0)} x2={X(5)} y1={oy + r * sy} y2={oy + r * sy} className={r === 0 && base === 1 ? "cd-nut" : "cd-fret"} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((s) => (
        <line key={s} x1={X(s)} x2={X(s)} y1={oy} y2={oy + rows * sy} className="cd-string" />
      ))}
      {base > 1 && (
        <text x={X(5) + 6} y={oy + sy * 0.5 + 4} className="cd-base">
          {base}fr
        </text>
      )}
      {chord.frets.map((f, s) =>
        f <= 0 ? (
          <text key={s} x={X(s)} y={oy - 5} className="cd-open">
            {f < 0 ? "×" : "○"}
          </text>
        ) : null,
      )}
      {chord.barre && (
        <rect
          x={X(chord.frets.findIndex((f) => f === chord.barre)) - 7}
          y={Y(chord.barre) - 7}
          width={X(5) - X(chord.frets.findIndex((f) => f === chord.barre)) + 14}
          height={14}
          rx={7}
          className="cd-barre"
        />
      )}
      {chord.frets.map((f, s) =>
        f > 0 ? (
          <g key={s}>
            <circle cx={X(s)} cy={Y(f)} r={7} className="cd-dot" />
            {chord.fingers[s] > 0 && (
              <text x={X(s)} y={Y(f) + 3.5} className="cd-finger">
                {chord.fingers[s]}
              </text>
            )}
          </g>
        ) : null,
      )}
    </svg>
  );
}

const COL = 24;
const ROW = 15;

/** Tab, wrapped bar by bar. High e is the top line. */
export function TabView({
  notes,
  steps,
  stepsPerBar,
  current = -1,
  labels,
  waiting,
}: {
  notes: TabNote[];
  steps: number;
  stepsPerBar: number;
  current?: number;
  /** Text above each bar, e.g. chord names. */
  labels?: string[];
  /** Index into `notes` of the note the microphone is waiting for. */
  waiting?: number;
}) {
  const bars = Math.ceil(steps / stepsPerBar);
  const top = labels ? 18 : 6;
  return (
    <div className="tab-view" role="img" aria-label="Tab">
      {Array.from({ length: bars }, (_, b) => {
        const w = stepsPerBar * COL + 8;
        const h = top + ROW * 5 + 8;
        const inBar = notes.map((n, i) => ({ n, i })).filter(({ n }) => Math.floor(n.step / stepsPerBar) === b);
        const cur = current >= b * stepsPerBar && current < (b + 1) * stepsPerBar ? current - b * stepsPerBar : -1;
        return (
          <svg key={b} viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="tab-bar">
            {labels?.[b] && (
              <text x={6} y={12} className="tab-label">
                {labels[b]}
              </text>
            )}
            {cur >= 0 && <rect x={4 + cur * COL} y={top - 4} width={COL} height={ROW * 5 + 8} className="tab-cursor" />}
            {[0, 1, 2, 3, 4, 5].map((r) => (
              <line key={r} x1={0} x2={w} y1={top + r * ROW} y2={top + r * ROW} className="tab-line" />
            ))}
            <line x1={w - 0.5} x2={w - 0.5} y1={top} y2={top + ROW * 5} className="tab-barline" />
            {b === 0 && <line x1={0.5} x2={0.5} y1={top} y2={top + ROW * 5} className="tab-barline" />}
            {inBar.map(({ n, i }) => {
              const cx = 4 + (n.step - b * stepsPerBar + 0.5) * COL;
              const cy = top + (5 - n.string) * ROW;
              const txt = String(n.fret);
              return (
                <g key={i} className={i === waiting ? "tab-wait" : undefined}>
                  <rect x={cx - (txt.length > 1 ? 9 : 6)} y={cy - 7} width={txt.length > 1 ? 18 : 12} height={14} className="tab-num-bg" />
                  <text x={cx} y={cy + 4.5} className="tab-num">
                    {txt}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}

export function Tempo({ bpm, setBpm, min = 40, max = 220 }: { bpm: number; setBpm: (n: number) => void; min?: number; max?: number }) {
  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));
  return (
    <div className="tempo">
      <button className="btn btn-quiet tempo-step" aria-label="Slower" onClick={() => setBpm(clamp(bpm - 4))}>
        −
      </button>
      <label>
        <span className="tempo-num">{bpm}</span> <span className="tempo-unit">bpm</span>
        <input type="range" min={min} max={max} value={bpm} onChange={(e) => setBpm(clamp(Number(e.target.value)))} aria-label="Tempo" />
      </label>
      <button className="btn btn-quiet tempo-step" aria-label="Faster" onClick={() => setBpm(clamp(bpm + 4))}>
        +
      </button>
    </div>
  );
}

export function Chips<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="chips" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} role="tab" className="chip" aria-selected={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PlayButton({ playing, onClick, children }: { playing: boolean; onClick: () => void; children?: ReactNode }) {
  return (
    <button className={`btn btn-big ${playing ? "" : "btn-seal"}`} onClick={onClick}>
      {playing ? "Stop" : (children ?? "Play")}
    </button>
  );
}

/** Beat dots that light up with the count. */
export function BeatDots({ beats, current, accentFirst = true }: { beats: number; current: number; accentFirst?: boolean }) {
  return (
    <div className="beat-dots" aria-hidden="true">
      {Array.from({ length: beats }, (_, i) => (
        <span key={i} className={`beat-dot${i === current ? " on" : ""}${i === 0 && accentFirst ? " first" : ""}`} />
      ))}
    </div>
  );
}

export function pct(t: { correct: number; total: number } | undefined): string {
  return t && t.total ? `${Math.round((t.correct / t.total) * 100)}%` : "—";
}
