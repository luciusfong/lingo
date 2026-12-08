import { useEffect, useMemo, useRef, useState } from "react";
import { click, pluck } from "../audio";
import { MELODIES, STEPS_PER_BEAT } from "../data/melodies";
import { usePitch, usePracticeClock, useSequencer } from "../hooks";
import { micSupported } from "../mic";
import { addSeconds, type GuitarProps } from "../progress";
import { byStep, melodyToTab, tabLength } from "../tab";
import { fullName, pitchClass } from "../theory";
import { Chips, PlayButton, TabView, Tempo } from "./shared";

type Mode = "listen" | "follow";

export function TabReading({ progress, update }: GuitarProps) {
  const [id, setId] = useState(MELODIES[0].id);
  const [mode, setMode] = useState<Mode>("listen");
  const [showHelp, setShowHelp] = useState(() => !localStorage.getItem("lingo.guitar.tabhelp"));
  const melody = MELODIES.find((m) => m.id === id)!;
  const [bpm, setBpm] = useState(melody.bpm);
  const [loop, setLoop] = useState(false);
  const notes = useMemo(() => melodyToTab(melody), [melody]);
  const map = useMemo(() => byStep(notes), [notes]);
  // A pickup shifts everything so bars line up with the barlines.
  const offset = melody.pickup ? (melody.beatsPerBar - melody.pickup) * STEPS_PER_BEAT : 0;
  const shifted = useMemo(() => notes.map((n) => ({ ...n, step: n.step + offset })), [notes, offset]);
  const steps = tabLength(shifted);
  const perBar = melody.beatsPerBar * STEPS_PER_BEAT;
  const countIn = perBar;

  const seq = useSequencer({
    bpm,
    stepsPerBeat: STEPS_PER_BEAT,
    onStep: (step, time) => {
      const onBeat = step % STEPS_PER_BEAT === 0;
      if (step < countIn) {
        if (onBeat) click(time, step === 0);
        return;
      }
      const raw = step - countIn;
      const s = loop ? raw % steps : raw;
      if (!loop && raw >= steps + perBar / 2) return;
      if (onBeat) click(time, (s + offset) % perBar === 0, 0.25);
      for (const n of map.get(s - offset) ?? [])
        pluck(n.midi, time, { gain: 0.6, dur: Math.max(0.25, (n.len * 60) / bpm / STEPS_PER_BEAT + 0.1) });
    },
    onVisual: (step) => {
      if (!loop && step - countIn >= steps + 1) seq.stop();
    },
  });

  // Follow mode: the microphone waits for each note.
  const pitch = usePitch();
  const [waitIdx, setWaitIdx] = useState(0);
  const lastAttack = useRef(0);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (mode !== "follow" || !pitch.reading || finished) return;
    const r = pitch.reading;
    const target = notes[waitIdx];
    if (!target || r.attack <= lastAttack.current) return;
    // Exact note, or the same note an octave off (cheap mics sometimes hear the octave).
    if (r.midi === target.midi || (pitchClass(r.midi) === pitchClass(target.midi) && Math.abs(r.midi - target.midi) === 12)) {
      lastAttack.current = r.attack;
      if (waitIdx + 1 >= notes.length) {
        setFinished(true);
        update((p) => ({ ...p, tabs: { ...p.tabs, [id]: (p.tabs[id] ?? 0) + 1 } }));
      } else setWaitIdx(waitIdx + 1);
    }
  }, [pitch.reading, mode, waitIdx, notes, finished, id, update]);

  usePracticeClock(seq.playing || pitch.listening, (s) => update((p) => addSeconds(p, "tab", s)));

  function choose(nid: string) {
    seq.stop();
    setId(nid);
    setBpm(MELODIES.find((m) => m.id === nid)!.bpm);
    restartFollow();
  }
  function restartFollow() {
    setWaitIdx(0);
    setFinished(false);
    lastAttack.current = pitch.reading?.attack ?? 0;
  }
  function switchMode(m: Mode) {
    setMode(m);
    seq.stop();
    if (m === "listen") pitch.stop();
    restartFollow();
  }

  const cur = seq.step >= countIn ? (loop ? (seq.step - countIn) % steps : seq.step - countIn) : -1;
  const waitNote = notes[waitIdx];

  return (
    <div className="module module-wide">
      <section className="stage stage-left">
        <button
          className="help-toggle"
          aria-expanded={showHelp}
          onClick={() => {
            setShowHelp(!showHelp);
            localStorage.setItem("lingo.guitar.tabhelp", "1");
          }}
        >
          How to read tab {showHelp ? "▴" : "▾"}
        </button>
        {showHelp && (
          <div className="tab-help">
            <ul>
              <li>
                Six lines are the six strings. The <strong>top line is the thinnest, high e string</strong>, the bottom line is the thick
                low E: it's the guitar seen from above as you look down at it.
              </li>
              <li>
                A number is the fret to press on that string. <strong>0</strong> means play the string open.
              </li>
              <li>Read left to right. Numbers stacked in one column are played together.</li>
              <li>Spacing hints at rhythm, but tab doesn't show note lengths exactly, so listen first, then play.</li>
              <li>
                Other marks you'll meet: <code>h</code> hammer-on, <code>p</code> pull-off, <code>/</code> slide up, <code>\</code> slide
                down, <code>b</code> bend, <code>x</code> muted string.
              </li>
            </ul>
          </div>
        )}
      </section>

      <Chips
        label="Melody"
        value={id}
        onChange={choose}
        options={MELODIES.map((m) => ({
          id: m.id,
          label: (
            <>
              {m.title}
              {progress.tabs[m.id] ? " ✓" : ""}
            </>
          ),
        }))}
      />

      <section className="stage stage-left">
        <div className="stage-meta">
          <span>
            {melody.origin} · {melody.beatsPerBar}/4
          </span>
          <span>{progress.tabs[id] ? `Played through ${progress.tabs[id]}×` : "Not played through yet"}</span>
        </div>
        <Chips
          label="Tab mode"
          value={mode}
          onChange={switchMode}
          options={[
            { id: "listen", label: "Listen and read" },
            ...(micSupported ? [{ id: "follow" as const, label: "I play, it follows" }] : []),
          ]}
        />
        <TabView
          notes={shifted}
          steps={steps}
          stepsPerBar={perBar}
          current={mode === "listen" ? cur : -1}
          waiting={mode === "follow" && pitch.listening && !finished ? waitIdx : undefined}
        />

        {mode === "listen" ? (
          <>
            <Tempo bpm={bpm} setBpm={setBpm} min={40} max={160} />
            <div className="controls controls-left">
              <PlayButton playing={seq.playing} onClick={seq.playing ? seq.stop : seq.start}>
                Play
              </PlayButton>
              <label className="toggle">
                <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Loop
              </label>
            </div>
          </>
        ) : (
          <>
            <p className="note">
              Play the highlighted note. When the microphone hears it, the next one lights up, so go as slowly as you need.
            </p>
            <div className="controls controls-left">
              <button className={`btn ${pitch.listening ? "" : "btn-seal"}`} onClick={pitch.listening ? pitch.stop : pitch.start}>
                {pitch.listening ? "Stop listening" : "Start listening"}
              </button>
              <button className="btn btn-quiet" onClick={restartFollow}>
                From the top
              </button>
              {pitch.listening && waitNote && !finished && (
                <span className="heard">
                  Waiting for <span>{fullName(waitNote.midi)}</span> · hearing{" "}
                  <span>{pitch.reading ? fullName(pitch.reading.midi) : "…"}</span>
                </span>
              )}
            </div>
            {pitch.error && <p className="error">{pitch.error}</p>}
            {finished && (
              <div className="result">
                <p className="score">
                  <strong>Done</strong>
                  <span>you played all {notes.length} notes</span>
                </p>
                <button className="btn btn-seal" onClick={restartFollow}>
                  Again
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
