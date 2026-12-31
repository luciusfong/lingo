import { useEffect, useMemo, useRef, useState } from "react";
import { CharGrid, MicIcon, ModuleProps, SpeakerIcon, say } from "./common";
import { bestMatch, markTarget, verdict } from "../lib/score";
import { noteOutside, withReview } from "../lib/review";
import { cells } from "../lib/text";
import { listenOnce, recognitionSupported, selfRecordingSupported, startRecording, stopSpeaking, type Listening, type Recording } from "../lib/speech";

type Result = { heard: string; score: number; audio: string | null } | null;

export function Speak({ lang, voice, progress, update }: ModuleProps) {
  const themes = useMemo(() => ["All", ...Array.from(new Set(lang.phrases.map((p) => p.theme)))], [lang]);
  const [theme, setTheme] = useState("All");
  const list = theme === "All" ? lang.phrases : lang.phrases.filter((p) => p.theme === theme);
  const [idx, setIdx] = useState(0);
  const phrase = list[Math.min(idx, list.length - 1)];
  const [showRoman, setShowRoman] = useState(true);
  const [state, setState] = useState<"idle" | "recording" | "checking">("idle");
  const [result, setResult] = useState<Result>(null);
  const [error, setError] = useState<string | null>(null);
  const canScore = recognitionSupported && !lang.noSpeech;
  const listening = useRef<Listening | null>(null);
  const recording = useRef<Recording | null>(null);

  useEffect(() => {
    setIdx(0);
  }, [lang.code, theme]);
  useEffect(() => {
    setResult(null);
    setError(null);
  }, [phrase.id]);

  async function start() {
    stopSpeaking();
    setError(null);
    setResult(null);
    setState("recording");
    recording.current = await startRecording();
    if (canScore) {
      try {
        listening.current = listenOnce(lang.bcp47);
        const alts = await listening.current.result;
        await finish(alts);
      } catch (e) {
        const msg = (e as Error).message;
        setError(
          msg === "not-allowed"
            ? "Microphone access is blocked. Allow it in the browser's site settings and try again."
            : msg === "unavailable"
              ? "No speech recogniser found on this device. On Android, install or update the Google app and Speech Services by Google."
              : msg === "network"
              ? "Speech recognition needs an internet connection in this browser."
              : msg.includes("language")
              ? `Speech scoring doesn't work for ${lang.name} here. You can still play the phrase and repeat it.`
              : `Speech recognition stopped: ${msg}.`,
        );
        await recording.current?.stop();
        setState("idle");
      }
    } else if (!recording.current) {
      setError("This browser can't use the microphone. Try Chrome or Edge.");
      setState("idle");
    }
  }

  async function finish(alts: string[]) {
    setState("checking");
    const audio = (await recording.current?.stop()) ?? null;
    recording.current = null;
    if (!canScore) {
      setResult({ heard: "", score: -1, audio });
    } else {
      const best = bestMatch(phrase.text, alts);
      setResult({ heard: best.text, score: alts.length ? best.score : 0, audio });
      if (alts.length) {
        update((p) =>
          withReview(
            { ...p, speak: { ...p.speak, [phrase.id]: Math.max(p.speak[phrase.id] ?? 0, best.score) } },
            phrase.id,
            noteOutside(p.review[phrase.id], best.score),
          ),
        );
      }
    }
    setState("idle");
  }

  /** For languages no recogniser knows: the learner decides. */
  function markSaid() {
    update((p) =>
      withReview({ ...p, speak: { ...p.speak, [phrase.id]: 100 } }, phrase.id, noteOutside(p.review[phrase.id], 100)),
    );
    if (idx < list.length - 1) setIdx(idx + 1);
  }

  function stop() {
    if (listening.current) listening.current.stop();
    else finish([]);
  }

  const marks = result && result.score >= 0 ? markTarget(cells(phrase.text, lang.code), result.heard) : undefined;
  const best = progress.speak[phrase.id];

  return (
    <div className="module">
      <div className="chips" role="tablist" aria-label="Themes">
        {themes.map((t) => (
          <button key={t} role="tab" aria-selected={t === theme} className="chip" onClick={() => setTheme(t)}>
            {t}
          </button>
        ))}
      </div>

      <section className="stage" aria-live="polite">
        <div className="stage-meta">
          <span>
            {idx + 1} of {list.length}
          </span>
          {best !== undefined && <span>Best {best}%</span>}
        </div>
        <CharGrid text={phrase.text} marks={marks} lang={lang} />
        {showRoman && <p className="roman">{phrase.roman}</p>}
        <p className="meaning">{phrase.meaning}</p>
        {phrase.note && <p className="note">{phrase.note}</p>}

        <div className="controls">
          {!lang.noSpeech && (
            <>
              <button className="btn" onClick={() => say(lang, voice, phrase.text)}>
                <SpeakerIcon /> Play
              </button>
              <button className="btn" onClick={() => say(lang, voice, phrase.text, { slow: true })}>
                <SpeakerIcon /> Slowly
              </button>
            </>
          )}
          {state === "recording" ? (
            <button className="btn btn-seal recording" onClick={stop}>
              <span className="pulse" aria-hidden="true" /> Stop
            </button>
          ) : lang.noSpeech && !selfRecordingSupported ? null : (
            <button className="btn btn-seal" onClick={start} disabled={state === "checking"}>
              <MicIcon /> {state === "checking" ? "Checking…" : lang.noSpeech ? "Record myself" : "Say it"}
            </button>
          )}
          {lang.noSpeech && state === "idle" && (
            <button className="btn" onClick={markSaid}>
              I can say this
            </button>
          )}
        </div>

        {error && <p className="error">{error}</p>}

        {result && (
          <div className="result">
            {result.score >= 0 ? (
              <>
                <div className="score">
                  <strong>{result.score}%</strong> <span>{verdict(result.score)}</span>
                </div>
                <p className="heard">
                  Heard: <span lang={lang.bcp47}>{result.heard || "nothing"}</span>
                </p>
              </>
            ) : (
              <p className="heard">
                {lang.noSpeech
                  ? "Play your recording back and check it against the pronunciation guide."
                  : "This browser can't score speech, but you can compare your recording with the model."}
              </p>
            )}
            {result.audio && (
              <div className="compare">
                <button className="btn btn-quiet" onClick={() => new Audio(result.audio!).play()}>
                  Play my recording
                </button>
                {!lang.noSpeech && (
                  <button className="btn btn-quiet" onClick={() => say(lang, voice, phrase.text)}>
                    Play the model
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="nav-row">
          <button className="btn btn-quiet" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
            Previous
          </button>
          <label className="toggle">
            <input type="checkbox" checked={showRoman} onChange={(e) => setShowRoman(e.target.checked)} /> Show romanisation
          </label>
          <button className="btn btn-quiet" disabled={idx >= list.length - 1} onClick={() => setIdx(idx + 1)}>
            Next
          </button>
        </div>
      </section>

      <ol className="phrase-list" aria-label="Phrases">
        {list.map((p, i) => {
          const s = progress.speak[p.id];
          return (
            <li key={p.id}>
              <button className={i === idx ? "current" : ""} onClick={() => setIdx(i)}>
                <span lang={lang.bcp47} className="pl-text">
                  {p.text}
                </span>
                <span className="pl-meaning">{p.meaning}</span>
                <span className={`pl-score${s === undefined ? "" : s >= 85 ? " good" : " try"}`}>
                  {s === undefined ? "" : `${s}%`}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
