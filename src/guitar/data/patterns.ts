/**
 * Strumming and fingerpicking patterns. These are generic exercises written for this
 * app, not taken from any song.
 */

export interface StrumPattern {
  id: string;
  name: string;
  beatsPerBar: number;
  stepsPerBeat: number;
  /** One character per step: D down, U up, d/u light, x muted chuck, - miss (hand keeps moving). */
  strokes: string;
  tip: string;
  level: 1 | 2 | 3;
}

export const STRUM_PATTERNS: StrumPattern[] = [
  {
    id: "quarters",
    name: "Four downs",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    strokes: "D-D-D-D-",
    tip: "One down strum on each beat. Keep your hand moving up between them without touching the strings.",
    level: 1,
  },
  {
    id: "eighths",
    name: "Down-up eighths",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    strokes: "DUDUDUDU",
    tip: 'Down on the numbers, up on the "and". Ups only need the top three or four strings.',
    level: 1,
  },
  {
    id: "folk",
    name: "Folk pattern (D DU UDU)",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    strokes: "D-DU-UDU",
    tip: "The most useful pattern there is. Your hand never stops: on the gaps it swings past the strings without hitting them.",
    level: 2,
  },
  {
    id: "waltz",
    name: "Waltz (3/4)",
    beatsPerBar: 3,
    stepsPerBeat: 2,
    strokes: "D-DUDU",
    tip: "For songs in three. Lean on the first beat of each bar.",
    level: 2,
  },
  {
    id: "chuck",
    name: "Backbeat chuck",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    strokes: "DUxUDUxU",
    tip: 'On beats 2 and 4, let the side of your strumming hand land on the strings to mute them as you strum: a percussive "chk".',
    level: 3,
  },
  {
    id: "offbeat",
    name: "Offbeat (reggae)",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    strokes: "-U-U-U-U",
    tip: 'Only the "and" of each beat. Mute the strings right after each up strum by easing off the fretting hand.',
    level: 2,
  },
  {
    id: "sixeight",
    name: "6/8 ballad",
    beatsPerBar: 2,
    stepsPerBeat: 3,
    strokes: "DduDdu",
    tip: "Two big beats, each split into three. Accent the first strum of each group.",
    level: 2,
  },
  {
    id: "sixteenths",
    name: "Sixteenths",
    beatsPerBar: 4,
    stepsPerBeat: 4,
    strokes: "D-DU-UDUD-DU-UDU",
    tip: "The folk pattern in double time. Keep the wrist loose; this is a speed builder.",
    level: 3,
  },
];

/** Fingerpicking tokens: B root bass, A alternate bass, 4 D string, 3 G, 2 B, 1 high e. */
export type PickToken = "B" | "A" | "4" | "3" | "2" | "1";

export interface PickPattern {
  id: string;
  name: string;
  beatsPerBar: number;
  stepsPerBeat: number;
  /** Strings to pluck at each step; an empty array is a rest. */
  steps: PickToken[][];
  tip: string;
  level: 1 | 2 | 3;
}

const p = (s: string): PickToken[][] => s.split(" ").map((g) => (g === "." ? [] : (g.split("+") as PickToken[])));

export const PICK_PATTERNS: PickPattern[] = [
  {
    id: "arp",
    name: "Simple arpeggio",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    steps: p("B 3 2 1 A 3 2 1"),
    tip: "Thumb plays the bass notes; index, middle and ring take the G, B and high e strings. Keep each finger on its own string.",
    level: 1,
  },
  {
    id: "rolling",
    name: "Rolling",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    steps: p("B 3 2 3 1 3 2 3"),
    tip: "The index finger returns to the G string between every note. Let everything ring.",
    level: 2,
  },
  {
    id: "pinch",
    name: "Pinch",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    steps: p("B+1 3 2 3 A+1 3 2 3"),
    tip: "On beats 1 and 3 the thumb and ring finger pluck together, like a pinch.",
    level: 2,
  },
  {
    id: "travis",
    name: "Alternating bass (Travis-style)",
    beatsPerBar: 4,
    stepsPerBeat: 2,
    steps: p("B+1 . A 2 B 1 A 2"),
    tip: "The thumb keeps a steady beat on two bass strings; the fingers fall between. Practise the thumb alone first.",
    level: 3,
  },
  {
    id: "sixeight",
    name: "6/8 arpeggio",
    beatsPerBar: 2,
    stepsPerBeat: 3,
    steps: p("B 3 2 1 2 3"),
    tip: "Up the strings and back down, six even notes per bar. The classic folk ballad accompaniment.",
    level: 1,
  },
  {
    id: "waltz",
    name: "Waltz bass-chord-chord",
    beatsPerBar: 3,
    stepsPerBeat: 2,
    steps: p("B . 3+2+1 . 3+2+1 ."),
    tip: "Bass on beat one, then pluck the top three strings together on beats two and three.",
    level: 1,
  },
];

/** Chord loops used by the strumming, fingerstyle and chord-change tools. */
export const PROGRESSIONS: { id: string; name: string; chords: string[]; level: 1 | 2 | 3 }[] = [
  { id: "g-c", name: "G and C", chords: ["G", "C"], level: 1 },
  { id: "em-am", name: "Em and Am", chords: ["Em", "Am"], level: 1 },
  { id: "c-am-dm-g", name: "C Am Dm G", chords: ["C", "Am", "Dm", "G"], level: 1 },
  { id: "g-em-c-d", name: "G Em C D", chords: ["G", "Em", "C", "D"], level: 1 },
  { id: "a-d-e", name: "A D E", chords: ["A", "D", "E", "A"], level: 1 },
  { id: "am-e", name: "Am E", chords: ["Am", "E"], level: 1 },
  { id: "c-g-am-fmaj7", name: "C G Am Fmaj7", chords: ["C", "G", "Am", "Fmaj7"], level: 2 },
  { id: "d-a-bm-g", name: "D A Bm G", chords: ["D", "A", "Bm", "G"], level: 3 },
];
