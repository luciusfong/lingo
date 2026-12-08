/** Music theory helpers for the guitar course. Strings are indexed 0..5 from low E to high e. */

export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
export const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"] as const;
export const NATURALS = ["C", "D", "E", "F", "G", "A", "B"] as const;

export interface Tuning {
  id: string;
  name: string;
  /** MIDI note of each open string, low to high. */
  strings: number[];
}

export const TUNINGS: Tuning[] = [
  { id: "standard", name: "Standard (E A D G B E)", strings: [40, 45, 50, 55, 59, 64] },
  { id: "dropd", name: "Drop D (D A D G B E)", strings: [38, 45, 50, 55, 59, 64] },
  { id: "halfdown", name: "Half step down (Eb Ab Db Gb Bb Eb)", strings: [39, 44, 49, 54, 58, 63] },
  { id: "openg", name: "Open G (D G D G B D)", strings: [38, 43, 50, 55, 59, 62] },
  { id: "dadgad", name: "DADGAD", strings: [38, 45, 50, 55, 57, 62] },
];

export const STANDARD = TUNINGS[0].strings;

/** Names shown beside each string, low to high. */
export const STRING_LABELS = ["E", "A", "D", "G", "B", "e"];

export function midiToFreq(midi: number, a4 = 440): number {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidi(freq: number, a4 = 440): number {
  return 69 + 12 * Math.log2(freq / a4);
}

export function pitchClass(midi: number): number {
  return ((Math.round(midi) % 12) + 12) % 12;
}

export function noteName(midi: number, flats = false): string {
  return (flats ? FLAT_NAMES : NOTE_NAMES)[pitchClass(midi)];
}

export function octave(midi: number): number {
  return Math.floor(Math.round(midi) / 12) - 1;
}

export function fullName(midi: number): string {
  return `${noteName(midi)}${octave(midi)}`;
}

/** Nearest note to a frequency, and how far off it is in cents (-50..50). */
export function nearestNote(freq: number, a4 = 440): { midi: number; cents: number } {
  const exact = freqToMidi(freq, a4);
  const midi = Math.round(exact);
  return { midi, cents: (exact - midi) * 100 };
}

export function noteAt(stringIndex: number, fret: number, tuning: number[] = STANDARD): number {
  return tuning[stringIndex] + fret;
}

/** Pitch class index from a name such as "F#" or "Bb". */
export function pcFromName(name: string): number {
  const sharp = NOTE_NAMES.indexOf(name as (typeof NOTE_NAMES)[number]);
  if (sharp >= 0) return sharp;
  const flat = FLAT_NAMES.indexOf(name as (typeof FLAT_NAMES)[number]);
  if (flat >= 0) return flat;
  throw new Error(`Unknown note ${name}`);
}

/** Every fret (0..maxFret) on every string where a pitch class sits. */
export function positionsOf(pc: number, maxFret = 12, tuning: number[] = STANDARD): { string: number; fret: number }[] {
  const out: { string: number; fret: number }[] = [];
  tuning.forEach((open, s) => {
    for (let f = 0; f <= maxFret; f++) if (pitchClass(open + f) === pc) out.push({ string: s, fret: f });
  });
  return out;
}

/**
 * Where to play a melody note in open position: the string that needs the lowest fret.
 * Returns null if the note is out of the guitar's range.
 */
export function firstPosition(midi: number, tuning: number[] = STANDARD): { string: number; fret: number } | null {
  let best: { string: number; fret: number } | null = null;
  tuning.forEach((open, s) => {
    const fret = midi - open;
    if (fret >= 0 && fret <= 20 && (!best || fret < best.fret)) best = { string: s, fret };
  });
  return best;
}

export const INTERVALS = [
  { semis: 1, name: "Minor 2nd", short: "m2" },
  { semis: 2, name: "Major 2nd", short: "M2" },
  { semis: 3, name: "Minor 3rd", short: "m3" },
  { semis: 4, name: "Major 3rd", short: "M3" },
  { semis: 5, name: "Perfect 4th", short: "P4" },
  { semis: 6, name: "Tritone", short: "TT" },
  { semis: 7, name: "Perfect 5th", short: "P5" },
  { semis: 8, name: "Minor 6th", short: "m6" },
  { semis: 9, name: "Major 6th", short: "M6" },
  { semis: 10, name: "Minor 7th", short: "m7" },
  { semis: 11, name: "Major 7th", short: "M7" },
  { semis: 12, name: "Octave", short: "P8" },
];
