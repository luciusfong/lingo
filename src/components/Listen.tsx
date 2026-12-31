import { useEffect, useState } from "react";
import { CharGrid, ModuleProps, SpeakerIcon, pickDistractors, say, shuffle } from "./common";
import type { Phrase } from "../data/types";
import { noteOutside, withReview } from "../lib/review";

type Mode = "meaning" | "script";

interface Round {
  phrase: Phrase;
  options: Phrase[];
}

function newRound(pool: Phrase[], last?: Phrase): Round {
  const candidates = pool.filter((p) => p !== last);
  const phrase = candidates[Math.floor(Math.random() * candidates.length)];
  return { phrase, options: shuffle([phrase, ...pickDistractors(pool, phrase, 3, (p) => p.meaning === phrase.meaning)]) };
}

export function Listen({ lang, voice, progress, update }: ModuleProps) {
  const [mode, setMode] = useState<Mode>("meaning");
  const [round, setRound] = useState<Round>(() => newRound(lang.phrases));
  const [picked, setPicked] = useState<string | null>(null);
  // With no voice for the language, this is reading practice and the phrase is on screen from the start.
  const reading = !!lang.noSpeech;
  const [started, setStarted] = useState(reading);
  const [session, setSession] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    setRound(newRound(lang.phrases));
    setPicked(null);
    setStarted(reading);
    setSession({ correct: 0, total: 0 });
  }, [lang.code]);

  function play(slow = false) {
    setStarted(true);
    say(lang, voice, round.phrase.text, { slow });
  }

  function choose(p: Phrase) {
    if (picked) return;
    setPicked(p.id);
    const ok = p.id === round.phrase.id;
    setSession((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
    // A wrong answer brings the phrase back for review today; a right one leaves its schedule alone.
    const id = round.phrase.id;
    update((pr) =>
      withReview(
        { ...pr, listen: { correct: pr.listen.correct + (ok ? 1 : 0), total: pr.listen.total + 1 } },
        id,
        ok ? undefined : noteOutside(pr.review[id], 0),
      ),
    );
  }

  function next() {
    const r = newRound(lang.phrases, round.phrase);
    setRound(r);
    setPicked(null);
    say(lang, voice, r.phrase.text);
  }

  const all = progress.listen;

  return (
    <div className="module module-narrow">
      <div className="chips" role="tablist" aria-label="Listening mode">
        <button role="tab" className="chip" aria-selected={mode === "meaning"} onClick={() => setMode("meaning")}>
          What does it mean?
        </button>
        <button role="tab" className="chip" aria-selected={mode === "script"} onClick={() => setMode("script")}>
          {reading ? "Which one is it?" : "Which one did you hear?"}
        </button>
      </div>

      <section className="stage">
        <div className="stage-meta">
          <span>
            This session {session.correct}/{session.total}
          </span>
          {all.total > 0 && <span>All time {Math.round((all.correct / all.total) * 100)}%</span>}
        </div>

        {!reading ? (
          <div className="listen-hero">
            <button className="btn btn-big" onClick={() => play()} aria-label="Play the phrase">
              <SpeakerIcon /> {started ? "Play again" : "Play"}
            </button>
            <button className="btn btn-quiet" onClick={() => play(true)}>
              Slowly
            </button>
          </div>
        ) : mode === "meaning" ? (
          !picked && <CharGrid text={round.phrase.text} lang={lang} size="md" />
        ) : (
          <p className="review-prompt">{round.phrase.roman}</p>
        )}

        {started && (
          <div className={`options${mode === "script" ? " options-script" : ""}`}>
            {round.options.map((o) => {
              const state = picked ? (o.id === round.phrase.id ? "right" : o.id === picked ? "wrong" : "") : "";
              return (
                <button key={o.id} className={`option ${state}`} onClick={() => choose(o)} disabled={!!picked && !state}>
                  {mode === "meaning" ? o.meaning : <span lang={lang.bcp47}>{o.text}</span>}
                </button>
              );
            })}
          </div>
        )}

        {picked && (
          <div className="result">
            <p className="score">
              <strong>{picked === round.phrase.id ? "Correct." : "Not this time."}</strong>
            </p>
            <CharGrid text={round.phrase.text} lang={lang} size="md" />
            <p className="roman">{round.phrase.roman}</p>
            <p className="meaning">{round.phrase.meaning}</p>
            <div className="controls">
              <button className="btn btn-seal" onClick={next}>
                Next phrase
              </button>
            </div>
          </div>
        )}
        {!started && <p className="note">Press Play, listen without reading, then choose.</p>}
      </section>
    </div>
  );
}
