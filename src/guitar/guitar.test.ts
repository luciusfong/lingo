import { describe, expect, it } from "vitest";
import { detectPitch } from "./pitch";
import { STANDARD, firstPosition, fullName, midiToFreq, nearestNote, noteAt, positionsOf, pcFromName } from "./theory";
import { CHORDS, bassStrings, chord, chordMidis, chordPitchClasses } from "./data/chords";
import { MELODIES } from "./data/melodies";
import { SONGS, songChords } from "./data/songs";
import { PICK_PATTERNS, PROGRESSIONS, STRUM_PATTERNS } from "./data/patterns";
import { melodyToTab, pickingToTab, tabLength } from "./tab";

function tone(freq: number, sr = 44100, n = 4096, harmonics = [1, 0.6, 0.4, 0.25]) {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) b[i] = harmonics.reduce((s, a, h) => s + a * Math.sin((2 * Math.PI * freq * (h + 1) * i) / sr), 0) * 0.2;
  return b;
}

describe("theory", () => {
  it("names the open strings", () => {
    expect(STANDARD.map(fullName)).toEqual(["E2", "A2", "D3", "G3", "B3", "E4"]);
    expect(fullName(noteAt(1, 3))).toBe("C3");
  });
  it("finds the nearest note and cents", () => {
    const r = nearestNote(midiToFreq(45) * Math.pow(2, 10 / 1200));
    expect(r.midi).toBe(45);
    expect(r.cents).toBeCloseTo(10, 5);
  });
  it("puts melody notes in open position", () => {
    expect(firstPosition(59)).toEqual({ string: 4, fret: 0 }); // B3 on the open B string
    expect(firstPosition(60)).toEqual({ string: 4, fret: 1 }); // C4
    expect(firstPosition(57)).toEqual({ string: 3, fret: 2 }); // A3
    expect(firstPosition(30)).toBeNull();
  });
  it("lists every A up to fret 12", () => {
    const a = positionsOf(pcFromName("A"));
    expect(a).toContainEqual({ string: 1, fret: 0 });
    expect(a).toContainEqual({ string: 0, fret: 5 });
    expect(a).toHaveLength(7); // 5th fret E, open and 12th A, 7th D, 2nd G, 10th B, 5th e
  });
});

describe("pitch detection", () => {
  for (const midi of [...STANDARD, 38, 76, 84]) {
    it(`hears ${fullName(midi)} within 3 cents`, () => {
      const f = midiToFreq(midi);
      const r = detectPitch(tone(f), 44100);
      expect(r).not.toBeNull();
      const { midi: m, cents } = nearestNote(r!.freq);
      expect(m).toBe(midi);
      expect(Math.abs(cents)).toBeLessThan(3);
    });
  }
  it("hears a tone 20 cents sharp", () => {
    const r = detectPitch(tone(midiToFreq(55) * Math.pow(2, 20 / 1200), 48000), 48000);
    expect(nearestNote(r!.freq).cents).toBeCloseTo(20, 0);
  });
  it("ignores silence and noise", () => {
    expect(detectPitch(new Float32Array(4096), 44100)).toBeNull();
    const noise = new Float32Array(4096).map(() => (Math.random() * 2 - 1) * 0.3);
    const r = detectPitch(noise, 44100);
    expect(r === null || r.clarity < 0.8).toBe(true);
  });
});

describe("chord shapes", () => {
  for (const ch of CHORDS) {
    it(`${ch.name} only sounds its own notes and includes the root`, () => {
      expect(ch.frets).toHaveLength(6);
      expect(ch.fingers).toHaveLength(6);
      const pcs = new Set(chordPitchClasses(ch));
      const played = chordMidis(ch).map((m) => m % 12);
      for (const pc of played) expect(pcs.has(pc)).toBe(true);
      expect(played).toContain(pcFromName(ch.root));
      // Lowest note is the root for every shape in this list.
      expect(played[0]).toBe(pcFromName(ch.root));
    });
  }
  it("picks sensible bass strings", () => {
    expect(bassStrings(chord("C"))).toEqual({ root: 1, alt: 2 });
    expect(bassStrings(chord("G"))).toEqual({ root: 0, alt: 2 });
    expect(bassStrings(chord("D")).root).toBe(2);
  });
});

describe("content", () => {
  it("every chord a song, loop or pattern uses has a shape", () => {
    for (const s of SONGS) for (const c of songChords(s)) expect(() => chord(c)).not.toThrow();
    for (const p of PROGRESSIONS) for (const c of p.chords) expect(() => chord(c)).not.toThrow();
  });
  it("patterns fill whole bars", () => {
    for (const p of STRUM_PATTERNS) expect(p.strokes).toHaveLength(p.beatsPerBar * p.stepsPerBeat);
    for (const p of PICK_PATTERNS) expect(p.steps).toHaveLength(p.beatsPerBar * p.stepsPerBeat);
  });
  it("melodies fill whole bars and fit open position", () => {
    for (const m of MELODIES) {
      const beats = m.notes.reduce((s, [, b]) => s + b, 0) - (m.pickup ?? 0);
      expect(beats % m.beatsPerBar, m.id).toBe(0);
      const tab = melodyToTab(m);
      expect(tab, m.id).toHaveLength(m.notes.length);
      for (const n of tab) expect(n.fret, m.id).toBeLessThanOrEqual(5);
    }
  });
  it("fingerpicking tab uses the chord's frets", () => {
    const tab = pickingToTab(PICK_PATTERNS[0], ["C", "G"]);
    expect(tabLength(tab)).toBe(16);
    expect(tab[0]).toMatchObject({ string: 1, fret: 3 }); // C bass on the A string
    expect(tab[8]).toMatchObject({ string: 0, fret: 3 }); // G bass on the low E
  });
});
