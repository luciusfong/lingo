import { useState } from "react";
import { now, pluck, strum } from "../audio";
import { CHORDS, QUALITY_INTERVALS, QUALITY_NAMES, chordMidis, type Chord } from "../data/chords";
import { pcFromName, noteName, STRING_LABELS } from "../theory";
import type { GuitarProps } from "../progress";
import { ChordDiagram, Chips } from "./shared";

type Level = "1" | "2" | "3";
const LEVELS: { id: Level; label: string }[] = [
  { id: "1", label: "First chords" },
  { id: "2", label: "Sevenths & colours" },
  { id: "3", label: "Barre chords" },
];

const DEGREE = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];

export function playChord(ch: Chord, up = false) {
  strum(chordMidis(ch), undefined, { up });
}

export function arpeggiate(ch: Chord) {
  const t = now();
  chordMidis(ch).forEach((m, i) => pluck(m, t + i * 0.22, { gain: 0.45 }));
}

export function Chords(_: GuitarProps) {
  const [level, setLevel] = useState<Level>("1");
  const [sel, setSel] = useState<Chord>(CHORDS[0]);
  const list = CHORDS.filter((c) => String(c.level) === level);
  const root = pcFromName(sel.root);

  return (
    <div className="module">
      <Chips
        label="Chord level"
        value={level}
        options={LEVELS}
        onChange={(l) => {
          setLevel(l);
          setSel(CHORDS.find((c) => String(c.level) === l)!);
        }}
      />
      <section className="stage stage-left">
        <div className="chord-grid">
          {list.map((c) => (
            <button
              key={c.name}
              className={`chord-card${c === sel ? " selected" : ""}`}
              onClick={() => {
                setSel(c);
                playChord(c);
              }}
              aria-pressed={c === sel}
            >
              <ChordDiagram chord={c} size={0.8} />
            </button>
          ))}
        </div>
        {level === "3" && (
          <p className="note">
            Barre chords take weeks to sound clean. Press with the bony side of your index finger, keep your thumb low behind the neck, and
            check each string one at a time.
          </p>
        )}
      </section>
      <aside className="stage chord-detail">
        <ChordDiagram chord={sel} size={1.6} />
        <p className="meaning">
          {sel.root} {QUALITY_NAMES[sel.quality]}
        </p>
        <p className="note">
          Notes: {QUALITY_INTERVALS[sel.quality].map((i) => `${noteName(root + i, sel.root.includes("b"))} (${DEGREE[i]})`).join(", ")}
        </p>
        <div className="controls">
          <button className="btn btn-seal" onClick={() => playChord(sel)}>
            Strum
          </button>
          <button className="btn" onClick={() => arpeggiate(sel)}>
            String by string
          </button>
        </div>
        <ol className="string-check">
          {sel.frets
            .map((f, s) => (
              <li key={s}>
                <span>{STRING_LABELS[s]}</span>
                {f < 0 ? "don't play" : f === 0 ? "open" : `fret ${f}, finger ${sel.fingers[s]}`}
              </li>
            ))
            .reverse()}
        </ol>
        <p className="note">
          Play each string slowly and listen: if one buzzes or is dead, press closer to the fret and arch your fingers.
        </p>
      </aside>
    </div>
  );
}
