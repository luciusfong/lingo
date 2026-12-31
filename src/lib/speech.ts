// Speech synthesis + recognition.
// In a browser: the Web Speech API. In the Android app (Capacitor): native
// plugins, because Android's WebView has neither speechSynthesis nor
// SpeechRecognition.

import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { SpeechRecognition } from "@capacitor-community/speech-recognition";

export const isNative = Capacitor.isNativePlatform();

export interface Voice {
  name: string;
  lang: string;
  voiceURI: string;
  localService: boolean;
}

const synth: SpeechSynthesis | undefined =
  typeof window !== "undefined" ? window.speechSynthesis : undefined;

export const ttsSupported = isNative || !!synth;

/** Full voice list in the engine's own order (native voice index = position here). */
let allVoices: Voice[] = [];

export async function loadVoices(): Promise<Voice[]> {
  if (isNative) {
    try {
      const { voices } = await TextToSpeech.getSupportedVoices();
      allVoices = voices.map((v) => ({ name: v.name, lang: v.lang, voiceURI: v.voiceURI, localService: v.localService }));
    } catch {
      allVoices = [];
    }
    return allVoices;
  }
  if (!synth) return [];
  const read = () =>
    (allVoices = synth.getVoices().map((v) => ({ name: v.name, lang: v.lang, voiceURI: v.voiceURI, localService: v.localService })));
  if (synth.getVoices().length) return read();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve(read());
    };
    synth.addEventListener("voiceschanged", finish, { once: true });
    // Some browsers never fire voiceschanged; fall back after a short wait.
    setTimeout(finish, 1500);
  });
}

function matchesLang(v: Voice, bcp47: string) {
  const [have] = v.lang.toLowerCase().split(/[-_]/);
  const [want] = bcp47.toLowerCase().split("-");
  if (want === "fil") return ["fil", "tl", "tgl"].includes(have); // Tagalog, not Finnish ("fi")
  // Some Android engines report three-letter codes, such as "kor" for "ko".
  return have === want || (have.length === 3 && have.startsWith(want));
}

/** Voices for a language, the same region and on-device ones first; if it has none, the fallback language's. */
export function voicesFor(bcp47: string, fallback?: string): Voice[] {
  const region = (v: Voice) => Number(v.lang.toLowerCase().replace("_", "-") === bcp47.toLowerCase());
  const own = allVoices
    .filter((v) => matchesLang(v, bcp47))
    .sort((a, b) => region(b) - region(a) || Number(b.localService) - Number(a.localService));
  return own.length || !fallback ? own : voicesFor(fallback);
}

/** Whether the device can speak this language at all. */
export async function canSpeak(bcp47: string, fallback?: string): Promise<boolean> {
  if (fallback && (await canSpeak(fallback))) return true;
  if (isNative) {
    try {
      const { supported } = await TextToSpeech.isLanguageSupported({ lang: bcp47 });
      return supported || voicesFor(bcp47).length > 0;
    } catch {
      return voicesFor(bcp47).length > 0;
    }
  }
  return voicesFor(bcp47).length > 0;
}

/** Android only: open the system screen for installing TTS voice data. */
export function openVoiceInstall() {
  if (isNative) TextToSpeech.openInstall().catch(() => {});
}

export interface SpeakOptions {
  lang: string;
  rate?: number;
  pitch?: number;
  voiceURI?: string | null;
  /** Language to read in when there is no voice for `lang`. */
  fallback?: string;
}

export async function speak(text: string, opts: SpeakOptions): Promise<void> {
  if (isNative) {
    const idx = opts.voiceURI ? allVoices.findIndex((v) => v.voiceURI === opts.voiceURI) : -1;
    try {
      const lang = opts.fallback && !(await canSpeak(opts.lang)) ? opts.fallback : opts.lang;
      await TextToSpeech.speak({
        text,
        lang,
        rate: opts.rate ?? 1,
        pitch: opts.pitch ?? 1,
        volume: 1,
        ...(idx >= 0 ? { voice: idx } : {}),
      });
    } catch {
      /* engine missing or interrupted */
    }
    return;
  }
  return new Promise((resolve) => {
    if (!synth) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = opts.lang;
    u.rate = opts.rate ?? 1;
    u.pitch = opts.pitch ?? 1;
    const native = synth.getVoices();
    const candidates = voicesFor(opts.lang, opts.fallback);
    const chosen = candidates.find((v) => v.voiceURI === opts.voiceURI) ?? candidates[0];
    const voice = chosen && native.find((v) => v.voiceURI === chosen.voiceURI);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    }
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
  });
}

export function stopSpeaking() {
  if (isNative) TextToSpeech.stop().catch(() => {});
  else synth?.cancel();
}

// ---- Recognition -----------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RecognitionCtor: any =
  typeof window !== "undefined"
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : undefined;

export const recognitionSupported = isNative || !!RecognitionCtor;

/** The app records your voice for playback only in the browser; on Android the recogniser owns the mic. */
export const selfRecordingSupported = !isNative;

export interface Listening {
  stop: () => void;
  result: Promise<string[]>;
}

function listenNative(lang: string): Listening {
  const result = (async () => {
    const { available } = await SpeechRecognition.available();
    if (!available) throw new Error("unavailable");
    let perm = await SpeechRecognition.checkPermissions();
    if (perm.speechRecognition !== "granted") perm = await SpeechRecognition.requestPermissions();
    if (perm.speechRecognition !== "granted") throw new Error("not-allowed");
    try {
      const { matches } = await SpeechRecognition.start({ language: lang, maxResults: 5, popup: false, partialResults: false });
      return matches ?? [];
    } catch (e) {
      // "No match" / silence comes back as an error from the native recogniser.
      const msg = String((e as Error)?.message ?? e).toLowerCase();
      if (msg.includes("match") || msg.includes("speech") || msg.includes("timeout")) return [];
      throw e;
    }
  })();
  return { stop: () => SpeechRecognition.stop().catch(() => {}), result };
}

/** Listen once; resolves with the recogniser's alternatives (best first). */
export function listenOnce(lang: string): Listening {
  if (isNative) return listenNative(lang);
  const rec = new RecognitionCtor();
  rec.lang = lang;
  rec.interimResults = false;
  rec.maxAlternatives = 5;
  rec.continuous = false;
  const result = new Promise<string[]>((resolve, reject) => {
    let got: string[] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      const r = e.results[0];
      got = Array.from({ length: r.length }, (_, i) => r[i].transcript as string);
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onerror = (e: any) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      reject(new Error(e.error));
    };
    rec.onend = () => resolve(got);
  });
  rec.start();
  return { stop: () => rec.stop(), result };
}

// ---- Self-recording (browser only, for playback next to the model) ---------

export interface Recording {
  stop: () => Promise<string | null>;
}

export async function startRecording(): Promise<Recording | null> {
  if (!selfRecordingSupported) return null;
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return null;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.start();
    return {
      stop: () =>
        new Promise((resolve) => {
          rec.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            resolve(chunks.length ? URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })) : null);
          };
          if (rec.state !== "inactive") rec.stop();
          else resolve(null);
        }),
    };
  } catch {
    return null;
  }
}
