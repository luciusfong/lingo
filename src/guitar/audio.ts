import { midiToFreq } from "./theory";

/**
 * All guitar-course sound is synthesised here with Web Audio: a Karplus-Strong plucked
 * string for guitar and bass, and short noise and sine bursts for clicks and drums.
 * Nothing is recorded or downloaded, so it works offline and inside the Android app.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export function audio(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC({ latencyHint: "interactive" });
    master = ctx.createGain();
    master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function out(): GainNode {
  audio();
  return master!;
}

export function now(): number {
  return audio().currentTime;
}

const pluckCache = new Map<string, { buffer: AudioBuffer; rate: number }>();

/** One Karplus-Strong string, rendered once per pitch and brightness and reused. */
function pluckBuffer(midi: number, bright: number): { buffer: AudioBuffer; rate: number } {
  const key = `${midi}:${bright}`;
  const hit = pluckCache.get(key);
  if (hit) return hit;
  const ac = audio();
  const sr = ac.sampleRate;
  const freq = midiToFreq(midi);
  const exact = sr / freq;
  // The averaging filter adds half a sample of delay, so the loop is period + 0.5 samples long.
  const period = Math.max(2, Math.round(exact - 0.5));
  const seconds = midi < 52 ? 3 : 2.2;
  const len = Math.floor(sr * seconds);
  const buffer = ac.createBuffer(1, len, sr);
  const y = buffer.getChannelData(0);
  // Pink-ish noise burst: less harsh than white noise, closer to a pick.
  let last = 0;
  for (let i = 0; i < period; i++) {
    const w = Math.random() * 2 - 1;
    last = last + bright * (w - last);
    y[i] = last;
  }
  // Lower strings ring longer.
  const decay = midi < 50 ? 0.998 : midi < 62 ? 0.996 : 0.994;
  for (let i = period; i < len; i++) y[i] = decay * 0.5 * (y[i - period] + y[i - period - 1 >= 0 ? i - period - 1 : i - period]);
  let peak = 0;
  for (let i = 0; i < period * 4 && i < len; i++) peak = Math.max(peak, Math.abs(y[i]));
  if (peak > 0) for (let i = 0; i < len; i++) y[i] /= peak;
  // The loop is a whole number of samples; playbackRate corrects the pitch exactly.
  const entry = { buffer, rate: (period + 0.5) / exact };
  pluckCache.set(key, entry);
  return entry;
}

export interface PluckOpts {
  gain?: number;
  /** 0..1, how bright the attack is. */
  bright?: number;
  /** Seconds before the note is damped. */
  dur?: number;
  dest?: AudioNode;
}

export function pluck(midi: number, time = now(), opts: PluckOpts = {}) {
  const ac = audio();
  const bright = Math.round((opts.bright ?? 0.55) * 10) / 10;
  const { buffer, rate } = pluckBuffer(midi, bright);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  const g = ac.createGain();
  const gain = opts.gain ?? 0.5;
  g.gain.setValueAtTime(gain, time);
  const end = time + (opts.dur ?? buffer.duration);
  g.gain.setValueAtTime(gain, Math.max(time, end - 0.08));
  g.gain.linearRampToValueAtTime(0.0001, end);
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 5200;
  src
    .connect(lp)
    .connect(g)
    .connect(opts.dest ?? out());
  src.start(time);
  src.stop(end + 0.02);
}

/** Strum notes given low to high. Down strokes start on the low string. */
export function strum(midis: number[], time = now(), opts: PluckOpts & { up?: boolean; spread?: number } = {}) {
  const order = opts.up ? [...midis].reverse() : midis;
  const spread = opts.spread ?? 0.014;
  order.forEach((m, i) =>
    pluck(m, time + i * spread, {
      gain: (opts.gain ?? 0.32) * (opts.up ? 0.8 : 1),
      bright: opts.bright ?? 0.6,
      dur: opts.dur,
      dest: opts.dest,
    }),
  );
}

/** A dead "chuck" for muted strums. */
export function chuck(time = now(), gain = 0.35) {
  noiseBurst(time, 0.05, gain, "bandpass", 1800, 1.2);
}

let noise: AudioBuffer | null = null;
function noiseBuffer(): AudioBuffer {
  const ac = audio();
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function noiseBurst(time: number, dur: number, gain: number, type: BiquadFilterType, freq: number, q = 1) {
  const ac = audio();
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer();
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  src.connect(f).connect(g).connect(out());
  src.start(time, Math.random() * 0.5);
  src.stop(time + dur + 0.02);
}

export function click(time = now(), accent = false, gain = 0.6) {
  const ac = audio();
  const o = ac.createOscillator();
  o.type = "square";
  o.frequency.value = accent ? 1760 : 1100;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain * (accent ? 0.5 : 0.32), time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);
  const f = ac.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = accent ? 1760 : 1100;
  o.connect(f).connect(g).connect(out());
  o.start(time);
  o.stop(time + 0.05);
}

export function kick(time = now(), gain = 0.9) {
  const ac = audio();
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(140, time);
  o.frequency.exponentialRampToValueAtTime(45, time + 0.12);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.3);
  o.connect(g).connect(out());
  o.start(time);
  o.stop(time + 0.32);
}

export function snare(time = now(), gain = 0.45) {
  noiseBurst(time, 0.16, gain, "highpass", 1500, 0.7);
  const ac = audio();
  const o = ac.createOscillator();
  o.type = "triangle";
  o.frequency.setValueAtTime(220, time);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain * 0.5, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
  o.connect(g).connect(out());
  o.start(time);
  o.stop(time + 0.1);
}

export function hat(time = now(), gain = 0.16, open = false) {
  noiseBurst(time, open ? 0.18 : 0.04, gain, "highpass", 7000, 0.8);
}

/** Round, low bass note: plucked string an octave down through a low-pass. */
export function bass(midi: number, time = now(), dur = 0.5, gain = 0.6) {
  const ac = audio();
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 600;
  lp.connect(out());
  pluck(midi, time, { gain, bright: 0.3, dur, dest: lp });
}
