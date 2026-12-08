import { STANDARD, pcFromName, pitchClass } from "../theory";

export type Quality = "" | "m" | "7" | "maj7" | "m7" | "sus2" | "sus4" | "add9" | "5";

export const QUALITY_INTERVALS: Record<Quality, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  add9: [0, 2, 4, 7],
  "5": [0, 7],
};

export const QUALITY_NAMES: Record<Quality, string> = {
  "": "major",
  m: "minor",
  "7": "dominant 7th",
  maj7: "major 7th",
  m7: "minor 7th",
  sus2: "suspended 2nd",
  sus4: "suspended 4th",
  add9: "added 9th",
  "5": "power chord",
};

export interface Chord {
  name: string;
  root: string;
  quality: Quality;
  /** Fret per string, low E to high e. -1 = don't play. */
  frets: number[];
  /** Finger per string (1 index .. 4 pinky, 0 open or not played). */
  fingers: number[];
  /** Fret of a barre, if the shape has one. */
  barre?: number;
  level: 1 | 2 | 3;
}

function c(name: string, root: string, quality: Quality, shape: string, fingers: string, level: 1 | 2 | 3, barre?: number): Chord {
  const parse = (s: string) => s.split("").map((ch) => (ch === "x" ? -1 : parseInt(ch, 10)));
  return { name, root, quality, frets: parse(shape), fingers: parse(fingers).map((f) => Math.max(0, f)), level, barre };
}

/** Shapes written low E to high e; fingers likewise ("x"/0 = none). */
export const CHORDS: Chord[] = [
  c("Em", "E", "m", "022000", "023000", 1),
  c("E", "E", "", "022100", "023100", 1),
  c("Am", "A", "m", "x02210", "x02310", 1),
  c("A", "A", "", "x02220", "x01230", 1),
  c("C", "C", "", "x32010", "x32010", 1),
  c("D", "D", "", "xx0232", "xx0132", 1),
  c("Dm", "D", "m", "xx0231", "xx0231", 1),
  c("G", "G", "", "320003", "210003", 1),
  c("E5", "E", "5", "022xxx", "012xxx", 1),
  c("A5", "A", "5", "x022xx", "x012xx", 1),
  c("E7", "E", "7", "020100", "020100", 2),
  c("A7", "A", "7", "x02020", "x02030", 2),
  c("D7", "D", "7", "xx0212", "xx0213", 2),
  c("G7", "G", "7", "320001", "320001", 2),
  c("C7", "C", "7", "x32310", "x32410", 2),
  c("B7", "B", "7", "x21202", "x21304", 2),
  c("Am7", "A", "m7", "x02010", "x02010", 2),
  c("Em7", "E", "m7", "020000", "010000", 2),
  c("Cmaj7", "C", "maj7", "x32000", "x32000", 2),
  c("Fmaj7", "F", "maj7", "xx3210", "xx3210", 2),
  c("Dsus2", "D", "sus2", "xx0230", "xx0130", 2),
  c("Dsus4", "D", "sus4", "xx0233", "xx0134", 2),
  c("Asus2", "A", "sus2", "x02200", "x01200", 2),
  c("Asus4", "A", "sus4", "x02230", "x01230", 2),
  c("Cadd9", "C", "add9", "x32033", "x21034", 2),
  c("G5", "G", "5", "355xxx", "134xxx", 2),
  c("F", "F", "", "133211", "134211", 3, 1),
  c("Bm", "B", "m", "x24432", "x13421", 3, 2),
  c("F#m", "F#", "m", "244222", "134111", 3, 2),
  c("Bb", "Bb", "", "x13331", "x12341", 3, 1),
  c("B", "B", "", "x24442", "x12341", 3, 2),
  c("Gm", "G", "m", "355333", "134111", 3, 3),
];

export const CHORD_BY_NAME: Record<string, Chord> = Object.fromEntries(CHORDS.map((ch) => [ch.name, ch]));

export function chord(name: string): Chord {
  const ch = CHORD_BY_NAME[name];
  if (!ch) throw new Error(`No shape for chord ${name}`);
  return ch;
}

/** MIDI notes the shape sounds, low to high. */
export function chordMidis(ch: Chord, tuning: number[] = STANDARD): number[] {
  return ch.frets.flatMap((f, s) => (f < 0 ? [] : [tuning[s] + f]));
}

export function chordPitchClasses(ch: Chord): number[] {
  const root = pcFromName(ch.root);
  return QUALITY_INTERVALS[ch.quality].map((i) => (root + i) % 12);
}

/** Lowest played string that sounds the root, then a second bass string for alternating-bass patterns. */
export function bassStrings(ch: Chord): { root: number; alt: number } {
  const rootPc = pcFromName(ch.root);
  let root = ch.frets.findIndex((f, s) => f >= 0 && pitchClass(STANDARD[s] + f) === rootPc);
  if (root < 0) root = ch.frets.findIndex((f) => f >= 0);
  let alt = root + 1;
  // A string four apart from the root keeps the alternating bass low (e.g. G: 6th then 4th string).
  if (root === 0 && ch.frets[2] >= 0) alt = 2;
  if (ch.frets[alt] === undefined || ch.frets[alt] < 0) alt = root;
  return { root, alt };
}
