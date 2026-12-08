import { bassStrings, chord, type Chord } from "./data/chords";
import { STEPS_PER_BEAT, type Melody, type TabNote } from "./data/melodies";
import type { PickPattern, PickToken } from "./data/patterns";
import { STANDARD, firstPosition } from "./theory";

/** Lay a melody out as tab in open position, one step per eighth note. */
export function melodyToTab(m: Melody): TabNote[] {
  const out: TabNote[] = [];
  let step = 0;
  for (const [midi, beats] of m.notes) {
    const len = Math.round(beats * STEPS_PER_BEAT);
    const pos = firstPosition(midi);
    if (pos) out.push({ step, len, midi, ...pos });
    step += len;
  }
  return out;
}

export function tabLength(notes: TabNote[]): number {
  return notes.reduce((n, x) => Math.max(n, x.step + x.len), 0);
}

const TOKEN_STRING: Record<Exclude<PickToken, "B" | "A">, number> = { "4": 2, "3": 3, "2": 4, "1": 5 };

/** A fingerpicking pattern played over a list of chords, one bar each. */
export function pickingToTab(pattern: PickPattern, chords: string[]): TabNote[] {
  const out: TabNote[] = [];
  const perBar = pattern.steps.length;
  chords.forEach((name, bar) => {
    const ch: Chord = chord(name);
    const { root, alt } = bassStrings(ch);
    pattern.steps.forEach((tokens, i) => {
      for (const t of tokens) {
        const s = t === "B" ? root : t === "A" ? alt : TOKEN_STRING[t];
        const fret = ch.frets[s];
        if (fret < 0) continue;
        out.push({ step: bar * perBar + i, len: 1, string: s, fret, midi: STANDARD[s] + fret });
      }
    });
  });
  return out;
}

/** Group tab notes by step for drawing and playback. */
export function byStep(notes: TabNote[]): Map<number, TabNote[]> {
  const m = new Map<number, TabNote[]>();
  for (const n of notes) m.set(n.step, [...(m.get(n.step) ?? []), n]);
  return m;
}
