import { useRef, useState } from "react";
import { click } from "../audio";
import { usePracticeClock, useSequencer } from "../hooks";
import { addSeconds, type GuitarProps } from "../progress";
import { BeatDots, Chips, PlayButton, Tempo } from "./shared";

type Sub = "1" | "2" | "3" | "4";

export function Metronome({ update }: GuitarProps) {
  const [bpm, setBpm] = useState(() => Number(localStorage.getItem("lingo.guitar.bpm")) || 80);
  const [beats, setBeats] = useState(4);
  const [sub, setSub] = useState<Sub>("1");
  const [accent, setAccent] = useState(true);
  const [trainer, setTrainer] = useState(false);
  const [trainerStep, setTrainerStep] = useState(4);
  const [trainerBars, setTrainerBars] = useState(4);
  const [trainerMax, setTrainerMax] = useState(140);
  const taps = useRef<number[]>([]);
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;

  const changeBpm = (n: number) => {
    setBpm(n);
    localStorage.setItem("lingo.guitar.bpm", String(n));
  };

  const spb = Number(sub);
  const seq = useSequencer({
    bpm,
    stepsPerBeat: spb,
    onStep: (step, time) => {
      const perBar = beats * spb;
      const inBar = step % perBar;
      if (inBar % spb === 0) click(time, accent && inBar === 0);
      else click(time, false, 0.25);
    },
    onVisual: (step) => {
      const perBar = beats * spb;
      // Speed trainer: raise the tempo at the start of every Nth bar.
      if (trainer && step > 0 && step % (perBar * trainerBars) === 0 && bpmRef.current < trainerMax)
        changeBpm(Math.min(trainerMax, bpmRef.current + trainerStep));
    },
  });
  usePracticeClock(seq.playing, (s) => update((p) => addSeconds(p, "metronome", s)));

  const beatNow = seq.step < 0 ? -1 : Math.floor(seq.step / spb) % beats;
  const barNow = seq.step < 0 ? 0 : Math.floor(seq.step / (spb * beats)) + 1;

  function tap() {
    const t = performance.now();
    taps.current = [...taps.current.filter((x) => t - x < 2500), t].slice(-6);
    if (taps.current.length >= 3) {
      const gaps = taps.current.slice(1).map((x, i) => x - taps.current[i]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      changeBpm(Math.max(40, Math.min(220, Math.round(60000 / avg))));
    }
  }

  return (
    <div className="module module-narrow">
      <section className="stage">
        <div className="stage-meta">
          <span>{seq.playing ? `Bar ${barNow}` : "Stopped"}</span>
          <span>
            {beats}/{beats === 6 ? 8 : 4}
          </span>
        </div>
        <div className="metro-count" aria-live="off">
          {beatNow >= 0 ? beatNow + 1 : "·"}
        </div>
        <BeatDots beats={beats} current={beatNow} accentFirst={accent} />
        <Tempo bpm={bpm} setBpm={changeBpm} />
        <div className="controls">
          <PlayButton playing={seq.playing} onClick={seq.playing ? seq.stop : seq.start}>
            Start
          </PlayButton>
          <button className="btn" onClick={tap}>
            Tap tempo
          </button>
        </div>
      </section>

      <section className="stage stage-left">
        <h3 className="sub-h">Beats per bar</h3>
        <Chips
          label="Beats per bar"
          value={String(beats)}
          options={["2", "3", "4", "6"].map((b) => ({ id: b, label: b }))}
          onChange={(b) => setBeats(Number(b))}
        />
        <h3 className="sub-h">Clicks per beat</h3>
        <Chips
          label="Subdivision"
          value={sub}
          options={[
            { id: "1", label: "Quarter" },
            { id: "2", label: "Eighths" },
            { id: "3", label: "Triplets" },
            { id: "4", label: "Sixteenths" },
          ]}
          onChange={setSub}
        />
        <label className="toggle">
          <input type="checkbox" checked={accent} onChange={(e) => setAccent(e.target.checked)} /> Accent the first beat
        </label>
        <h3 className="sub-h">Speed trainer</h3>
        <label className="toggle">
          <input type="checkbox" checked={trainer} onChange={(e) => setTrainer(e.target.checked)} /> Speed up as I play
        </label>
        {trainer && (
          <div className="trainer-row">
            <label>
              +
              <input type="number" min={1} max={20} value={trainerStep} onChange={(e) => setTrainerStep(Number(e.target.value) || 1)} /> bpm
            </label>
            <label>
              every
              <input
                type="number"
                min={1}
                max={32}
                value={trainerBars}
                onChange={(e) => setTrainerBars(Number(e.target.value) || 1)}
              />{" "}
              bars
            </label>
            <label>
              up to
              <input
                type="number"
                min={40}
                max={220}
                value={trainerMax}
                onChange={(e) => setTrainerMax(Number(e.target.value) || 120)}
              />{" "}
              bpm
            </label>
          </div>
        )}
      </section>
    </div>
  );
}
