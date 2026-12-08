import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "./audio";
import { detectPitch, median, rms } from "./pitch";
import { micErrorMessage, openMic, type Mic } from "./mic";
import { nearestNote } from "./theory";

/**
 * Sample-accurate step sequencer: a timer looks ahead and books sounds on the audio
 * clock, then the UI is told about each step when it actually sounds.
 */
export function useSequencer(opts: {
  bpm: number;
  stepsPerBeat: number;
  onStep: (step: number, time: number) => void;
  /** Called with the step when it is heard, for UI. */
  onVisual?: (step: number) => void;
}) {
  const ref = useRef(opts);
  ref.current = opts;
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const timer = useRef<number | null>(null);
  const timeouts = useRef<number[]>([]);

  const stop = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    timeouts.current.forEach((t) => window.clearTimeout(t));
    timeouts.current = [];
    setPlaying(false);
    setStep(-1);
  }, []);

  const start = useCallback(() => {
    stop();
    const ac = audio();
    let next = ac.currentTime + 0.12;
    let n = 0;
    const tick = () => {
      while (next < ac.currentTime + 0.15) {
        const s = n;
        const t = next;
        ref.current.onStep(s, t);
        const delay = Math.max(0, (t - ac.currentTime) * 1000);
        const id = window.setTimeout(() => {
          timeouts.current = timeouts.current.filter((x) => x !== id);
          setStep(s);
          ref.current.onVisual?.(s);
        }, delay);
        timeouts.current.push(id);
        next += 60 / ref.current.bpm / ref.current.stepsPerBeat;
        n++;
      }
    };
    tick();
    timer.current = window.setInterval(tick, 25);
    setPlaying(true);
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { playing, step, start, stop };
}

export interface Reading {
  freq: number;
  midi: number;
  cents: number;
  /** Counts plucks: goes up each time the level jumps, so a repeated note can be told apart. */
  attack: number;
}

/** Live pitch from the microphone, about 20 readings a second. */
export function usePitch(a4 = 440) {
  const [reading, setReading] = useState<Reading | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mic = useRef<Mic | null>(null);
  const timer = useRef<number | null>(null);
  const recent = useRef<number[]>([]);

  const stop = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    mic.current?.stop();
    mic.current = null;
    recent.current = [];
    setListening(false);
    setReading(null);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      const m = await openMic();
      mic.current = m;
      setListening(true);
      let silent = 0;
      let level = 0;
      let attack = 0;
      timer.current = window.setInterval(() => {
        const buf = m.read();
        const lv = rms(buf);
        if (lv > 0.015 && lv > level * 1.6) attack++;
        level = lv;
        const r = detectPitch(buf, m.sampleRate);
        if (!r || r.clarity < 0.8) {
          // Hold the last reading briefly so the needle doesn't flicker between plucks.
          if (++silent > 8) {
            recent.current = [];
            setReading(null);
          }
          return;
        }
        silent = 0;
        // A jump of more than a semitone means a new note: start the median afresh.
        const last = recent.current[recent.current.length - 1];
        if (last && Math.abs(12 * Math.log2(r.freq / last)) > 1) recent.current = [];
        recent.current = [...recent.current.slice(-4), r.freq];
        const freq = median(recent.current);
        const { midi, cents } = nearestNote(freq, a4);
        setReading({ freq, midi, cents, attack });
      }, 50);
    } catch (e) {
      setError(micErrorMessage(e));
      stop();
    }
  }, [a4, stop]);

  useEffect(() => stop, [stop]);

  return { reading, listening, error, start, stop };
}

/** Adds up practice seconds while `active` is true and reports them every 15 s and on stop. */
export function usePracticeClock(active: boolean, report: (seconds: number) => void) {
  const reportRef = useRef(report);
  reportRef.current = report;
  useEffect(() => {
    if (!active) return;
    let since = Date.now();
    const flush = () => {
      const s = Math.round((Date.now() - since) / 1000);
      since = Date.now();
      if (s > 0) reportRef.current(s);
    };
    const id = window.setInterval(flush, 15000);
    return () => {
      window.clearInterval(id);
      flush();
    };
  }, [active]);
}
