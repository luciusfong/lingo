import { describe, expect, it } from "vitest";
import { atLevel, languageList, languages, levelsOf } from "../data";
import { levelTests, testFor } from "../data/tests";
import type { LangProgress } from "./progress";
import {
  buildCheck, clock, countText, drawGroups, markGroups, markTicks, overall, questionCount, recordSection, startSection, studyNext, themesOf, tooClose,
  type SectionResult,
} from "./tests";

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
const result = (best: number, missed = {}): SectionResult => ({ best, last: best, day: "2026-12-30", missed });
const progress = { tests: {}, checks: {} } as LangProgress;

const courses = languageList.flatMap((l) => levelsOf(l).map((level) => [`${l.name} ${level}`, l.code, level] as const));
describe.each(courses)("%s test content", (_, code, level) => {
  const test = testFor(code, level);
  const sections = test?.sections ?? [];
  const groups = sections.flatMap((s) => (s.kind === "choice" ? s.groups : []));
  it("has unique ids", () => {
    const ids = [...groups.flatMap((g) => g.questions.map((q) => q.id)), ...sections.map((s) => s.id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(groups.map((g) => g.id)).size).toBe(groups.length);
  });
  it("has 3 or 4 different options, and something to read or hear", () => {
    for (const g of groups) {
      expect(g.text || g.audio, g.id).toBeTruthy();
      for (const q of g.questions) {
        expect([3, 4], q.id).toContain(q.options.length);
        expect(new Set(q.options).size, q.id).toBe(q.options.length);
      }
    }
  });
  it("describes every skill it uses, and uses every skill it describes", () => {
    const used = new Set(
      sections.flatMap((s) =>
        s.kind === "choice" ? s.groups.flatMap((g) => g.questions.map((q) => q.skill)) : (s.kind === "writing" ? s.checklist : s.tasks).map((x) => x.skill),
      ),
    );
    expect([...used].sort()).toEqual(Object.keys(test?.skills ?? {}).sort());
  });
  it("has writing samples that meet their own minimum", () => {
    for (const s of sections)
      if (s.kind === "writing") {
        const c = countText(s.sample);
        expect(c.sentences).toBeGreaterThanOrEqual(s.minSentences);
        expect(c.questions).toBeGreaterThanOrEqual(s.minQuestions);
      }
  });
  it("builds a fair check for every topic", () => {
    const lang = atLevel(languages[code], level);
    for (const theme of themesOf(lang))
      for (let seed = 1; seed < 40; seed++) {
        const check = buildCheck(lang, theme, rng(seed));
        expect(check.length).toBeGreaterThanOrEqual(6);
        const seen = check.map((g) => `${g.prompt}|${g.text ?? g.questions[0].q ?? g.audio?.[0].text}`);
        expect(new Set(seen).size, `${theme} repeats`).toBe(seen.length);
        for (const g of check) {
          if (lang.noSpeech) expect(g.audio).toBeUndefined();
          expect(g.questions[0].options.length).toBe(4);
          expect(new Set(g.questions[0].options).size, g.id).toBe(4);
        }
      }
  });
});

describe("levels", () => {
  it("keeps Russian A1 and A2 apart", () => {
    const [a1, a2] = [atLevel(languages.ru, "A1"), atLevel(languages.ru, "A2")];
    expect(levelsOf(languages.ru)).toEqual(["A1", "A2"]);
    expect(levelsOf(languages.ko)).toEqual(["A1"]);
    expect(a1.phrases.length + a2.phrases.length).toBe(languages.ru.phrases.length);
    // Results are saved by topic, part and question, so none may be shared.
    expect(themesOf(a1).filter((t) => themesOf(a2).includes(t))).toEqual([]);
    const ids = (["A1", "A2"] as const).flatMap((l) => testFor("ru", l)!.sections.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("attempts", () => {
  const section = levelTests.ru.sections[0];
  if (section.kind !== "choice") throw new Error("expected grammar");
  it("draws an even spread of skills", () => {
    for (let seed = 1; seed < 20; seed++) {
      const g = drawGroups(section.groups, 24, rng(seed));
      expect(new Set(g.map((x) => x.id)).size).toBe(24);
      const n: Record<string, number> = {};
      g.forEach((x) => (n[x.questions[0].skill] = (n[x.questions[0].skill] ?? 0) + 1));
      expect(Object.keys(n).length).toBe(11);
      expect(Math.max(...Object.values(n)) - Math.min(...Object.values(n))).toBeLessThanOrEqual(1);
    }
  });
  it("keeps track of the correct option after shuffling", () => {
    for (const g of startSection(section, rng(7))) {
      const source = section.groups.find((x) => x.id === g.id)!;
      expect(g.questions[0].options[g.questions[0].answer]).toBe(source.questions[0].options[0]);
    }
  });
  it("marks blanks as wrong and counts missed skills", () => {
    const live = startSection(section, rng(3));
    const answers = Object.fromEntries(live.slice(0, 12).map((g) => [g.questions[0].id, g.questions[0].answer]));
    const m = markGroups(live, answers);
    expect(m).toMatchObject({ correct: 12, total: 24, percent: 50 });
    expect(Object.values(m.missed).reduce((a, b) => a + b, 0)).toBe(12);
  });
  it("rounds down so a near miss is not a pass", () => {
    expect(markTicks(Array(50).fill({ skill: "x" }), Array(33).fill(true)).percent).toBe(66);
    expect(markTicks(Array(35).fill({ skill: "x" }), Array(23).fill(true)).percent).toBe(65);
  });
  it("keeps the best result and the latest misses", () => {
    let p = recordSection(progress, "a", { correct: 8, total: 10, percent: 80, missed: { x: 2 } }, "2026-12-29");
    p = recordSection(p, "a", { correct: 5, total: 10, percent: 50, missed: { y: 5 } }, "2026-12-30");
    expect(p.tests.a).toEqual({ best: 80, last: 50, day: "2026-12-30", missed: { y: 5 } });
  });
  it("sizes the Korean parts at the stated half length", () => {
    expect(levelTests.ko.sections.map((s) => s.kind === "choice" && questionCount(s))).toEqual([15, 20]);
  });
});

describe("verdicts", () => {
  it("needs the pass mark in every Russian part", () => {
    const all = Object.fromEntries(levelTests.ru.sections.map((s) => [s.id, result(66)]));
    expect(overall(levelTests.ru, all).passed).toBe(true);
    expect(overall(levelTests.ru, { ...all, "ru-writing": result(65) }).passed).toBe(false);
  });
  it("adds up TOPIK points", () => {
    const at = (l: number, r: number) => overall(levelTests.ko, { "ko-listening": result(l), "ko-reading": result(r) }).text;
    expect(at(39, 40)).toBe("79 of 200 points. Level 1 needs 80.");
    expect(at(40, 40)).toBe("80 of 200 points: Level 1. Level 2 needs 140.");
    expect(at(70, 70)).toBe("140 of 200 points: Level 2.");
  });
  it("lists the most missed skills first", () => {
    const next = studyNext(levelTests.ru, { "ru-grammar": result(50, { dative: 1, motion: 3 }), "ru-reading": result(50, { gone: 9, dative: 1 }) });
    expect(next).toEqual([{ skill: "motion", missed: 3 }, { skill: "dative", missed: 2 }]);
  });
});

describe("helpers", () => {
  it("counts sentences and questions", () => {
    expect(countText("Привет!\nЯ живу здесь. А ты?.. \n")).toEqual({ sentences: 3, questions: 1 });
    expect(countText("")).toEqual({ sentences: 0, questions: 0 });
  });
  it("formats the clock", () => {
    expect(clock(14 * 60_000)).toBe("14:00");
    expect(clock(-5)).toBe("00:00");
  });
  it("spots phrases that mean the same", () => {
    const by = (id: string) => languageList.flatMap((l) => l.phrases).find((p) => p.id === id)!;
    expect(tooClose(by("tr-thanks"), by("tr-sagol"))).toBe(true);
    expect(tooClose(by("tr-bye"), by("tr-gulegule"))).toBe(true);
    expect(tooClose(by("ru-coffee"), by("ru-tea"))).toBe(false);
  });
});
