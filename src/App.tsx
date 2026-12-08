import { useEffect, useState } from "react";
import { languageList, languages, type LangCode } from "./data";
import { useProgress } from "./lib/progress";
import { canSpeak, isNative, loadVoices, openVoiceInstall, recognitionSupported, ttsSupported, voicesFor, type Voice } from "./lib/speech";
import type { VoiceSettings } from "./components/common";
import { Speak } from "./components/Speak";
import { Listen } from "./components/Listen";
import { Understand } from "./components/Understand";
import { Letters } from "./components/Letters";
import { Write } from "./components/Write";
import { ProgressView } from "./components/Progress";
import { Review } from "./components/Review";
import { dueCount } from "./lib/review";
import { useTouchCapable } from "./lib/touch";

type Tab = "review" | "speak" | "listen" | "understand" | "letters" | "write" | "progress";

const tabLabels: Record<Tab, string> = {
  review: "Review",
  speak: "Speak",
  listen: "Listen",
  understand: "Understand",
  letters: "Letters",
  write: "Write",
  progress: "Progress",
};

function readHash(): { lang: LangCode; tab: Tab } {
  const [, l, t] = window.location.hash.split("/");
  const lang = (l === "ru" || l === "ko" ? l : localStorage.getItem("lingo.lang") ?? "ko") as LangCode;
  const tab = (t && t in tabLabels ? t : "speak") as Tab;
  return { lang, tab };
}

function loadVoiceSettings(): Record<LangCode, VoiceSettings> {
  try {
    const raw = localStorage.getItem("lingo.voice");
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return { ko: { rate: 0.9, voiceURI: null }, ru: { rate: 0.9, voiceURI: null } };
}

export default function App() {
  const [{ lang: code, tab }, setRoute] = useState(readHash);
  const [voiceSettings, setVoiceSettings] = useState(loadVoiceSettings);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [hasVoice, setHasVoice] = useState(true);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { progress, update, reset } = useProgress();
  const touch = useTouchCapable();
  const lang = languages[code];
  const voice = voiceSettings[code];

  useEffect(() => {
    const onHash = () => setRoute(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const h = `#/${code}/${tab}`;
    if (window.location.hash !== h) window.history.replaceState(null, "", h);
    localStorage.setItem("lingo.lang", code);
    document.documentElement.lang = "en";
  }, [code, tab]);

  useEffect(() => {
    loadVoices().then(() => setVoicesLoaded(true));
  }, []);
  useEffect(() => {
    setVoices(voicesFor(lang.bcp47));
    if (voicesLoaded) canSpeak(lang.bcp47).then(setHasVoice);
  }, [lang.bcp47, voicesLoaded]);

  useEffect(() => {
    localStorage.setItem("lingo.voice", JSON.stringify(voiceSettings));
  }, [voiceSettings]);

  const go = (next: Partial<{ lang: LangCode; tab: Tab }>) => setRoute({ lang: next.lang ?? code, tab: next.tab ?? tab });
  const setVoice = (v: Partial<VoiceSettings>) => setVoiceSettings((s) => ({ ...s, [code]: { ...s[code], ...v } }));

  const moduleProps = { lang, voice, progress: progress[code], update: (fn: Parameters<typeof update>[1]) => update(code, fn) };

  const due = dueCount(lang, progress[code]);

  const warnings: string[] = [];
  if (!ttsSupported) warnings.push("This browser can't speak text aloud, so listening practice won't work here.");
  else if (voicesLoaded && !hasVoice)
    warnings.push(
      isNative
        ? `No ${lang.name} voice is installed on this phone, so audio may sound wrong. Use "Install voices" under Voice, then pick ${lang.name}.`
        : `No ${lang.name} voice is installed on this device, so audio may sound wrong. ${lang.voiceHelp}`,
    );
  if (!recognitionSupported && (tab === "speak" || tab === "review"))
    warnings.push("Speech scoring needs Chrome or Edge. Here you can still record yourself and compare with the model.");

  return (
    <div className={`app lang-${code}`}>
      <header className="top">
        <div className="brand">
          <span className="seal" aria-hidden="true">
            말
          </span>
          <span className="wordmark">Lingo</span>
        </div>
        <div className="lang-switch" role="radiogroup" aria-label="Language">
          {languageList.map((l) => (
            <button
              key={l.code}
              role="radio"
              aria-checked={l.code === code}
              className="lang-btn"
              lang={l.bcp47}
              onClick={() => go({ lang: l.code })}
            >
              {l.native}
            </button>
          ))}
        </div>
        <button className="btn btn-quiet settings-btn" aria-expanded={showSettings} onClick={() => setShowSettings((s) => !s)}>
          Voice
        </button>
      </header>

      {showSettings && (
        <div className="settings" role="group" aria-label="Voice settings">
          <label>
            Speed <span>{voice.rate.toFixed(2)}×</span>
            <input
              type="range"
              min={0.5}
              max={1.3}
              step={0.05}
              value={voice.rate}
              onChange={(e) => setVoice({ rate: Number(e.target.value) })}
            />
          </label>
          <label>
            {lang.name} voice
            <select value={voice.voiceURI ?? ""} onChange={(e) => setVoice({ voiceURI: e.target.value || null })}>
              <option value="">Automatic</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          {isNative && (
            <button className="btn btn-quiet" onClick={openVoiceInstall}>
              Install voices
            </button>
          )}
        </div>
      )}

      <nav className="tabs" aria-label="Practice">
        {(Object.keys(tabLabels) as Tab[])
          .filter((t) => t !== "write" || touch || tab === "write")
          .map((t) => (
            <a
              key={t}
              href={`#/${code}/${t}`}
              className="tab"
              aria-current={t === tab ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                go({ tab: t });
              }}
            >
              {t === "letters" ? lang.script : tabLabels[t]}
              {t === "review" && due > 0 && (
                <span className="tab-badge" aria-label={`${due} due`}>
                  {due}
                </span>
              )}
            </a>
          ))}
      </nav>

      <main>
        {warnings.map((w) => (
          <p key={w} className="warning">
            {w}
          </p>
        ))}
        {tab === "review" && <Review key={code} {...moduleProps} />}
        {tab === "speak" && <Speak key={code} {...moduleProps} />}
        {tab === "listen" && <Listen key={code} {...moduleProps} />}
        {tab === "understand" && <Understand key={code} {...moduleProps} />}
        {tab === "letters" && <Letters key={code} {...moduleProps} />}
        {tab === "write" && <Write key={code} {...moduleProps} />}
        {tab === "progress" && <ProgressView lang={lang} progress={progress[code]} onReset={() => reset(code)} />}
      </main>
    </div>
  );
}
