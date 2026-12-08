/**
 * Backing tracks. Only chord progressions are stored, and every track is played by the
 * app's own synth. Named songs are traditional or public domain; the chord charts are
 * the common folk versions written from memory, so check them against a version you like.
 */

export type Feel = "straight" | "waltz" | "sixeight" | "shuffle";

export interface Song {
  id: string;
  title: string;
  origin: string;
  bpm: number;
  feel: Feel;
  /** One entry per bar; two chords in a bar split it in half, e.g. "D A". */
  bars: string[];
  level: 1 | 2 | 3;
  note?: string;
}

export const SONGS: Song[] = [
  {
    id: "four-chord",
    title: "Four-chord pop loop",
    origin: "Practice progression (G D Em C)",
    bpm: 92,
    feel: "straight",
    bars: ["G", "D", "Em", "C", "G", "D", "Em", "C"],
    level: 1,
  },
  {
    id: "amazing-grace",
    title: "Amazing Grace",
    origin: "Traditional hymn, 1779",
    bpm: 84,
    feel: "waltz",
    bars: ["G", "G", "C", "G", "G", "G", "D", "D", "G", "G7", "C", "G", "G", "D", "G", "G"],
    level: 1,
  },
  {
    id: "saints",
    title: "When the Saints Go Marching In",
    origin: "Traditional spiritual",
    bpm: 112,
    feel: "straight",
    bars: ["C", "C", "C", "C", "C", "C", "G", "G", "C", "C7", "F", "F", "C", "G", "C", "C"],
    level: 2,
    note: "Has an F barre chord. Swap in Fmaj7 if F isn't comfortable yet.",
  },
  {
    id: "rising-sun",
    title: "House of the Rising Sun",
    origin: "Traditional folk song",
    bpm: 66,
    feel: "sixeight",
    bars: ["Am", "C", "D", "F", "Am", "C", "E", "E", "Am", "C", "D", "F", "Am", "E", "Am", "E"],
    level: 2,
    note: "Pick it with the 6/8 arpeggio from Fingerstyle. F can be Fmaj7.",
  },
  {
    id: "blues-a",
    title: "12-bar blues in A",
    origin: "Blues form",
    bpm: 96,
    feel: "shuffle",
    bars: ["A7", "A7", "A7", "A7", "D7", "D7", "A7", "A7", "E7", "D7", "A7", "E7"],
    level: 2,
  },
  {
    id: "oh-susanna",
    title: "Oh! Susanna",
    origin: "Stephen Foster, 1848",
    bpm: 104,
    feel: "straight",
    bars: ["G", "G", "G", "D", "G", "G", "D", "G", "G", "G", "G", "D", "G", "G", "D", "G", "C", "C", "G", "D", "G", "G", "D", "G"],
    level: 1,
  },
  {
    id: "fifties",
    title: "Fifties ballad loop",
    origin: "Practice progression (C Am F G)",
    bpm: 72,
    feel: "waltz",
    bars: ["C", "Am", "F", "G", "C", "Am", "F", "G"],
    level: 2,
    note: "F can be Fmaj7.",
  },
  {
    id: "andalusian",
    title: "Spanish descent",
    origin: "Practice progression (Am G F E)",
    bpm: 100,
    feel: "straight",
    bars: ["Am", "G", "F", "E", "Am", "G", "F", "E"],
    level: 2,
  },
  {
    id: "canon",
    title: "Canon in D",
    origin: "Pachelbel, c. 1700",
    bpm: 66,
    feel: "straight",
    bars: ["D A", "Bm F#m", "G D", "G A", "D A", "Bm F#m", "G D", "G A"],
    level: 3,
    note: "Two chords per bar, with Bm and F#m barre chords.",
  },
];

/** Chords used in a song, in order of first appearance. */
export function songChords(song: Song): string[] {
  return [...new Set(song.bars.flatMap((b) => b.split(" ")))];
}

/** Optional easier shapes for barre chords. */
export const EASY_SWAPS: Record<string, string> = { F: "Fmaj7" };
