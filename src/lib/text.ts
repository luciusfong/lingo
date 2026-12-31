// Splitting text into the pieces that are shown, marked and written one per square.
import type { LangCode } from "../data/types";

/**
 * Splits text into whole written characters. Vowel signs, tone marks and stacked letters stay with
 * the letter they belong to, and Hindi and Bengali conjuncts (joined by a virama) stay in one piece.
 */
export function graphemes(text: string): string[] {
  const out: string[] = [];
  for (const ch of text.normalize("NFC")) {
    const prev = out[out.length - 1];
    // Thai ำ is a letter to Unicode but is written on top of the consonant before it.
    const attaches = /[\p{M}\u0e33\u200c\u200d]/u.test(ch) || (prev !== undefined && /[\u094d\u09cd]\u200d?$/.test(prev) && /\p{L}/u.test(ch));
    if (attaches && prev !== undefined && prev !== " ") out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

/**
 * The squares a phrase is set in: usually one character each. Arabic letters join up, so a square
 * holds a word; Tibetan is read by the syllable, so a square holds one, with its closing dot.
 */
export function cells(text: string, code: LangCode): string[] {
  if (code === "ar") return text.match(/\s|[.,!?؟،؛]|[^\s.,!?؟،؛]+/gu) ?? [];
  if (code === "bo") return text.match(/\s|[^\s་།]+[་།]*|[་།]+/gu) ?? [];
  return graphemes(text);
}
