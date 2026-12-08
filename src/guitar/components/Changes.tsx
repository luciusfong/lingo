import { useEffect, useRef, useState } from "react";
import { click, strum } from "../audio";
import { CHORDS, chord, chordMidis } from "../data/chords";
import { PROGRESSIONS } from "../data/patterns";
import { usePracticeClock, useSequencer } from "../hooks";
import { addSeconds, type GuitarProps } from "../progress";
import { BeatDots, ChordDiagram, Chips, PlayButton, Tempo } from "./shared";

type Mode = "minute" | "beat";

const PAIRS: [string, string][] = [
  ["Em", "Am"],
  ["G", "C"],
  ["C", "Am"],
  ["D", "A"],
  ["Am", "E"],
  ["G", "D"],
  ["Em", "C"],
  ["A", "E"],
  ["C", "G7"],
  ["Am", "Dm"],
  ["D", "Em"],
  ["C", "Fmaj7"],
  ["F", "C"],
  ["Bm", "G"],
];

export const pairKey = (a: string, b: string) => `${a}–${b}`;

export function Changes({ progress, update }: GuitarProps) {
  const [mode, setMode] = useState<Mode>("minute");
  return (
    <div className="module module-narrow">
      <Chips
        label="Chord change mode"
        value={mode}
        onChange={setMode}
        options={[
          { id: "minute", label: "One-minute changes" },
          { id: "beat", label: "Change on the beat" },
        ]}
      />
      {mode === "minute" ? <MinuteChanges progress={progress} update={update} /> : <BeatChanges progress={progress} update={update} />}
    </div>
  );
}

