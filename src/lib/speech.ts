// Thin wrappers around the browser's Web Speech API (speech synthesis + recognition).

const synth: SpeechSynthesis | undefined =
  typeof window !== "undefined" ? window.speechSynthesis : undefined;

export const ttsSupported = !!synth;

let cachedVoices: SpeechSynthesisVoice[] = [];

export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!synth) return Promise.resolve([]);
  const now = synth.getVoices();
  if (now.length) {
    cachedVoices = now;
    return Promise.resolve(now);
  }
  return new Promise((resolve) => {
    const done = () => {
      cachedVoices = synth.getVoices();
      resolve(cachedVoices);
    };
    synth.addEventListener("voiceschanged", done, { once: true });
    // Some browsers never fire voiceschanged; fall back after a short wait.
    setTimeout(done, 1500);
  });
}

export function voicesFor(bcp47: string): SpeechSynthesisVoice[] {
  const prefix = bcp47.slice(0, 2).toLowerCase();
  return cachedVoices
    .filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(prefix))
    .sort((a, b) => Number(b.localService) - Number(a.localService));
}

export interface SpeakOptions {
  lang: string;
  rate?: number;
  pitch?: number;
  voiceURI?: string | null;
}

export function speak(text: string, opts: SpeakOptions): Promise<void> {
  return new Promise((resolve) => {
    if (!synth) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = opts.lang;
    u.rate = opts.rate ?? 1;
    u.pitch = opts.pitch ?? 1;
    const voices = voicesFor(opts.lang);
    const chosen = voices.find((v) => v.voiceURI === opts.voiceURI) ?? voices[0];
    if (chosen) u.voice = chosen;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
  });
}

export function stopSpeaking() {
  synth?.cancel();
}

// ---- Recognition -----------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RecognitionCtor: any =
  typeof window !== "undefined"
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : undefined;

export const recognitionSupported = !!RecognitionCtor;

export interface Listening {
  stop: () => void;
  result: Promise<string[]>;
}

/** Listen once; resolves with the recogniser's alternatives (best first). */
export function listenOnce(lang: string): Listening {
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

// ---- Self-recording (for playback, works where recognition doesn't) --------

export interface Recording {
  stop: () => Promise<string | null>;
}

export async function startRecording(): Promise<Recording | null> {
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
