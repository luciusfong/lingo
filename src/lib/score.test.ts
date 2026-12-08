import { describe, expect, it } from "vitest";
import { bestMatch, markTarget, normalize, similarity, verdict } from "./score";

describe("normalize", () => {
  it("lowercases and strips spaces and punctuation", () => {
    expect(normalize("Привет, как дела?")).toBe("приветкакдела");
    expect(normalize("  Hello — World!… «ok» (yes) “no” ‘x’ a-b–c ")).toBe("helloworldokyesnoxabc");
  });

  it("treats ё as е", () => {
    expect(normalize("Всё ещё")).toBe("всееще");
  });

  it("composes decomposed Hangul (NFC)", () => {
    const decomposed = "안녕".normalize("NFD");
    expect(decomposed).not.toBe("안녕");
    expect(normalize(decomposed)).toBe("안녕");
  });

  it("returns an empty string for punctuation only", () => {
    expect(normalize(" .,!? ")).toBe("");
  });
});

describe("similarity", () => {
  it("is 100 for an exact match", () => {
    expect(similarity("안녕하세요", "안녕하세요")).toBe(100);
  });

  it("ignores case, punctuation, spaces and ё", () => {
    expect(similarity("Ещё раз, пожалуйста!", "еще раз пожалуйста")).toBe(100);
    expect(similarity("안녕하세요.", "안녕 하세요")).toBe(100);
  });

  it("scores by edit distance over the longer string", () => {
    // One missing letter out of six.
    expect(similarity("привет", "привт")).toBe(83);
    // One missing syllable out of five.
    expect(similarity("안녕하세요", "안녕하세")).toBe(80);
    // One extra letter: distance 1, longer string has 7 letters.
    expect(similarity("привет", "приветт")).toBe(86);
  });

  it("is 0 when nothing matches", () => {
    expect(similarity("да", "нет")).toBe(0);
    expect(similarity("안녕", "")).toBe(0);
  });

  it("is 0 when the target is empty", () => {
    expect(similarity("", "anything")).toBe(0);
    expect(similarity("?!", "")).toBe(0);
  });

  it("stays within 0..100", () => {
    for (const [t, h] of [
      ["a", "bbbbbbbbbb"],
      ["спасибо", "с"],
      ["감사합니다", "감사합니다감사합니다"],
    ]) {
      const s = similarity(t, h);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(100);
    }
  });
});

describe("bestMatch", () => {
  it("picks the alternative closest to the target", () => {
    expect(bestMatch("спасибо", ["спосибо", "спасибо", "привет"])).toEqual({
      text: "спасибо",
      score: 100,
    });
  });

  it("keeps the first of equally good alternatives", () => {
    expect(bestMatch("привет", ["привт", "приве"]).text).toBe("привт");
  });

  it("falls back to the first alternative with score 0 when none match", () => {
    expect(bestMatch("да", ["нет", "xyz"])).toEqual({ text: "нет", score: 0 });
  });

  it("handles an empty list", () => {
    expect(bestMatch("да", [])).toEqual({ text: "", score: 0 });
  });
});

describe("markTarget", () => {
  const okFlags = (r: { ok: boolean }[]) => r.map((x) => x.ok);

  it("marks every character as heard on an exact match", () => {
    const r = markTarget("Привет!", "привет");
    expect(r.map((x) => x.ch).join("")).toBe("Привет!");
    expect(okFlags(r).every(Boolean)).toBe(true);
  });

  it("marks missing characters as not heard", () => {
    expect(okFlags(markTarget("привет", "прет"))).toEqual([true, true, false, false, true, true]);
  });

  it("always marks spaces and punctuation as heard", () => {
    const r = markTarget("да, нет", "");
    expect(r.map((x) => [x.ch, x.ok])).toEqual([
      ["д", false],
      ["а", false],
      [",", true],
      [" ", true],
      ["н", false],
      ["е", false],
      ["т", false],
    ]);
  });

  it("matches ё in the target against е in the transcript", () => {
    expect(okFlags(markTarget("ещё", "еще"))).toEqual([true, true, true]);
  });

  it("ignores extra words in the transcript", () => {
    expect(okFlags(markTarget("감사", "네 감사합니다"))).toEqual([true, true]);
  });

  it("returns an empty list for an empty target", () => {
    expect(markTarget("", "anything")).toEqual([]);
  });
});

describe("verdict", () => {
  it.each([
    [100, "Clear and accurate."],
    [90, "Clear and accurate."],
    [89, "Close. Listen once more and repeat."],
    [75, "Close. Listen once more and repeat."],
    [74, "Partly there. Try it slower."],
    [50, "Partly there. Try it slower."],
    [49, "Not recognised yet. Play it, then copy the rhythm."],
    [0, "Not recognised yet. Play it, then copy the rhythm."],
  ])("score %i gives %s", (score, text) => {
    expect(verdict(score)).toBe(text);
  });
});