function MinuteChanges({ progress, update }: GuitarProps) {
  const [pair, setPair] = useState<[string, string]>(PAIRS[0]);
  const [left, setLeft] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const countRef = useRef(0);
  const key = pairKey(...pair);
  const best = progress.changes[key];
  const running = left !== null;

  useEffect(() => {
    if (left === null) return;
    if (left <= 0) {
      const n = countRef.current;
      setLeft(null);
      setDone(n);
      click(undefined, true);
      update((p) => addSeconds({ ...p, changes: { ...p.changes, [key]: Math.max(p.changes[key] ?? 0, n) } }, "changes", 60));
      return;
    }
    const id = window.setTimeout(() => setLeft((l) => (l === null ? null : l - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [left, key, update]);

  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        hit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function start() {
    countRef.current = 0;
    setCount(0);
    setDone(null);
    setLeft(60);
    click(undefined, true);
  }
  function hit() {
    countRef.current++;
    setCount(countRef.current);
  }

  const showing = count % 2 === 0 ? pair[0] : pair[1];

  return (
    <>
      <section className="stage">
        <div className="stage-meta">
          <span>{running ? `${left}s left` : "60 seconds"}</span>
          <span>{best !== undefined ? `Best ${best} changes` : "No best yet"}</span>
        </div>
        <div className="pair-row">
          {pair.map((c) => (
            <div key={c} className={`pair-chord${running && c === showing ? " now" : ""}`}>
              <ChordDiagram chord={chord(c)} size={1.3} />
            </div>
          ))}
        </div>
        {running ? (
          <button className="btn btn-big btn-seal tap-target" onClick={hit}>
            Changed! <span className="tap-count">{count}</span>
          </button>
        ) : (
          <div className="controls">
            <button className="btn btn-big btn-seal" onClick={start}>
              Start the minute
            </button>
          </div>
        )}
        {done !== null && (
          <div className="result">
            <p className="score">
              <strong>{done}</strong>
              <span>
                changes in a minute
                {best !== undefined && done > best ? ", a new best" : best !== undefined ? `, best is ${Math.max(best, done)}` : ""}
              </span>
            </p>
          </div>
        )}
        <p className="note">
          Strum once, switch to the other chord, strum again. Tap the button (or press space) each time you land the new chord. Aim for 30
          in a minute, then 60.
        </p>
      </section>
      <section className="stage stage-left">
        <h3 className="sub-h">Pick a pair</h3>
        <div className="chips">
          {PAIRS.map((p) => {
            const k = pairKey(...p);
            return (
              <button key={k} className="chip" aria-selected={k === key} disabled={running} onClick={() => setPair(p)}>
                {p[0]} ↔ {p[1]}
                {progress.changes[k] !== undefined && <span className="chip-best"> {progress.changes[k]}</span>}
              </button>
            );
          })}
        </div>
        <div className="trainer-row">
          {[0, 1].map((i) => (
            <label key={i}>
              {i === 0 ? "Or choose" : "and"}
              <select
                value={pair[i]}
                disabled={running}
                onChange={(e) => setPair((p) => (i === 0 ? [e.target.value, p[1]] : [p[0], e.target.value]))}
              >
                {CHORDS.map((c) => (
                  <option key={c.name}>{c.name}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </section>
    </>
  );
}

function BeatChanges({ update }: GuitarProps) {
  const [progId, setProgId] = useState(PROGRESSIONS[0].id);
  const [bpm, setBpm] = useState(70);
  const [beatsPer, setBeatsPer] = useState(4);
  const [strumOn, setStrumOn] = useState(true);
  const prog = PROGRESSIONS.find((p) => p.id === progId)!;
  const countIn = 4;

  const seq = useSequencer({
    bpm,
    stepsPerBeat: 1,
    onStep: (step, time) => {
      if (step < countIn) {
        click(time, step === 0);
        return;
      }
      const b = step - countIn;
      click(time, b % beatsPer === 0, 0.4);
      if (strumOn && b % beatsPer === 0) strum(chordMidis(chord(prog.chords[Math.floor(b / beatsPer) % prog.chords.length])), time);
    },
  });
  usePracticeClock(seq.playing, (s) => update((p) => addSeconds(p, "changes", s)));

  const b = seq.step - countIn;
  const idx = b >= 0 ? Math.floor(b / beatsPer) % prog.chords.length : 0;
  const cur = prog.chords[idx];
  const next = prog.chords[(idx + 1) % prog.chords.length];
  const beatIn = b >= 0 ? b % beatsPer : -1;

  return (
    <>
      <section className="stage">
        <div className="stage-meta">
          <span>
            {seq.playing && b < 0 ? `Count in ${seq.step + 1}…` : seq.playing ? `Chord ${idx + 1} of ${prog.chords.length}` : "Stopped"}
          </span>
          <span>
            Change every {beatsPer} {beatsPer === 1 ? "beat" : "beats"}
          </span>
        </div>
        <div className="pair-row">
          <div className="pair-chord now">
            <ChordDiagram chord={chord(cur)} size={1.5} />
          </div>
          <div className={`pair-chord next${beatIn === beatsPer - 1 ? " soon" : ""}`}>
            <span className="next-label">Next</span>
            <ChordDiagram chord={chord(next)} size={1} />
          </div>
        </div>
        <BeatDots beats={beatsPer} current={beatIn} />
        <Tempo bpm={bpm} setBpm={setBpm} min={40} max={160} />
        <div className="controls">
          <PlayButton playing={seq.playing} onClick={seq.playing ? seq.stop : seq.start}>
            Start
          </PlayButton>
        </div>
        <p className="note">Start lifting your fingers on the last beat so the new chord lands right on beat one.</p>
      </section>
      <section className="stage stage-left">
        <h3 className="sub-h">Chords</h3>
        <Chips label="Progression" value={progId} onChange={setProgId} options={PROGRESSIONS.map((p) => ({ id: p.id, label: p.name }))} />
        <h3 className="sub-h">Beats per chord</h3>
        <Chips
          label="Beats per chord"
          value={String(beatsPer)}
          onChange={(v) => setBeatsPer(Number(v))}
          options={["8", "4", "2", "1"].map((v) => ({ id: v, label: v }))}
        />
        <label className="toggle">
          <input type="checkbox" checked={strumOn} onChange={(e) => setStrumOn(e.target.checked)} /> Play each chord as a guide
        </label>
      </section>
    </>
  );
}
