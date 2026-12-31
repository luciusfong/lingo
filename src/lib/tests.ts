// Practice tests: building an attempt, marking it, and deciding what to study next.

import type { Language, Phrase } from "../data/types";
import type { ChoiceSection, LevelTest, TestGroup, TestSection } from "../data/tests";
import type { LangProgress } from "./progress";

/** Pass mark for topic checks, in per cent. */
export const CHECK_PASS = 66;
const CHECK_MAX = 8;

export interface SectionResult {
  /** Best and latest result, in per cent. */
  best: number;
  last: number;
  /** YYYY-MM-DD of the latest attempt. */
  day: string;
  /** Skills missed in the latest attempt, with how many times. */
  missed: Record<string, number>;
}

export interface CheckResult {
  best: number;
  last: number;
}

export type Rng = () => number;

export function shuffled<T>(arr: T[], rng: Rng = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- Attempts ---------------------------------------------------------------

export interface LiveQuestion {
  id: string;
  skill: string;
  q?: string;
  options: string[];
  answer: number;
  why?: string;
}

export interface LiveGroup extends Omit<TestGroup, "questions"> {
  questions: LiveQuestion[];
}

/** Pick groups so that every skill gets a near-equal share, then mix them. */
export function drawGroups(groups: TestGroup[], n: number, rng: Rng = Math.random): TestGroup[] {
  const bySkill = new Map<string, TestGroup[]>();
  for (const g of shuffled(groups, rng)) {
    const skill = g.questions[0].skill;
    bySkill.set(skill, [...(bySkill.get(skill) ?? []), g]);
  }
  const piles = shuffled([...bySkill.values()], rng);
  const picked: TestGroup[] = [];
  while (picked.length < n && piles.some((p) => p.length)) {
    for (const p of piles) {
      const g = p.pop();
      if (g && picked.length < n) picked.push(g);
    }
  }
  return shuffled(picked, rng);
}

/** Fix the questions and the order of the options for one attempt. */
export function startGroups(groups: TestGroup[], rng: Rng = Math.random): LiveGroup[] {
  return groups.map((g) => ({
    ...g,
    questions: g.questions.map((q) => {
      const options = shuffled(q.options, rng);
      return { ...q, options, answer: options.indexOf(q.options[0]) };
    }),
  }));
}

export function startSection(section: ChoiceSection, rng: Rng = Math.random): LiveGroup[] {
  return startGroups(section.draw ? drawGroups(section.groups, section.draw, rng) : section.groups, rng);
}

export function questionCount(section: ChoiceSection): number {
  return section.draw ?? section.groups.reduce((n, g) => n + g.questions.length, 0);
}

export interface Mark {
  correct: number;
  total: number;
  percent: number;
  missed: Record<string, number>;
}

function toMark(items: { skill: string; ok: boolean }[]): Mark {
  const missed: Record<string, number> = {};
  let correct = 0;
  for (const { skill, ok } of items) {
    if (ok) correct++;
    else missed[skill] = (missed[skill] ?? 0) + 1;
  }
  // Round down, so 65.9% never shows as a pass at 66%.
  return { correct, total: items.length, percent: items.length ? Math.floor((correct / items.length) * 100) : 0, missed };
}

/** Unanswered questions count as wrong. */
export function markGroups(groups: LiveGroup[], answers: Record<string, number>): Mark {
  return toMark(groups.flatMap((g) => g.questions.map((q) => ({ skill: q.skill, ok: answers[q.id] === q.answer }))));
}

export function markTicks(items: { skill: string }[], ticks: boolean[]): Mark {
  return toMark(items.map((it, i) => ({ skill: it.skill, ok: !!ticks[i] })));
}

export function recordSection(p: LangProgress, id: string, mark: Mark, day: string): LangProgress {
  const prev = p.tests[id];
  const result: SectionResult = { best: Math.max(prev?.best ?? 0, mark.percent), last: mark.percent, day, missed: mark.missed };
  return { ...p, tests: { ...p.tests, [id]: result } };
}

export function recordCheck(p: LangProgress, theme: string, percent: number): LangProgress {
  return { ...p, checks: { ...p.checks, [theme]: { best: Math.max(p.checks[theme]?.best ?? 0, percent), last: percent } } };
}

// ---- Verdict ----------------------------------------------------------------

export interface Verdict {
  text: string;
  passed: boolean;
}

/** Overall standing, from the best result in each part. */
export function overall(test: LevelTest, results: Record<string, SectionResult>): Verdict {
  const taken = test.sections.filter((s) => results[s.id]);
  if (!taken.length) return { text: "Not taken yet.", passed: false };
  const left = test.sections.length - taken.length;
  const { scoring } = test;
  if (scoring.kind === "each") {
    const passed = taken.filter((s) => results[s.id].best >= scoring.pass).length;
    if (passed === test.sections.length) return { text: `Passed: at least ${scoring.pass}% in every part.`, passed: true };
    return { text: `${passed} of ${test.sections.length} parts passed. You need ${scoring.pass}% in each.`, passed: false };
  }
  const points = taken.reduce((n, s) => n + results[s.id].best, 0);
  const max = test.sections.length * 100;
  const level = [...scoring.levels].reverse().find((l) => points >= l.from);
  const next = scoring.levels.find((l) => points < l.from);
  const parts = [`${points} of ${max} points`];
  if (level) parts.push(level.name);
  const text = `${parts.join(": ")}.${next ? ` ${next.name} needs ${next.from}.` : ""}${left ? ` ${left} part${left > 1 ? "s" : ""} still to take.` : ""}`;
  return { text, passed: !!level };
}

/** Skills missed most in the latest attempts, worst first. */
export function studyNext(test: LevelTest, results: Record<string, SectionResult>, limit = 5): { skill: string; missed: number }[] {
  const totals: Record<string, number> = {};
  for (const s of test.sections)
    for (const [skill, n] of Object.entries(results[s.id]?.missed ?? {})) if (test.skills[skill]) totals[skill] = (totals[skill] ?? 0) + n;
  return Object.entries(totals)
    .map(([skill, missed]) => ({ skill, missed }))
    .sort((a, b) => b.missed - a.missed)
    .slice(0, limit);
}

export function sectionSummary(s: TestSection): string {
  const what = s.kind === "choice" ? `${questionCount(s)} questions` : s.kind === "writing" ? "1 text" : `${s.tasks.length} tasks`;
  return `${what}, ${s.minutes} min${s.kind === "choice" ? "" : ", you mark it"}`;
}

// ---- Writing ----------------------------------------------------------------

export function countText(text: string): { sentences: number; questions: number } {
  const parts = text.match(/[^.!?…\n]+[.!?…]*/g) ?? [];
  const real = parts.filter((p) => /\p{L}/u.test(p));
  return { sentences: real.length, questions: real.filter((p) => p.includes("?")).length };
}

export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// ---- Topic checks -----------------------------------------------------------

export function themesOf(lang: Language): string[] {
  return [...new Set(lang.phrases.map((p) => p.theme))];
}

const FILLER = new Set(["a", "an", "the", "i", "im", "is", "it", "its", "very", "too", "that", "thats", "this", "please", "to", "do", "you", "my"]);
const SAME: Record<string, string> = { thanks: "thank", hi: "hello", bye: "goodbye", fine: "okay" };

function keyWords(meaning: string): Set<string> {
  const words = meaning
    .replace(/\([^)]*\)/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^a-z]+/)
    .filter(Boolean);
  const content = words.filter((w) => !FILLER.has(w));
  return new Set((content.length ? content : words).map((w) => SAME[w] ?? w));
}

