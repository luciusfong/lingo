import { useState } from "react";
import { now, pluck, strum } from "../audio";
import { CHORDS, chordMidis, type Chord } from "../data/chords";
import { addTally, type GuitarProps } from "../progress";
import { INTERVALS, STANDARD, STRING_LABELS } from "../theory";
import { Chips, pct } from "./shared";

type Mode = "pitch" | "interval" | "quality" | "string" | "chord";

interface Round {
  /** Plays the question. */
  play: () => void;
  options: string[];
  answer: string;
  /** Plays the picked option, to compare. */
  hear?: (opt: string) => void;
}

const rand = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const shuffle = <T,>(xs: T[]) => [...xs].sort(() => Math.random() - 0.5);

const EASY_INTERVALS = [4, 5, 7, 12];
const OPEN_CHORDS = ["G", "C", "D", "Em", "Am", "E", "A", "Dm"];

function playChord(ch: Chord) {
  strum(chordMidis(ch), now(), { spread: 0.02 });
}

function makeRound(mode: Mode, hard: boolean): Round {
  if (mode === "pitch") {
    const a = 52 + Math.floor(Math.random() * 18);
    const gap = (hard ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 5)) * (Math.random() < 0.5 ? -1 : 1);
    const b = a + gap;
    return {
      play: () => {
        const t = now();
        pluck(a, t, { dur: 0.9 });
        pluck(b, t + 0.9, { dur: 1.2 });
      },
      options: ["Lower", "Higher"],
      answer: gap > 0 ? "Higher" : "Lower",
    };
  }
  if (mode === "interval") {
    const pool = INTERVALS.filter((i) => hard || EASY_INTERVALS.includes(i.semis));
    const iv = rand(pool);
    const root = 48 + Math.floor(Math.random() * 12);
    const hearIv = (semis: number) => {
      const t = now();
      pluck(root, t, { dur: 0.8 });
      pluck(root + semis, t + 0.8, { dur: 1.2 });
    };
    return {
      play: () => hearIv(iv.semis),
      options: pool.map((i) => i.name),
      answer: iv.name,
      hear: (name) => hearIv(INTERVALS.find((i) => i.name === name)!.semis),
    };
  }
  if (mode === "quality") {
    const quals = hard ? (["", "m", "7"] as const) : (["", "m"] as const);
    const label = { "": "Major", m: "Minor", "7": "Dominant 7th" } as const;
    const q = rand([...quals]);
    const ch = rand(CHORDS.filter((c) => c.quality === q && c.level < 3));
    return {
      play: () => playChord(ch),
      options: quals.map((x) => label[x]),
      answer: label[q],
    };
  }
  if (mode === "string") {
    const s = Math.floor(Math.random() * 6);
    return {
      play: () => pluck(STANDARD[s], now(), { gain: 0.7 }),
      options: STRING_LABELS.map((l, i) => `${6 - i}: ${l}`),
      answer: `${6 - s}: ${STRING_LABELS[s]}`,
      hear: (o) => pluck(STANDARD[6 - Number(o[0])], now(), { gain: 0.7 }),
    };
  }
  const names = shuffle(hard ? OPEN_CHORDS : OPEN_CHORDS.slice(0, 5)).slice(0, 4);
  const ans = rand(names);
  return {
    play: () => playChord(CHORDS.find((c) => c.name === ans)!),
    options: names,
    answer: ans,
    hear: (o) => playChord(CHORDS.find((c) => c.name === o)!),
  };
}

const MODES: { id: Mode; label: string; help: string }[] = [
  { id: "pitch", label: "Higher or lower", help: "Two notes. Is the second one higher or lower?" },
  {
    id: "interval",
    label: "Intervals",
    help: 'How far apart are the two notes? Tip: a perfect 5th sounds like the first two notes of "Twinkle Twinkle".',
  },
  { id: "quality", label: "Major or minor", help: "Major sounds bright and settled, minor darker or sadder." },
  { id: "string", label: "Which string?", help: "One open string. Which is it? Handy for tuning by ear." },
  { id: "chord", label: "Name the chord", help: "Which open chord was strummed? Tap a wrong answer to hear the difference." },
];

export function Ear({ progress, update }: GuitarProps) {
  const [mode, setMode] = useState<Mode>("pitch");
  const [hard, setHard] = useState(false);
  const [round, setRound] = useState<Round>(() => makeRound("pitch", false));
  const [picked, setPicked] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [session, setSession] = useState({ correct: 0, total: 0 });
  const key = `${mode}${hard ? "-hard" : ""}`;
  const info = MODES.find((m) => m.id === mode)!;

  function reset(m: Mode, h: boolean) {
    setMode(m);
    setHard(h);
    setRound(makeRound(m, h));
    setPicked(null);
    setStarted(false);
    setSession({ correct: 0, total: 0 });
  }

  function choose(o: string) {
    if (picked) {
      round.hear?.(o);
      return;
    }
    setPicked(o);
    const ok = o === round.answer;
    setSession((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
    update((p) => ({ ...p, ear: { ...p.ear, [key]: addTally(p.ear[key], ok) } }));
  }

  function next() {
    const r = makeRound(mode, hard);
    setRound(r);
    setPicked(null);
    r.play();
  }

  return (
    <div className="module module-narrow">
      <Chips label="Ear training" value={mode} onChange={(m) => reset(m, hard)} options={MODES} />
      <section className="stage">
        <div className="stage-meta">
          <span>
            This session {session.correct}/{session.total}
          </span>
          <span>All time {pct(progress.ear[key])}</span>
        </div>
        <p className="note">{info.help}</p>
        <div className="listen-hero">
          <button
            className="btn btn-big btn-seal"
            onClick={() => {
              setStarted(true);
              round.play();
            }}
          >
            {started ? "Play again" : "Play"}
          </button>
        </div>
        <div className={`options${round.options.length > 4 ? " options-many" : ""}`}>
          {round.options.map((o) => (
            <button
              key={o}
              className={`option ${picked ? (o === round.answer ? "right" : o === picked ? "wrong" : "") : ""}`}
              disabled={!started || (!!picked && !round.hear)}
              onClick={() => choose(o)}
            >
              {o}
            </button>
          ))}
        </div>
        {picked && (
          <div className="nav-row">
            <span className="note">
              {picked === round.answer ? "Right." : `It was ${round.answer}.`} {round.hear ? "Tap any answer to hear it." : ""}
            </span>
            <button className="btn btn-seal" onClick={next}>
              Next
            </button>
          </div>
        )}
        <div className="controls">
          <label className="toggle">
            <input type="checkbox" checked={hard} onChange={(e) => reset(mode, e.target.checked)} /> Harder
          </label>
        </div>
      </section>
    </div>
  );
}
