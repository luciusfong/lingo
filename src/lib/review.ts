// Spaced repetition for phrases: a small Leitner-style scheduler on top of the
// speaking scores that progress already keeps.
//
// Each phrase sits in a "box". Passing a review moves it up a box, and each box
// waits longer before the phrase comes back. Failing sends it back to box 0,
// which is due again today.

import type { Language, Phrase } from "../data/types";
import type { LangProgress } from "./progress";

export interface ReviewState {
  /** Leitner box, 0 (due again today) to INTERVALS.length - 1. */
  box: number;
  /** YYYY-MM-DD the phrase is next due. */
  due: string;
  /** Last review score, 0–100. */
  last: number;
}

/** Days to wait after landing in each box. */
export const INTERVALS = [0, 1, 3, 7, 14, 30];
/** A score at or above this counts as a pass (same line the app uses for "said clearly"). */
export const PASS = 85;
/** Below this the phrase goes back to the start. Between FAIL and PASS it stays in its box. */
export const FAIL = 60;
/** Unpractised phrases added to a review session when there is room. */
export const NEW_PER_SESSION = 3;

export function dayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

function daysBetween(from: string, to: string): number {
  const [a, b] = [from, to].map((s) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  });
  return Math.round((b - a) / 86_400_000);
}

/** Where a phrase goes after a review with this score. */
export function schedule(prev: ReviewState | undefined, score: number, today: string = dayKey()): ReviewState {
  const box = prev?.box ?? 0;
  const next = score >= PASS ? Math.min(box + 1, INTERVALS.length - 1) : score >= FAIL ? Math.max(box, 1) : 0;
  return { box: next, due: addDays(today, INTERVALS[next]), last: score };
}

/**
 * A phrase was practised outside the review queue (Speak tab, Listen tab).
 * That shouldn't push it further out, because the answer was on screen or was a
 * multiple choice, but a miss should bring it back, and a first attempt
 * should put it on the schedule.
 */
export function noteOutside(prev: ReviewState | undefined, score: number, today: string = dayKey()): ReviewState | undefined {
  if (score < FAIL) return { box: 0, due: today, last: score };
  if (!prev) return schedule(undefined, score, today);
  return prev;
}

/** The review schedule with the phrase's state replaced. */
export function withReview(p: LangProgress, id: string, state: ReviewState | undefined): LangProgress {
  if (!state || state === p.review[id]) return p;
  return { ...p, review: { ...p.review, [id]: state } };
}

export type DueReason = { kind: "overdue"; days: number } | { kind: "due" } | { kind: "weak"; best: number } | { kind: "new" };

export interface DueItem {
  phrase: Phrase;
  reason: DueReason;
}

/**
 * Phrases to review today, most urgent first:
 * 1. scheduled phrases whose day has come (most overdue first, then lowest last score);
 * 2. phrases spoken before scheduling existed whose best score is under PASS (weakest first);
 * 3. up to `newLimit` phrases never practised, in course order.
 */
export function dueQueue(lang: Language, p: LangProgress, today: string = dayKey(), newLimit = NEW_PER_SESSION): DueItem[] {
  const scheduled: (DueItem & { late: number; last: number })[] = [];
  const weak: (DueItem & { best: number })[] = [];
  const fresh: DueItem[] = [];
  for (const phrase of lang.phrases) {
    const r = p.review[phrase.id];
    const best = p.speak[phrase.id];
    if (r) {
      const late = daysBetween(r.due, today);
      if (late >= 0)
        scheduled.push({ phrase, reason: late > 0 ? { kind: "overdue", days: late } : { kind: "due" }, late, last: r.last });
    } else if (best !== undefined) {
      if (best < PASS) weak.push({ phrase, reason: { kind: "weak", best }, best });
    } else if (fresh.length < newLimit) {
      fresh.push({ phrase, reason: { kind: "new" } });
    }
  }
  scheduled.sort((a, b) => b.late - a.late || a.last - b.last);
  weak.sort((a, b) => a.best - b.best);
  return [...scheduled, ...weak, ...fresh].map(({ phrase, reason }) => ({ phrase, reason }));
}

/** How many phrases are waiting today, not counting new ones. */
export function dueCount(lang: Language, p: LangProgress, today: string = dayKey()): number {
  return dueQueue(lang, p, today, 0).length;
}

/** The next day after today with phrases due, and how many. */
export function nextDue(lang: Language, p: LangProgress, today: string = dayKey()): { day: string; count: number } | null {
  let day: string | null = null;
  let count = 0;
  for (const phrase of lang.phrases) {
    const r = p.review[phrase.id];
    if (!r || r.due <= today) continue;
    if (day === null || r.due < day) {
      day = r.due;
      count = 1;
    } else if (r.due === day) count++;
  }
  return day ? { day, count } : null;
}

export function describeDay(day: string, today: string = dayKey()): string {
  const n = daysBetween(today, day);
  if (n <= 0) return "today";
  if (n === 1) return "tomorrow";
  if (n < 7) return `in ${n} days`;
  const [y, m, d] = day.split("-").map(Number);
  return `on ${new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}`;
}

export function describeReason(r: DueReason): string {
  switch (r.kind) {
    case "overdue":
      return r.days === 1 ? "Overdue by a day" : `Overdue by ${r.days} days`;
    case "due":
      return "Due today";
    case "weak":
      return `Best so far ${r.best}%`;
    case "new":
      return "New";
  }
}
