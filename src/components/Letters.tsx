import { useEffect, useMemo, useState } from "react";
import { ModuleProps, SpeakerIcon, pickDistractors, say, shuffle } from "./common";
import { graphemes } from "../lib/text";
import type { Letter } from "../data/types";

// Pairs that sound the same (or nearly) to most listeners; never offered against each other.
const confusable: Record<string, string[]> = { "애": ["에"], "에": ["애"] };

const long = (char: string) => (graphemes(char).length > 2 ? " long" : "");

interface Round {
  letter: Letter;
  options: Letter[];
}

function newRound(pool: Letter[], last?: Letter): Round {
  const candidates = pool.filter((l) => l !== last);
  const letter = candidates[Math.floor(Math.random() * candidates.length)];
  const options = shuffle([
    letter,
    ...pickDistractors(pool, letter, 3, (x) => (confusable[letter.example] ?? []).includes(x.example)),
  ]);
  return { letter, options };
}

export function Letters({ lang, voice, progress, update }: ModuleProps) {
  // Roots, and letters of a language with no voice, are quizzed on screen instead of by ear.
  const silent = !!(lang.roots || lang.noSpeech);
  const [mode, setMode] = useState<"chart" | "quiz">("chart");
  const [active, setActive] = useState<Letter | null>(null);
  const [round, setRound] = useState<Round>(() => newRound(lang.letters));
  const [picked, setPicked] = useState<string | null>(null);
  const groups = useMemo(() => Array.from(new Set(lang.letters.map((l) => l.group))), [lang]);

  useEffect(() => {
    setActive(null);
    setRound(newRound(lang.letters));
    setPicked(null);
  }, [lang.code]);

  function tap(l: Letter) {
    setActive(l);
    if (!silent) say(lang, voice, l.example, { slow: true });
  }

  function choose(l: Letter) {
    if (picked) return;
    setPicked(l.char);
    const ok = l === round.letter;
    update((p) => ({ ...p, letters: { correct: p.letters.correct + (ok ? 1 : 0), total: p.letters.total + 1 } }));
  }

  function next() {
    const r = newRound(lang.letters, round.letter);
    setRound(r);
    setPicked(null);
    if (!silent) say(lang, voice, r.letter.example, { slow: true });
  }

  return (
    <div className="module">
      <div className="chips" role="tablist" aria-label="Letters mode">
        <button role="tab" className="chip" aria-selected={mode === "chart"} onClick={() => setMode("chart")}>
          {lang.script} chart
        </button>
        <button role="tab" className="chip" aria-selected={mode === "quiz"} onClick={() => setMode("quiz")}>
          {lang.roots ? "Meaning quiz" : "Sound quiz"}
        </button>
      </div>

      {mode === "chart" ? (
        <>
          <section className="stage letter-stage" aria-live="polite">
            {active ? (
              <>
                <div className={`letter-big${long(active.char)}`} lang={lang.bcp47}>
                  {active.char}
                </div>
                <p className="meaning">{active.sound}</p>
                <p className="roman">
                  <span lang={lang.roots ? undefined : lang.bcp47}>{active.example}</span>
                  {active.exampleMeaning && ` — ${active.exampleMeaning}`}
                </p>
                {!silent && (
                  <button className="btn" onClick={() => say(lang, voice, active.example, { slow: true })}>
                    <SpeakerIcon /> Play again
                  </button>
                )}
              </>
            ) : (
              <p className="note">
                {lang.roots
                  ? "Tap a root to see an English word built on it."
                  : lang.noSpeech
                    ? "Tap a letter to see it in a word."
                    : `Tap a letter to hear it in a ${lang.code === "ko" ? "syllable" : "word"}.`}
              </p>
            )}
          </section>
          {groups.map((g) => (
            <section key={g} className="letter-group">
              <h2>{g}</h2>
              <div className="letter-grid">
                {lang.letters
                  .filter((l) => l.group === g)
                  .map((l) => (
                    <button
                      key={l.char}
                      className={`letter${active === l ? " current" : ""}`}
                      onClick={() => tap(l)}
                      aria-label={`${l.char}, ${l.sound}`}
                    >
                      <span className={`letter-char${long(l.char)}`} lang={lang.bcp47}>
                        {l.char}
                      </span>
                      <span className="letter-sound">{l.sound.split(" (")[0]}</span>
                    </button>
                  ))}
              </div>
            </section>
          ))}
        </>
      ) : (
        <section className="stage">
          <div className="stage-meta">
            <span>
              {progress.letters.total > 0
                ? `All time ${progress.letters.correct}/${progress.letters.total}`
                : lang.roots
                  ? "Pick the root with this meaning"
                  : silent
                    ? "Pick the letter with this sound"
                    : "Hear a sound, then pick what you heard"}
            </span>
          </div>
          {silent ? (
            <p className="review-prompt">{round.letter.sound}</p>
          ) : (
            <div className="listen-hero">
              <button className="btn btn-big" onClick={() => say(lang, voice, round.letter.example, { slow: true })}>
                <SpeakerIcon /> Play
              </button>
            </div>
          )}
          <div className="options options-script options-4">
            {round.options.map((o) => {
              const state = picked ? (o === round.letter ? "right" : o.char === picked ? "wrong" : "") : "";
              return (
                <button key={o.char} className={`option option-letter ${state}`} onClick={() => choose(o)} disabled={!!picked && !state}>
                  <span lang={lang.bcp47}>{silent ? o.char : o.example}</span>
                </button>
              );
            })}
          </div>
          {picked && (
            <div className="result">
              <p className="score">
                <strong>{picked === round.letter.char ? "Correct." : "Not this time."}</strong>{" "}
                <span>
                  <span lang={lang.bcp47}>{round.letter.char}</span> {lang.roots ? "means" : "sounds like"} “{round.letter.sound}”
                  {lang.roots && `, as in ${round.letter.example} (${round.letter.exampleMeaning})`}.
                </span>
              </p>
              <button className="btn btn-seal" onClick={next}>
                {lang.roots ? "Next root" : "Next sound"}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
