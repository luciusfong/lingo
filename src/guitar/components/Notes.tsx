import { useEffect, useRef, useState } from "react";
import { pluck } from "../audio";
import { usePitch, usePracticeClock } from "../hooks";
import { micSupported } from "../mic";
import { addSeconds, addTally, type GuitarProps } from "../progress";
import { NATURALS, NOTE_NAMES, STANDARD, STRING_LABELS, noteName, pitchClass, positionsOf } from "../theory";
import { Chips, Fretboard, pct, type FretMark } from "./shared";

type Mode = "explore" | "name" | "find" | "play";

const STRING_NAMES = ["6th (low E)", "5th (A)", "4th (D)", "3rd (G)", "2nd (B)", "1st (high e)"];

interface Q {
  string: number;
  fret: number;
}

function randomQ(naturals: boolean, strings: number[], maxFret: number, last?: Q): Q {
  for (;;) {
    const s = strings[Math.floor(Math.random() * strings.length)];
    const f = Math.floor(Math.random() * (maxFret + 1));
    if (naturals && noteName(STANDARD[s] + f).includes("#")) continue;
    if (last && last.string === s && last.fret === f) continue;
    return { string: s, fret: f };
  }
}

export function Notes({ progress, update }: GuitarProps) {
  const [mode, setMode] = useState<Mode>("explore");
  const [naturals, setNaturals] = useState(true);
  const [stringSet, setStringSet] = useState("all");
  const [maxFret, setMaxFret] = useState(5);
  const strings = stringSet === "all" ? [0, 1, 2, 3, 4, 5] : stringSet === "low" ? [0, 1] : [Number(stringSet)];
  const [q, setQ] = useState<Q>(() => randomQ(true, [0, 1, 2, 3, 4, 5], 5));
  const [answer, setAnswer] = useState<{ ok: boolean; picked?: Q | string } | null>(null);
  const [session, setSession] = useState({ correct: 0, total: 0 });
  const [explore, setExplore] = useState<number | null>(9);
  const [tapped, setTapped] = useState<Q | null>(null);
  const pitch = usePitch();
  const lastAttack = useRef(0);
  usePracticeClock(mode !== "explore" || pitch.listening, (s) => update((p) => addSeconds(p, "notes", s)));

  const targetPc = pitchClass(STANDARD[q.string] + q.fret);

  function next() {
    setQ(randomQ(naturals, strings, maxFret, q));
    setAnswer(null);
    lastAttack.current = pitch.reading?.attack ?? lastAttack.current;
  }

  useEffect(() => {
    setQ(randomQ(naturals, strings, maxFret));
    setAnswer(null);
  }, [naturals, stringSet, maxFret, mode]);

  function record(ok: boolean, picked?: Q | string) {
    if (answer) return;
    setAnswer({ ok, picked });
    setSession((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
    update((p) => ({ ...p, notes: addTally(p.notes, ok) }));
  }

  // Play it: wait for a fresh pluck of the right note on the right string.
  useEffect(() => {
    if (mode !== "play" || answer || !pitch.reading) return;
    const r = pitch.reading;
    if (r.attack <= lastAttack.current) return;
    const open = STANDARD[q.string];
    const fret = r.midi - open;
    if (pitchClass(r.midi) === targetPc && fret >= 0 && fret <= 15) {
      lastAttack.current = r.attack;
      record(true, { string: q.string, fret });
    }
  }, [pitch.reading, mode, answer, q]);

  let marks: FretMark[] = [];
  if (mode === "explore") {
    if (explore !== null)
      marks = positionsOf(explore).map((p) => ({
        ...p,
        label: NOTE_NAMES[explore],
        tone: p.fret === 0 || p.fret === 12 ? "root" : "target",
      }));
    else
      marks = [0, 1, 2, 3, 4, 5].flatMap((s) =>
        Array.from({ length: 13 }, (_, f) => f)
          .filter((f) => !noteName(STANDARD[s] + f).includes("#"))
          .map((f) => ({ string: s, fret: f, label: noteName(STANDARD[s] + f), tone: "plain" as const })),
      );
    if (tapped) marks.push({ ...tapped, label: noteName(STANDARD[tapped.string] + tapped.fret), tone: "good" });
  } else if (mode === "name") {
    marks = [{ ...q, label: answer ? NOTE_NAMES[targetPc] : "?", tone: answer ? (answer.ok ? "good" : "bad") : "target" }];
  } else if (mode === "find") {
    if (answer) {
      const right = positionsOf(targetPc, 12).filter((p) => p.string === q.string);
      marks = right.map((p) => ({ ...p, label: NOTE_NAMES[targetPc], tone: "good" as const }));
      const picked = answer.picked as Q | undefined;
      if (picked && !answer.ok) marks.push({ ...picked, label: noteName(STANDARD[picked.string] + picked.fret), tone: "bad" });
    }
  } else if (mode === "play" && answer) {
    const picked = answer.picked as Q | undefined;
    marks = picked
      ? [{ ...picked, label: NOTE_NAMES[targetPc], tone: "good" }]
      : positionsOf(targetPc, 12)
          .filter((p) => p.string === q.string)
          .map((p) => ({ ...p, label: NOTE_NAMES[targetPc], tone: "target" as const }));
  }

  function onTap(s: number, f: number) {
    const midi = STANDARD[s] + f;
    pluck(midi);
    if (mode === "explore") setTapped({ string: s, fret: f });
    if (mode === "find" && !answer) record(s === q.string && pitchClass(midi) === targetPc, { string: s, fret: f });
  }

  const names = naturals ? [...NATURALS] : [...NOTE_NAMES];

  return (
    <div className="module module-wide">
      <Chips
        label="Notes mode"
        value={mode}
        onChange={(m) => {
          setMode(m);
          if (m !== "play") pitch.stop();
        }}
        options={[
          { id: "explore", label: "Explore" },
          { id: "name", label: "Name the note" },
          { id: "find", label: "Find the note" },
          ...(micSupported ? [{ id: "play" as const, label: "Play the note" }] : []),
        ]}
      />
      <section className="stage">
        {mode !== "explore" && (
          <div className="stage-meta">
            <span>
              This session {session.correct}/{session.total}
            </span>
            <span>All time {pct(progress.notes)}</span>
          </div>
        )}

        {mode === "explore" && (
          <>
            <div className="chips chips-center">
              {NOTE_NAMES.map((n, i) => (
                <button
                  key={n}
                  className="chip"
                  aria-selected={explore === i}
                  onClick={() => {
                    setExplore(i);
                    setTapped(null);
                  }}
                >
                  {n}
                </button>
              ))}
              <button
                className="chip"
                aria-selected={explore === null}
                onClick={() => {
                  setExplore(null);
                  setTapped(null);
                }}
              >
                All naturals
              </button>
            </div>
            <p className="note">
              Tap any fret to hear it. Notes repeat every 12 frets, and the same note sits 5 frets up on the next lower string (4 frets
              between G and B).
            </p>
          </>
        )}
        {mode === "name" && <p className="prompt-big">What note is this?</p>}
        {(mode === "find" || mode === "play") && (
          <p className="prompt-big">
            {mode === "find" ? "Tap" : "Play"} <strong>{NOTE_NAMES[targetPc]}</strong> on the {STRING_NAMES[q.string]} string
          </p>
        )}

        <Fretboard marks={marks} onTap={mode === "explore" || mode === "find" ? onTap : undefined} maxFret={12} />

        {mode === "name" && (
          <div className={`options options-notes${naturals ? "" : " options-12"}`}>
            {names.map((n) => {
              const pc = NOTE_NAMES.indexOf(n as (typeof NOTE_NAMES)[number]);
              const cls = answer ? (pc === targetPc ? "right" : answer.picked === n ? "wrong" : "") : "";
              return (
                <button key={n} className={`option ${cls}`} disabled={!!answer} onClick={() => record(pc === targetPc, n)}>
                  {n}
                </button>
              );
            })}
          </div>
        )}

        {mode === "play" && (
          <div className="controls">
            <button className={`btn ${pitch.listening ? "" : "btn-seal"}`} onClick={pitch.listening ? pitch.stop : pitch.start}>
              {pitch.listening ? "Stop listening" : "Listen with the microphone"}
            </button>
            {pitch.listening && (
              <span className="heard">
                Hearing: <span>{pitch.reading ? noteName(pitch.reading.midi) : "…"}</span>
              </span>
            )}
            {!answer && (
              <button className="btn btn-quiet" onClick={() => record(false)}>
                Show me
              </button>
            )}
          </div>
        )}
        {pitch.error && <p className="error">{pitch.error}</p>}

        {answer && mode !== "explore" && (
          <div className="result">
            <p className="score">
              <strong>{answer.ok ? "Yes" : "Not quite"}</strong>
              <span>
                {NOTE_NAMES[targetPc]} is at{" "}
                {positionsOf(targetPc, 12)
                  .filter((p) => p.string === q.string)
                  .map((p) => (p.fret === 0 ? "open" : `fret ${p.fret}`))
                  .join(" and ")}{" "}
                on the {STRING_LABELS[q.string]} string
              </span>
            </p>
            <button className="btn btn-seal" onClick={next}>
              Next
            </button>
          </div>
        )}
      </section>

      {mode !== "explore" && (
        <section className="stage stage-left">
          <div className="settings-inline">
            <label className="field">
              Strings
              <select value={stringSet} onChange={(e) => setStringSet(e.target.value)}>
                <option value="all">All strings</option>
                <option value="low">Low E and A (for root notes)</option>
                {[0, 1, 2, 3, 4, 5].map((s) => (
                  <option key={s} value={s}>
                    {STRING_NAMES[s]} only
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Up to fret
              <select value={maxFret} onChange={(e) => setMaxFret(Number(e.target.value))}>
                {[3, 5, 7, 12].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <label className="toggle">
              <input type="checkbox" checked={!naturals} onChange={(e) => setNaturals(!e.target.checked)} /> Include sharps and flats
            </label>
          </div>
        </section>
      )}
    </div>
  );
}