/** Whether two phrases mean nearly the same, so one can't be a fair wrong answer for the other. */
export function tooClose(a: Phrase, b: Phrase): boolean {
  if (a.text === b.text) return true;
  const alternatives = (p: Phrase) => p.meaning.split("/").map(keyWords);
  const within = (x: Set<string>, y: Set<string>) => [...x].every((w) => y.has(w));
  return alternatives(a).some((x) => alternatives(b).some((y) => within(x, y) || within(y, x)));
}

/** A short quiz on one topic, mixing reading, recall and listening. */
export function buildCheck(lang: Language, theme: string, rng: Rng = Math.random): LiveGroup[] {
  const own = shuffled(lang.phrases.filter((p) => p.theme === theme), rng);
  // Small topics ask each phrase twice, in different ways.
  const items = own.length >= 6 ? own.slice(0, CHECK_MAX) : [...own, ...own];
  const groups = items.map((p, i): TestGroup => {
    const fair = (x: Phrase) => x.id !== p.id && !tooClose(x, p);
    const pool = [...shuffled(own.filter(fair), rng), ...shuffled(lang.phrases.filter((x) => x.theme !== theme && fair(x)), rng)];
    const wrong: Phrase[] = [];
    for (const x of pool) {
      if (wrong.length === 3) break;
      if (wrong.every((w) => w.text !== x.text && w.meaning !== x.meaning)) wrong.push(x);
    }
    // For a repeated phrase the second round shifts the mode, so it is never the same question twice.
    // A language with no voice has no listening questions, so its phrases take turns between two modes.
    const modes = lang.noSpeech ? 2 : 3;
    const mode = (i + (i >= own.length && own.length % modes === 0 ? 1 : 0)) % modes;
    const id = `${p.id}-${i}`;
    const base = { id, skill: theme };
    const meanings = [p, ...wrong].map((x) => x.meaning);
    if (mode === 0) return { id, prompt: "What does this mean?", text: p.text, questions: [{ ...base, options: meanings }] };
    if (mode === 1)
      return { id, prompt: `How do you say it in ${lang.name}?`, questions: [{ ...base, q: p.meaning, options: [p, ...wrong].map((x) => x.text) }] };
    return { id, prompt: "Listen. What does it mean?", audio: [{ speaker: "", text: p.text }], questions: [{ ...base, options: meanings }] };
  });
  return startGroups(shuffled(groups, rng), rng);
}
