import { useEffect, useRef, useState } from "react";
import { ModuleProps, SpeakerIcon, say } from "./common";
import { stopSpeaking } from "../lib/speech";

export function Understand({ lang, voice, progress, update }: ModuleProps) {
  const [id, setId] = useState(lang.dialogues[0].id);
  const dialogue = lang.dialogues.find((d) => d.id === id) ?? lang.dialogues[0];
  const [playing, setPlaying] = useState<number | null>(null);
  const [showText, setShowText] = useState(!!lang.noSpeech);
  const [showMeaning, setShowMeaning] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [checked, setChecked] = useState(false);
  const cancel = useRef(false);

  useEffect(() => {
    setId(lang.dialogues[0].id);
  }, [lang.code]);

  useEffect(() => {
    stopSpeaking();
    cancel.current = true;
    setPlaying(null);
    setShowText(!!lang.noSpeech);
    setShowMeaning(false);
    setAnswers(dialogue.questions.map(() => null));
    setChecked(false);
  }, [dialogue.id]);

  const speakers = Array.from(new Set(dialogue.lines.map((l) => l.speaker)));
  const pitchFor = (s: string) => (speakers.indexOf(s) % 2 === 0 ? 1.0 : 1.35);

  async function playAll() {
    if (playing !== null) {
      cancel.current = true;
      stopSpeaking();
      setPlaying(null);
      return;
    }
    cancel.current = false;
    for (let i = 0; i < dialogue.lines.length; i++) {
      if (cancel.current) break;
      setPlaying(i);
      const l = dialogue.lines[i];
      await say(lang, voice, l.text, { pitch: pitchFor(l.speaker) });
      await new Promise((r) => setTimeout(r, 350));
    }
    setPlaying(null);
  }

  function check() {
    setChecked(true);
    const correct = answers.filter((a, i) => a === dialogue.questions[i].answer).length;
    update((p) => ({ ...p, dialogues: { ...p.dialogues, [dialogue.id]: Math.max(p.dialogues[dialogue.id] ?? 0, correct) } }));
  }

  const correctCount = answers.filter((a, i) => a === dialogue.questions[i].answer).length;

  return (
    <div className="module">
      <div className="chips" role="tablist" aria-label="Conversations">
        {lang.dialogues.map((d) => {
          const best = progress.dialogues[d.id];
          return (
            <button key={d.id} role="tab" className="chip" aria-selected={d.id === dialogue.id} onClick={() => setId(d.id)}>
              {d.title}
              {best !== undefined && ` · ${best}/${d.questions.length}`}
            </button>
          );
        })}
      </div>

      <section className="stage stage-left">
        <p className="setting">{dialogue.setting}</p>
        <div className="controls controls-left">
          {!lang.noSpeech && (
            <>
              <button className="btn btn-seal" onClick={playAll}>
                <SpeakerIcon /> {playing !== null ? "Stop" : "Play the conversation"}
              </button>
              <label className="toggle">
                <input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} /> Show transcript
              </label>
            </>
          )}
          <label className="toggle">
            <input type="checkbox" checked={showMeaning} onChange={(e) => setShowMeaning(e.target.checked)} /> Show English
          </label>
        </div>

        <ol className="dialogue">
          {dialogue.lines.map((l, i) => (
            <li key={i} className={`${playing === i ? "speaking" : ""} side-${speakers.indexOf(l.speaker) % 2}`}>
              <button
                className="line"
                onClick={() => say(lang, voice, l.text, { pitch: pitchFor(l.speaker) })}
                aria-label={`Play line ${i + 1}, ${l.speaker}`}
              >
                <span className="speaker">{l.speaker}</span>
                <span className="line-text" lang={lang.bcp47}>
                  {showText ? l.text : "·".repeat(Math.min(18, Array.from(l.text).length))}
                </span>
                {showMeaning && <span className="line-meaning">{l.meaning}</span>}
              </button>
            </li>
          ))}
        </ol>
        {!showText && <p className="note">Listen first. Tap any line to replay it; show the transcript only when you need it.</p>}
      </section>

      <section className="questions" aria-label="Questions">
        <h2>Check your understanding</h2>
        {dialogue.questions.map((q, qi) => (
          <fieldset key={qi} className="question">
            <legend>{q.q}</legend>
            {q.options.map((o, oi) => {
              const state = checked ? (oi === q.answer ? "right" : answers[qi] === oi ? "wrong" : "") : "";
              return (
                <label key={oi} className={`answer ${state}`}>
                  <input
                    type="radio"
                    name={`${dialogue.id}-${qi}`}
                    checked={answers[qi] === oi}
                    disabled={checked}
                    onChange={() => setAnswers((a) => a.map((x, i) => (i === qi ? oi : x)))}
                  />
                  {o}
                </label>
              );
            })}
          </fieldset>
        ))}
        {checked ? (
          <div className="result">
            <p className="score">
              <strong>
                {correctCount}/{dialogue.questions.length}
              </strong>{" "}
              <span>{correctCount === dialogue.questions.length ? "All correct." : `${lang.noSpeech ? "Read" : "Replay"} the conversation again and look for what you missed.`}</span>
            </p>
            <button
              className="btn btn-quiet"
              onClick={() => {
                setChecked(false);
                setAnswers(dialogue.questions.map(() => null));
              }}
            >
              Try again
            </button>
          </div>
        ) : (
          <button className="btn btn-seal" disabled={answers.some((a) => a === null)} onClick={check}>
            Check answers
          </button>
        )}
      </section>
    </div>
  );
}
