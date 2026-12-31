import { useEffect, useMemo, useRef, useState } from "react";
import { LEVELS, atLevel, languageList, languages, levelsOf, type LangCode, type Level } from "./data";
import { useProgress } from "./lib/progress";
import { canSpeak, isNative, loadVoices, openVoiceInstall, recognitionSupported, ttsSupported, voicesFor, type Voice } from "./lib/speech";
import type { VoiceSettings } from "./components/common";
import { Speak } from "./components/Speak";
import { Listen } from "./components/Listen";
import { Understand } from "./components/Understand";
import { Letters } from "./components/Letters";
import { Write } from "./components/Write";
import { ProgressView } from "./components/Progress";
import { Test } from "./components/Test";
import { Review } from "./components/Review";
import { dueCount } from "./lib/review";
import { useTouchCapable } from "./lib/touch";
import { GuitarCourse, isGuitarTab, type GuitarTab } from "./guitar/GuitarCourse";

type Tab = "review" | "speak" | "listen" | "understand" | "letters" | "write" | "test" | "progress";

const tabLabels: Record<Tab, string> = {
  review: "Review",
  speak: "Speak",
  listen: "Listen",
  understand: "Understand",
  letters: "Letters",
  write: "Write",
  test: "Test",
  progress: "Progress",
};

/** Tabs that practise one level at a time. Review and Progress cover the whole course. */
const levelTabs: Tab[] = ["speak", "listen", "understand", "write", "test"];

/** A course is one of the languages, or guitar ("gt"). */
type Course = LangCode | "gt";

interface Route {
  course: Course;
  /** The language shown when the course is a language; kept while on guitar so voice settings stay put. */
  lang: LangCode;
  tab: Tab;
  guitarTab: GuitarTab;
}

const isLang = (x: string | null | undefined): x is LangCode => !!x && Object.hasOwn(languages, x);

function readHash(): Route {
  const [, l, t] = window.location.hash.split("/");
  const stored = localStorage.getItem("lingo.lang");
  const course: Course = isLang(l) || l === "gt" ? l : isLang(stored) || stored === "gt" ? stored : "ko";
  const lastLang = localStorage.getItem("lingo.lastLang");
  const lang: LangCode = isLang(course) ? course : isLang(lastLang) ? lastLang : "ko";
  const storedGuitarTab = localStorage.getItem("lingo.guitar.tab") ?? undefined;
  const guitarTab: GuitarTab = course === "gt" && isGuitarTab(t) ? t : isGuitarTab(storedGuitarTab) ? storedGuitarTab : "tuner";
  const tab = (course !== "gt" && t && t in tabLabels ? t : "speak") as Tab;
  return { course, lang, tab, guitarTab };
}

