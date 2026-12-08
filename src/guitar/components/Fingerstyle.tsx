import { useMemo, useState } from "react";
import { click, pluck } from "../audio";
import { chord } from "../data/chords";
import { PICK_PATTERNS, PROGRESSIONS } from "../data/patterns";
import { usePracticeClock, useSequencer } from "../hooks";
import { addSeconds, type GuitarProps } from "../progress";
import { byStep, pickingToTab, tabLength } from "../tab";
import { ChordDiagram, Chips, PlayButton, TabView, Tempo } from "./shared";

/** Which right-hand finger usually takes each string (thumb on the basses). */
const FINGER = ["p", "p", "p", "i", "m", "a"];

export function Fingerstyle({ update }: GuitarProps) {
  const [patId, setPatId] = useState(PICK_PATTERNS[0].id);
  const [progId, setProgId] = useState(PROGRESSIONS[3].id);
  const [bpm, setBpm] = useState(66);
  const [hear, setHear] = useState(true);
  const [clickOn, setClickOn] = useState(false);
  const pat = PICK_PATTERNS.find((p) => p.id === patId)!;
  const prog = PROGRESSIONS.find((p) => p.id === progId)!;
  const usable = prog.chords.every((c) =>
    chord(c)
      .frets.slice(3)
      .every((f) => f >= 0),
  );
  const notes = useMemo(() => pickingToTab(pat, prog.chords), [pat, prog]);
  const steps = tabLength(notes) || pat.steps.length * prog.chords.length;
  const map = useMemo(() => byStep(notes), [notes]);
  const countIn = pat.beatsPerBar * pat.stepsPerBeat;

  const seq = useSequencer({
    bpm,
    stepsPerBeat: pat.stepsPerBeat,
    onStep: (step, time) => {
      const onBeat = step % pat.stepsPerBeat === 0;
      if (step < countIn) {
        if (onBeat) click(time, step === 0);
        return;
      }
      const s = (step - countIn) % steps;
      if (clickOn && onBeat) click(time, s % pat.steps.length === 0, 0.3);
      if (hear)
        for (const n of map.get(s) ?? []) pluck(n.midi, time, { gain: n.string < 3 ? 0.5 : 0.42, dur: (60 / bpm / pat.stepsPerBeat) * 6 });
    },
  });
  usePracticeClock(seq.playing, (s) => update((p) => addSeconds(p, "fingerstyle", s)));

  const cur = seq.step >= countIn ? (seq.step - countIn) % steps : -1;

  return (
    <div className="module">
      <Chips
        label="Pattern"
        value={patId}
        onChange={(id) => {
          seq.stop();
          setPatId(id);
        }}
        options={PICK_PATTERNS.map((p) => ({ id: p.id, label: p.name }))}
      />
      <section className="stage stage-left">
        <div className="stage-meta">
          <span>{seq.playing && cur < 0 ? "Count in…" : pat.beatsPerBar === 2 ? "6/8" : `${pat.beatsPerBar}/4`}</span>
          <span>One bar per chord</span>
        </div>
        <TabView notes={notes} steps={steps} stepsPerBar={pat.steps.length} current={cur} labels={prog.chords} />
        <p className="pattern-fingers">
          Right hand:{" "}
          {pat.steps
            .map((t) =>
              t.length === 0
                ? "rest"
                : t.map((x) => (x === "B" || x === "A" ? "p" : FINGER[{ "4": 2, "3": 3, "2": 4, "1": 5 }[x]])).join("+"),
            )
            .join("  ")}
        </p>
        <p className="note">{pat.tip} p = thumb, i = index, m = middle, a = ring.</p>
        {!usable && <p className="error">Some of these chords mute a top string, so a few notes are skipped.</p>}
        <Tempo bpm={bpm} setBpm={setBpm} min={40} max={160} />
        <div className="controls controls-left">
          <PlayButton playing={seq.playing} onClick={seq.playing ? seq.stop : seq.start}>
            Play
          </PlayButton>
          <label className="toggle">
            <input type="checkbox" checked={hear} onChange={(e) => setHear(e.target.checked)} /> Hear it
          </label>
          <label className="toggle">
            <input type="checkbox" checked={clickOn} onChange={(e) => setClickOn(e.target.checked)} /> Click
          </label>
        </div>
      </section>
      <aside className="stage">
        <h3 className="sub-h">Chords</h3>
        <select
          className="wide-select"
          value={progId}
          onChange={(e) => {
            seq.stop();
            setProgId(e.target.value);
          }}
          aria-label="Chords"
        >
          {PROGRESSIONS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <div className="chord-strip">
          {prog.chords.map((c, i) => (
            <div key={i} className={`strip-chord${cur >= 0 && Math.floor(cur / pat.steps.length) === i ? " now" : ""}`}>
              <ChordDiagram chord={chord(c)} size={0.75} />
            </div>
          ))}
        </div>
        <p className="note">
          Hold the whole chord shape down, even though you pick one string at a time, so the notes ring into each other.
        </p>
      </aside>
    </div>
  );
}
