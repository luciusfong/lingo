import { describe, expect, it } from "vitest";
import { languageList } from ".";
import { cells } from "../lib/text";

const repeated = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);
const scripts: Partial<Record<string, RegExp>> = {
  ar: /\p{Script=Arabic}/u, bn: /\p{Script=Bengali}/u, bo: /\p{Script=Tibetan}/u, el: /\p{Script=Greek}/u,
  hi: /\p{Script=Devanagari}/u, ko: /\p{Script=Hangul}/u, ru: /\p{Script=Cyrillic}/u, th: /\p{Script=Thai}/u,
};

describe.each(languageList.map((l) => [l.name, l] as const))("%s course", (_, lang) => {
  it("has no repeated ids, phrases or letters", () => {
    expect(repeated(lang.phrases.map((p) => p.id))).toEqual([]);
    expect(repeated(lang.phrases.map((p) => p.text))).toEqual([]);
    expect(repeated(lang.letters.map((l) => l.char))).toEqual([]);
    expect(repeated(lang.dialogues.map((d) => d.id))).toEqual([]);
  });

  it("has every field filled in and NFC text", () => {
    const strings = [
      ...lang.phrases.flatMap((p) => [p.text, p.roman, p.meaning, p.theme]),
      ...lang.letters.flatMap((l) => [l.char, l.sound, l.example, l.group]),
      ...lang.dialogues.flatMap((d) => d.lines.flatMap((l) => [l.speaker, l.text, l.meaning])),
    ];
    expect(strings.filter((s) => !s.trim() || s !== s.trim())).toEqual([]);
    expect(lang.phrases.filter((p) => cells(p.text, lang.code).join("") !== p.text.normalize("NFC"))).toEqual([]);
  });

  it("uses only its own script, with no letters from a look-alike one", () => {
    const own = scripts[lang.code] ?? /\p{Script=Latin}/u;
    const texts = [...lang.phrases.map((p) => p.text), ...lang.dialogues.flatMap((d) => d.lines.map((l) => l.text)), ...lang.letters.map((l) => l.char)];
    // Abbreviations such as IT keep their Latin capitals.
    const words = texts.flatMap((t) => t.split(/[^\p{L}\p{M}]+/u)).filter((w) => !/^[A-Z]+$/.test(w));
    expect(words.filter((t) => Array.from(t).some((c) => /\p{L}/u.test(c) && !own.test(c)))).toEqual([]);
  });

  it("shows each letter in its example word", () => {
    if (lang.roots) return;
    const bare = (s: string) => s.toLocaleLowerCase(lang.bcp47).replace(/ς/g, "σ").normalize("NFD").replace(/[\u0300\u0301]/g, "");
    // Thai and Tibetan vowels are shown on a carrier letter, and Hangul letters inside a syllable.
    const misfits = lang.letters.filter((l) => lang.code !== "ko" && !/vowel/i.test(l.group) && !bare(l.example).includes(bare(l.char)));
    expect(misfits.map((l) => `${l.char} ${l.example}`)).toEqual([]);
  });

  it("has answerable questions", () => {
    for (const q of lang.dialogues.flatMap((d) => d.questions)) {
      expect(q.options[q.answer]).toBeTruthy();
      expect(repeated(q.options)).toEqual([]);
    }
  });
});
