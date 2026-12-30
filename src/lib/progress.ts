import { useCallback, useEffect, useState } from "react";
import type { LangCode } from "../data/types";
import type { ReviewState } from "./review";
import type { CheckResult, SectionResult } from "./tests";

export interface LangProgress {
  /** Best speaking score per phrase id. */
  speak: Record<string, number>;
  listen: { correct: number; total: number };
  /** Best comprehension result per dialogue id: correct answers. */
  dialogues: Record<string, number>;
  letters: { correct: number; total: number };
  /** Writing practice: pieces written at or above the pass score, out of all finished. */
  writing: { correct: number; total: number };
  /** YYYY-MM-DD dates with any practice. */
  days: string[];
  /** Spaced repetition schedule per phrase id. */
  review: Record<string, ReviewState>;
  /** Level test results per section id. */
  tests: Record<string, SectionResult>;
  /** Topic check results per theme. */
  checks: Record<string, CheckResult>;
}

export type Progress = Record<LangCode, LangProgress>;

const KEY = "lingo.progress.v1";

const empty = (): LangProgress => ({
  speak: {},
  listen: { correct: 0, total: 0 },
  dialogues: {},
  letters: { correct: 0, total: 0 },
  writing: { correct: 0, total: 0 },
  days: [],
  review: {},
  tests: {},
  checks: {},
});

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { ko: { ...empty(), ...p.ko }, ru: { ...empty(), ...p.ru }, tr: { ...empty(), ...p.tr } };
    }
  } catch {
    /* storage unavailable */
  }
  return { ko: empty(), ru: empty(), tr: empty() };
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function streak(days: string[]): number {
  const set = new Set(days);
  let n = 0;
  const d = new Date();
  // Today not yet practised doesn't break the streak.
  const key = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  if (!set.has(key(d))) d.setDate(d.getDate() - 1);
  while (set.has(key(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      /* ignore */
    }
  }, [progress]);

  const update = useCallback((lang: LangCode, fn: (p: LangProgress) => LangProgress) => {
    setProgress((all) => {
      const next = fn(all[lang]);
      const t = today();
      if (!next.days.includes(t)) next.days = [...next.days, t];
      return { ...all, [lang]: next };
    });
  }, []);

  const reset = useCallback((lang: LangCode) => {
    setProgress((all) => ({ ...all, [lang]: empty() }));
  }, []);

  return { progress, update, reset };
}
