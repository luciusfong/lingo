import type { Language } from "../data/types";
import type { LangProgress } from "../lib/progress";
import { speak } from "../lib/speech";
import { cells } from "../lib/text";

export interface VoiceSettings {
  rate: number;
  voiceURI: string | null;
}

export interface ModuleProps {
  lang: Language;
  voice: VoiceSettings;
  progress: LangProgress;
  update: (fn: (p: LangProgress) => LangProgress) => void;
}

export function say(lang: Language, voice: VoiceSettings, text: string, opts: { slow?: boolean; pitch?: number } = {}): Promise<void> {
  // A voice for another language would only read it wrongly.
  if (lang.noSpeech) return Promise.resolve();
  return speak(text, {
    lang: lang.bcp47,
    fallback: lang.fallbackVoice,
    rate: voice.rate * (opts.slow ? 0.6 : 1),
    pitch: opts.pitch,
    voiceURI: voice.voiceURI,
  });
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickDistractors<T>(pool: T[], correct: T, n: number, exclude: (x: T) => boolean = () => false): T[] {
  return shuffle(pool.filter((x) => x !== correct && !exclude(x))).slice(0, n);
}

/**
 * The target text set into manuscript-paper cells, one character per square (see `cells`).
 * Optional marks colour each character as heard or missed.
 */
export function CharGrid({
  text,
  marks,
  size,
  lang,
}: {
  text: string;
  marks?: { ch: string; ok: boolean }[];
  size?: "lg" | "md" | "sm";
  lang: Language;
}) {
  const chars = marks ?? cells(text, lang.code).map((ch) => ({ ch, ok: true }));
  const len = chars.length;
  const s = size ?? (len <= 8 ? "lg" : len <= 16 ? "md" : "sm");
  return (
    <div className={`grid grid-${s}`} lang={lang.bcp47} aria-label={text} role="img">
      {chars.map((c, i) => {
        const punct = /^[.,!?;:«»¿¡؟،؛।'’]$/.test(c.ch);
        return (
          <span
            key={i}
            aria-hidden="true"
            className={`cell${c.ch === " " ? " cell-space" : ""}${punct ? " cell-punct" : ""}${
              marks ? (c.ok ? " cell-ok" : " cell-miss") : ""
            }`}
          >
            {c.ch === " " ? "" : c.ch}
          </span>
        );
      })}
    </div>
  );
}

export function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}
