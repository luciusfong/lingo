import { useEffect, useRef, useState } from "react";
import { chuck, click, strum } from "../audio";
import { chord, chordMidis } from "../data/chords";
import { PROGRESSIONS, STRUM_PATTERNS } from "../data/patterns";
import { usePracticeClock, useSequencer } from "../hooks";
import { addSeconds, type GuitarProps } from "../progress";
import { ChordDiagram, Chips, PlayButton, Tempo } from "./shared";

export function countLabel(i: number, stepsPerBeat: number): string {
  const beat = Math.floor(i / stepsPerBeat) + 1;
  const pos = i % stepsPerBeat;
  if (pos === 0) return String(beat);
  if (stepsPerBeat === 2) return "&";
  if (stepsPerBeat === 3) return pos === 1 ? "&" : "a";
  return ["", "e", "&", "a"][pos];
}

export function Strum({ progress, update }: GuitarProps) {
  const [patId, setPatId] = useState(STRUM_PATTERNS[2].id);
  const [progId, setProgId] = useState(PROGRESSIONS[0].id);
  const [bpm, setBpm] = useState(70);
  const [guitarOn, setGuitarOn] = useState(true);
  const [clickOn, setClickOn] = useState(true);
  const pat = STRUM_PATTERNS.find((p) => p.id === patId)!;
  const prog = PROGRESSIONS.find((p) => p.id === progId)!;
  const perBar = pat.strokes.length;
  const countIn = pat.beatsPerBar * pat.stepsPerBeat;
  const steady = useRef<{ bpm: number; since: number } | null>(null);

  const seq = useSequencer({
    bpm,
    stepsPerBeat: pat.stepsPerBeat,
    onStep: (step, time) => {
      const onBeat = step % pat.stepsPerBeat === 0;
      if (step < countIn) {
        if (onBeat) click(time, step === 0);
        return;
      }
      const s = step - countIn;
      const i = s % perBar;
      if (clickOn && onBeat) click(time, i === 0, 0.35);
      if (!guitarOn) return;
      const ch = chord(prog.chords[Math.floor(s / perBar) % prog.chords.length]);
      const k = pat.strokes[i];
      const notes = chordMidis(ch);
      if (k === "D") strum(notes, time, { gain: 0.34 });
      else if (k === "d") strum(notes, time, { gain: 0.2 });
      else if (k === "U" || k === "u") strum(notes.slice(-4), time, { up: true, gain: k === "U" ? 0.3 : 0.18 });
      else if (k === "x") chuck(time);
    },
  });
  usePracticeClock(seq.playing, (s) => update((p) => addSeconds(p, "strum", s)));

  // A full minute at one tempo counts towards the pattern's best.
  useEffect(() => {
    if (!seq.playing) {
      steady.current = null;
      return;
    }
    steady.current = { bpm, since: Date.now() };
    const id = window.setTimeout(() => {
      update((p) => ({ ...p, strumBpm: { ...p.strumBpm, [patId]: Math.max(p.strumBpm[patId] ?? 0, bpm) } }));
    }, 60000);
    return () => window.clearTimeout(id);
  }, [seq.playing, bpm, patId, update]);

  const s = seq.step - countIn;
  const cur = s >= 0 ? s % perBar : -1;
  const chordIdx = s >= 0 ? Math.floor(s / perBar) % prog.chords.length : 0;
  const best = progress.strumBpm[patId];

  return (
    <div className="module">
      <Chips
        label="Pattern"
        value={patId}
        onChange={(id) => {
          seq.stop();
          setPatId(id);
        }}
        options={STRUM_PATTERNS.map((p) => ({ id: p.id, label: p.name }))}
      />
      <section className="stage">
        <div className="stage-meta">
          <span>{seq.playing && s < 0 ? "Count in…" : `${pat.beatsPerBar === 2 ? "6/8" : `${pat.beatsPerBar}/4`}`}</span>
          <span>{best ? `Clean minute at ${best} bpm` : "Play a full minute to set a best"}</span>
        </div>
        <div className="strum-row" style={{ gridTemplateColumns: `repeat(${perBar}, 1fr)` }}>
          {pat.strokes.split("").map((k, i) => (
            <div key={i} className={`strum-cell${i === cur ? " on" : ""}${i % pat.stepsPerBeat === 0 ? " beat" : ""}`}>
              <span className={`strum-arrow k-${k === "-" ? "rest" : k}`}>
                {k === "D" || k === "d" ? "↓" : k === "U" || k === "u" ? "↑" : k === "x" ? "✕" : "·"}
              </span>
              <span className="strum-count">{countLabel(i, pat.stepsPerBeat)}</span>
            </div>
          ))}
        </div>
        <p className="note">{pat.tip}</p>
        <Tempo bpm={bpm} setBpm={setBpm} min={40} max={180} />
        <div className="controls">
          <PlayButton playing={seq.playing} onClick={seq.playing ? seq.stop : seq.start}>
            Start
          </PlayButton>
        </div>
        <div className="controls">
          <label className="toggle">
            <input type="checkbox" checked={guitarOn} onChange={(e) => setGuitarOn(e.target.checked)} /> Hear the strums
          </label>
          <label className="toggle">
            <input type="checkbox" checked={clickOn} onChange={(e) => setClickOn(e.target.checked)} /> Click
          </label>
        </div>
      </section>
      <aside className="stage">
        <h3 className="sub-h">Chords</h3>
        <select className="wide-select" value={progId} onChange={(e) => setProgId(e.target.value)} aria-label="Chords">
          {PROGRESSIONS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <div className="chord-strip">
          {prog.chords.map((c, i) => (
            <div key={i} className={`strip-chord${seq.playing && s >= 0 && i === chordIdx ? " now" : ""}`}>
              <ChordDiagram chord={chord(c)} size={0.75} />
            </div>
          ))}
        </div>
        <p className="note">One bar per chord. Turn off "Hear the strums" once you've got it, and play it yourself with the click.</p>
      </aside>
    </div>
  );
}