function loadVoiceSettings(): Record<LangCode, VoiceSettings> {
  const defaults = Object.fromEntries(languageList.map((l) => [l.code, { rate: 0.9, voiceURI: null }])) as Record<
    LangCode,
    VoiceSettings
  >;
  try {
    const raw = localStorage.getItem("lingo.voice");
    // Merge so settings saved before a language was added still cover every language.
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return defaults;
}

function loadLevels(): Partial<Record<LangCode, Level>> {
  try {
    return JSON.parse(localStorage.getItem("lingo.level") ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export default function App() {
  const [route, setRoute] = useState(readHash);
  const { course, lang: code, guitarTab } = route;
  // Word roots have no letters of their own to write.
  const tab: Tab = route.tab === "write" && languages[code].roots ? "letters" : route.tab;
  const [voiceSettings, setVoiceSettings] = useState(loadVoiceSettings);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [hasVoice, setHasVoice] = useState(true);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { progress, update, reset } = useProgress();
  const tabsRef = useRef<HTMLElement>(null);
  const touch = useTouchCapable();
  const lang = languages[code];
  const voice = voiceSettings[code];
  const [chosenLevels, setChosenLevels] = useState(loadLevels);
  const levels = levelsOf(lang);
  const level = levels.find((l) => l === chosenLevels[code]) ?? LEVELS[0];
  const levelLang = useMemo(() => atLevel(lang, level), [lang, level]);

  useEffect(() => {
    const onHash = () => setRoute(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const h = course === "gt" ? `#/gt/${guitarTab}` : `#/${code}/${tab}`;
    if (window.location.hash !== h) window.history.replaceState(null, "", h);
    localStorage.setItem("lingo.lang", course);
    localStorage.setItem("lingo.lastLang", code);
    localStorage.setItem("lingo.guitar.tab", guitarTab);
    document.documentElement.lang = "en";
  }, [course, code, tab, guitarTab]);

  useEffect(() => {
    loadVoices().then(() => setVoicesLoaded(true));
  }, []);
  useEffect(() => {
    setVoices(voicesFor(lang.bcp47, lang.fallbackVoice));
    if (voicesLoaded) canSpeak(lang.bcp47, lang.fallbackVoice).then(setHasVoice);
  }, [lang, voicesLoaded]);

  useEffect(() => {
    localStorage.setItem("lingo.voice", JSON.stringify(voiceSettings));
  }, [voiceSettings]);

  useEffect(() => {
    localStorage.setItem("lingo.level", JSON.stringify(chosenLevels));
  }, [chosenLevels]);

  // The tab row scrolls sideways on phones; keep the current tab in view.
  useEffect(() => {
    const row = tabsRef.current;
    const current = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && current) row.scrollLeft = current.offsetLeft - row.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
  }, [course, code, tab]);

  const go = (next: Partial<{ lang: LangCode; tab: Tab }>) =>
    setRoute((r) => ({
      ...r,
      course: next.lang ?? (r.course === "gt" ? r.lang : r.course),
      lang: next.lang ?? r.lang,
      tab: next.tab ?? r.tab,
    }));
  const goGuitar = (t?: GuitarTab) => setRoute((r) => ({ ...r, course: "gt", guitarTab: t ?? r.guitarTab }));
  const setVoice = (v: Partial<VoiceSettings>) => setVoiceSettings((s) => ({ ...s, [code]: { ...s[code], ...v } }));

  const moduleProps = { lang, voice, progress: progress[code], update: (fn: Parameters<typeof update>[1]) => update(code, fn) };

  const levelProps = { ...moduleProps, lang: levelLang };
  const levelKey = `${code}-${level}`;

  const due = dueCount(lang, progress[code]);

  const warnings: string[] = [];
  if (lang.noSpeech)
    warnings.push(`Phones and browsers can't speak or recognise ${lang.name} yet, so this course has no audio. Use the pronunciation guides and mark yourself.`);
  else if (!ttsSupported) warnings.push("This browser can't speak text aloud, so listening practice won't work here.");
  else if (voicesLoaded && !hasVoice)
    warnings.push(
      isNative
        ? `No ${lang.name} voice is installed on this phone, so audio may sound wrong. Use "Install voices" under Voice, then pick ${lang.name}.`
        : `No ${lang.name} voice is installed on this device, so audio may sound wrong. ${lang.voiceHelp}`,
    );
  if (!lang.noSpeech && !recognitionSupported && (tab === "speak" || tab === "review"))
    warnings.push("Speech scoring needs Chrome or Edge. Here you can still record yourself and compare with the model.");

  return (
    <div className={`app lang-${course}`}>
      <header className="top">
        <div className="brand">
          <span className="seal" aria-hidden="true">
            말
          </span>
          <span className="wordmark">Lingo</span>
        </div>
        <select
          className="course-select"
          aria-label="Course"
          value={course}
          onChange={(e) => (isLang(e.target.value) ? go({ lang: e.target.value }) : goGuitar())}
        >
          <optgroup label="Languages">
            {languageList.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native === l.name ? l.name : `${l.name} · ${l.native}`}
              </option>
            ))}
          </optgroup>
          <optgroup label="Music">
            <option value="gt">Guitar</option>
          </optgroup>
        </select>
        {course !== "gt" && !lang.noSpeech && (
          <button className="btn btn-quiet settings-btn" aria-expanded={showSettings} onClick={() => setShowSettings((s) => !s)}>
            Voice
          </button>
        )}
      </header>

      {course === "gt" && <GuitarCourse tab={guitarTab} go={goGuitar} />}

      {course !== "gt" && !lang.noSpeech && showSettings && (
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

      {course !== "gt" && (
        <>
          <nav className="tabs" aria-label="Practice" ref={tabsRef}>
            {(Object.keys(tabLabels) as Tab[])
              .filter((t) => t !== "write" || (!lang.roots && (touch || tab === "write")))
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
                  {t === "letters" ? lang.script : t === "listen" && lang.noSpeech ? "Read" : tabLabels[t]}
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
            {levels.length > 1 && levelTabs.includes(tab) && (
              <div className="chips" role="tablist" aria-label="Level">
                {levels.map((l) => (
                  <button
                    key={l}
                    role="tab"
                    className="chip"
                    aria-selected={l === level}
                    onClick={() => setChosenLevels((c) => ({ ...c, [code]: l }))}
                  >
                    Level {l}
                  </button>
                ))}
              </div>
            )}
            {tab === "review" && <Review key={code} {...moduleProps} />}
            {tab === "speak" && <Speak key={levelKey} {...levelProps} />}
            {tab === "listen" && <Listen key={levelKey} {...levelProps} />}
            {tab === "understand" && <Understand key={levelKey} {...levelProps} />}
            {tab === "letters" && <Letters key={code} {...moduleProps} />}
            {tab === "write" && <Write key={levelKey} {...levelProps} />}
            {tab === "test" && <Test key={levelKey} {...levelProps} level={level} />}
            {tab === "progress" && <ProgressView lang={lang} progress={progress[code]} onReset={() => reset(code)} />}
          </main>
        </>
      )}
    </div>
  );
}
