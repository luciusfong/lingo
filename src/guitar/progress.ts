import { useCallback, useEffect, useState } from "react";

export type GuitarTool = "tuner" | "metronome" | "chords" | "changes" | "strum" | "fingerstyle" | "notes" | "tab" | "ear" | "playalong";

export interface Tally {
  correct: number;
  total: number;
}

export interface GuitarProgress {
  /** YYYY-MM-DD dates with any practice. */
  days: string[];
  /** Seconds spent with sound or the microphone running, per tool. */
  seconds: Partial<Record<GuitarTool, number>>;
  /** Best chord changes per minute, keyed "C–G". */
  changes: Record<string, number>;
  /** Ear training results per exercise id. */
  ear: Record<string, Tally>;
  /** Fretboard note quiz. */
  notes: Tally;
  /** Times a tab melody was played through to the end with the microphone following. */
  tabs: Record<string, number>;
  /** Fastest tempo each strumming pattern was practised at for a full minute. */
  strumBpm: Record<string, number>;
  /** Times each backing track was played to the end. */
  songs: Record<string, number>;
}

const KEY = "lingo.guitar.v1";

export const emptyGuitar = (): GuitarProgress => ({
  days: [],
  seconds: {},
  changes: {},
  ear: {},
  notes: { correct: 0, total: 0 },
  tabs: {},
  strumBpm: {},
  songs: {},
});

function load(): GuitarProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...emptyGuitar(), ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  return emptyGuitar();
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export type GuitarUpdate = (fn: (p: GuitarProgress) => GuitarProgress) => void;

export function addTally(t: Tally | undefined, ok: boolean): Tally {
  const base = t ?? { correct: 0, total: 0 };
  return { correct: base.correct + (ok ? 1 : 0), total: base.total + 1 };
}

export function addSeconds(p: GuitarProgress, tool: GuitarTool, s: number): GuitarProgress {
  return { ...p, seconds: { ...p.seconds, [tool]: (p.seconds[tool] ?? 0) + s } };
}

export function useGuitarProgress() {
  const [progress, setProgress] = useState<GuitarProgress>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      /* ignore */
    }
  }, [progress]);

  const update: GuitarUpdate = useCallback((fn) => {
    setProgress((p) => {
      const next = fn(p);
      const t = today();
      return next.days.includes(t) ? next : { ...next, days: [...next.days, t] };
    });
  }, []);

  const reset = useCallback(() => setProgress(emptyGuitar()), []);

  return { progress, update, reset };
}

export interface GuitarProps {
  progress: GuitarProgress;
  update: GuitarUpdate;
}
