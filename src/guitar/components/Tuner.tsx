import { useState } from "react";
import { pluck } from "../audio";
import { usePitch, usePracticeClock } from "../hooks";
import { micSupported } from "../mic";
import { addSeconds, type GuitarProps } from "../progress";
import { TUNINGS, fullName, midiToFreq, noteName } from "../theory";

export function Tuner({ update }: GuitarProps) {
  const [tuningId, setTuningId] = useState(() => localStorage.getItem("lingo.guitar.tuning") ?? "standard");
  const tuning = TUNINGS.find((t) => t.id === tuningId) ?? TUNINGS[0];
  const { reading, listening, error, start, stop } = usePitch();
  usePracticeClock(listening, (s) => update((p) => addSeconds(p, "tuner", s)));

  const pickTuning = (id: string) => {
    setTuningId(id);
    localStorage.setItem("lingo.guitar.tuning", id);
  };

  // Which string are they tuning? The open string closest in pitch, if within 3 semitones;
  // otherwise act as a chromatic tuner and show the nearest note.
  let target: number | null = null;
  let shown = 0;
  let shownMidi: number | null = null;
  if (reading) {
    const exact = reading.midi + reading.cents / 100;
    let best = Infinity;
    tuning.strings.forEach((m, i) => {
      if (Math.abs(exact - m) < best) {
        best = Math.abs(exact - m);
        target = i;
      }
    });
    if (target !== null && best <= 3) {
      shown = (exact - tuning.strings[target]) * 100;
      shownMidi = tuning.strings[target];
    } else {
      target = null;
      shown = reading.cents;
      shownMidi = reading.midi;
    }
  }
  const inTune = reading && Math.abs(shown) <= 5;
  const angle = Math.max(-50, Math.min(50, shown)) * 0.9;

  return (
    <div className="module module-narrow">
      <section className="stage tuner">
        <div className="stage-meta">
          <span>{listening ? "Listening" : "Microphone off"}</span>
          <span>A4 = 440 Hz</span>
        </div>

        <div className={`tuner-dial${inTune ? " in-tune" : ""}`} aria-live="polite">
          <svg viewBox="0 0 240 130" className="tuner-svg" aria-hidden="true">
            <path d="M20 120 A100 100 0 0 1 220 120" className="dial-arc" />
            {[-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map((c) => {
              const a = ((c * 0.9 - 90) * Math.PI) / 180;
              const r1 = c === 0 ? 82 : 90;
              return (
                <line
                  key={c}
                  x1={120 + Math.cos(a) * r1}
                  y1={120 + Math.sin(a) * r1}
                  x2={120 + Math.cos(a) * 100}
                  y2={120 + Math.sin(a) * 100}
                  className={c === 0 ? "dial-zero" : "dial-tick"}
                />
              );
            })}
            <path d="M112.55 25.3 A95 95 0 0 1 127.45 25.3" className="dial-zone" />
            {reading && <line x1={120} y1={120} x2={120} y2={30} className="dial-needle" transform={`rotate(${angle} 120 120)`} />}
            <circle cx={120} cy={120} r={6} className="dial-hub" />
          </svg>
          <div className="tuner-note">{shownMidi !== null ? noteName(shownMidi, tuning.id === "halfdown") : "–"}</div>
          <div className="tuner-detail">
            {reading
              ? inTune
                ? "In tune"
                : `${Math.abs(Math.round(shown))} cents ${shown < 0 ? "flat: tighten" : "sharp: loosen"}`
              : listening
                ? "Pluck one string and let it ring"
                : "Start the tuner, then pluck a string"}
          </div>
          {reading && (
            <div className="tuner-hz">
              {reading.freq.toFixed(1)} Hz · {fullName(reading.midi)}
            </div>
          )}
        </div>

        <div className="controls">
          {micSupported ? (
            <button className={`btn btn-big ${listening ? "" : "btn-seal"}`} onClick={listening ? stop : start}>
              {listening ? "Stop tuner" : "Start tuner"}
            </button>
          ) : (
            <p className="error">This browser can't use the microphone. Use the reference notes below to tune by ear.</p>
          )}
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="stage stage-left">
        <label className="field">
          Tuning
          <select value={tuning.id} onChange={(e) => pickTuning(e.target.value)}>
            {TUNINGS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <p className="note">Tap a string to hear its reference note. The tuner highlights the string it thinks you're playing.</p>
        <div className="string-row">
          {tuning.strings.map((m, i) => (
            <button
              key={i}
              className={`string-btn${target === i && reading ? (inTune ? " good" : " active") : ""}`}
              onClick={() => pluck(m, undefined, { gain: 0.7 })}
              aria-label={`Play ${fullName(m)}, string ${6 - i}`}
            >
              <strong>{noteName(m, true)}</strong>
              <span>{6 - i}</span>
            </button>
          ))}
        </div>
        <p className="note">
          Tip: tune up to the note. If a string is sharp, loosen it below the note and come back up, so it holds its pitch. Reference for
          the low string: {midiToFreq(tuning.strings[0]).toFixed(1)} Hz.
        </p>
      </section>
    </div>
  );
}
