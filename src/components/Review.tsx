import { useMemo, useRef, useState } from "react";
import { CharGrid, MicIcon, ModuleProps, SpeakerIcon, say } from "./common";
import { bestMatch, markTarget, verdict } from "../lib/score";
import { cells } from "../lib/text";
import { listenOnce, recognitionSupported, stopSpeaking, type Listening } from "../lib/speech";
import {
  FAIL,
  PASS,
  dayKey,
  describeDay,
  describeReason,
  dueCount,
  dueQueue,
  nextDue,
  schedule,
  withReview,
  type DueItem,
  type ReviewState,
} from "../lib/review";

type Step = "ask" | "revealed" | "recording" | "checking" | "done";
type Outcome = { heard: string | null; score: number; next: ReviewState };

/**
 * Daily review: phrases that are due, overdue or still weak come back, English
 * first. The learner tries to say the phrase from memory; the score moves it
 * along the schedule.
 */
export function Review({ lang, voice, progress, update }: ModuleProps) {
  const today = dayKey();
  // The queue is fixed when the session starts so cards don't jump around as scores change.
  const [queue, setQueue] = useState<DueItem[]>(() => dueQueue(lang, progress, today));
  const [pos, setPos] = useState(0);
  const [step, setStep] = useState<Step>("ask");
  const [peeked, setPeeked] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tally, setTally] = useState({ passed: 0, total: 0 });
  // Without a recogniser for this language, learners mark themselves.
  const [canScore, setCanScore] = useState(recognitionSupported && !lang.noSpeech);
  const retried = useRef(new Set<string>());
  const listening = useRef<Listening | null>(null);

  const item = queue[pos];
  const upcoming = useMemo(() => nextDue(lang, progress, today), [lang, progress, today]);

  function reset() {
    setStep("ask");
    setPeeked(false);
    setOutcome(null);
    setError(null);
  }

  function record(score: number, heard: string | null, spoken: boolean) {
    const phrase = item.phrase;
    // Seeing the answer first can't count as a full pass.
    const effective = peeked && spoken ? Math.min(score, PASS - 1) : score;
    const next = schedule(progress.review[phrase.id], effective, today);
    update((p) => {
      const speak = spoken ? { ...p.speak, [phrase.id]: Math.max(p.speak[phrase.id] ?? 0, score) } : p.speak;
      return withReview({ ...p, speak }, phrase.id, next);
    });
    setOutcome({ heard, score, next });
    setTally((t) => ({ passed: t.passed + (effective >= PASS ? 1 : 0), total: t.total + 1 }));
    // A clear miss comes back once more at the end of this session.
    if (effective < FAIL && !retried.current.has(phrase.id)) {
      retried.current.add(phrase.id);
      setQueue((q) => [...q, { phrase, reason: { kind: "due" } }]);
    }
    setStep("done");
  }

  async function start() {
    stopSpeaking();
    setError(null);
    setStep("recording");
    try {
      listening.current = listenOnce(lang.bcp47);
      const alts = await listening.current.result;
      listening.current = null;
      setStep("checking");
      const best = bestMatch(item.phrase.text, alts);
      record(alts.length ? best.score : 0, best.text, true);
    } catch (e) {
      listening.current = null;
      const msg = (e as Error).message;
      const noLanguage = msg.includes("language");
      if (noLanguage) setCanScore(false);
      setError(
        msg === "not-allowed"
          ? "Microphone access is blocked. Allow it in the browser's site settings and try again."
          : msg === "network"
            ? "Speech recognition needs an internet connection in this browser."
            : noLanguage
              ? `Speech scoring doesn't work for ${lang.name} here, so mark yourself instead.`
              : `Speech recognition stopped: ${msg}.`,
      );
      setStep(peeked ? "revealed" : "ask");
    }
  }

  function reveal() {
    setPeeked(true);
    setStep("revealed");
    say(lang, voice, item.phrase.text);
  }

  function next() {
    setPos((i) => i + 1);
    reset();
  }

  function restart(extraNew: number) {
    setQueue(dueQueue(lang, progress, today, extraNew));
    setPos(0);
    setTally({ passed: 0, total: 0 });
    retried.current.clear();
    reset();
  }

  if (!item) {
    const anyNew = lang.phrases.some((p) => progress.speak[p.id] === undefined && !progress.review[p.id]);
    const stillDue = dueCount(lang, progress, today);
    return (
      <div className="module module-narrow">
        <section className="stage">
          <p className="review-empty">{tally.total ? "Review done for today." : "Nothing to review right now."}</p>
          {tally.total > 0 && (
            <p className="note">
              {tally.passed} of {tally.total} said clearly from memory.
            </p>
          )}
          {stillDue > 0 && (
            <p className="note">
              {stillDue} {stillDue === 1 ? "phrase is" : "phrases are"} still due today. Give it a little time, then go again.
            </p>
          )}
          {upcoming && (
            <p className="note">
              Next review {describeDay(upcoming.day, today)}: {upcoming.count} {upcoming.count === 1 ? "phrase" : "phrases"}.
            </p>
          )}
          {(stillDue > 0 || anyNew) && (
            <div className="controls">
              {stillDue > 0 && (
                <button className="btn btn-seal" onClick={() => restart(0)}>
                  Go again
                </button>
              )}
              {anyNew && (
                <button className="btn" onClick={() => restart(5)}>
                  Learn a few new phrases
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  const { phrase } = item;
  const showText = step === "revealed" || step === "done";
  const marks = outcome?.heard != null ? markTarget(cells(phrase.text, lang.code), outcome.heard) : undefined;

  return (
    <div className="module module-narrow">
      <section className="stage" aria-live="polite">
        <div className="stage-meta">
          <span>
            {pos + 1} of {queue.length}
          </span>
          <span className={`review-reason reason-${item.reason.kind}`}>{describeReason(item.reason)}</span>
        </div>

        <p className="review-prompt">{phrase.meaning}</p>
        {!showText && <p className="note">Say it in {lang.name} from memory.</p>}

        {showText && (
          <>
            <CharGrid text={phrase.text} marks={marks} lang={lang} />
            <p className="roman">{phrase.roman}</p>
            {phrase.note && <p className="note">{phrase.note}</p>}
          </>
        )}

        {step !== "done" && (
          <div className="controls">
            {canScore ? (
              step === "recording" ? (
                <button className="btn btn-seal recording" onClick={() => listening.current?.stop()}>
                  <span className="pulse" aria-hidden="true" /> Stop
                </button>
              ) : (
                <button className="btn btn-seal" onClick={start} disabled={step === "checking"}>
                  <MicIcon /> {step === "checking" ? "Checking…" : "Say it"}
                </button>
              )
            ) : null}
            {step === "ask" && (
              <button className="btn btn-quiet" onClick={reveal}>
                Show me
              </button>
            )}
            {step === "revealed" && !lang.noSpeech && (
              <button className="btn" onClick={() => say(lang, voice, phrase.text)}>
                <SpeakerIcon /> Play
              </button>
            )}
          </div>
        )}

        {step === "revealed" && !canScore && (
          <div className="controls">
            <button className="btn" onClick={() => record(100, null, false)}>
              I had it
            </button>
            <button className="btn btn-quiet" onClick={() => record(0, null, false)}>
              I missed it
            </button>
          </div>
        )}
        {step === "revealed" && canScore && (
          <p className="note">Now say it. Having seen it, this can't count as a full pass.</p>
        )}

        {error && <p className="error">{error}</p>}

        {step === "done" && outcome && (
          <div className="result">
            {outcome.heard !== null && (
              <>
                <div className="score">
                  <strong>{outcome.score}%</strong> <span>{verdict(outcome.score)}</span>
                </div>
                <p className="heard">
                  Heard: <span lang={lang.bcp47}>{outcome.heard || "nothing"}</span>
                </p>
              </>
            )}
            <p className="note">
              {outcome.next.due === today ? "This one comes back again today." : `Back for review ${describeDay(outcome.next.due, today)}.`}
            </p>
            <div className="controls">
              {!lang.noSpeech && (
                <button className="btn" onClick={() => say(lang, voice, phrase.text)}>
                  <SpeakerIcon /> Play
                </button>
              )}
              <button className="btn btn-seal" onClick={next}>
                {pos + 1 < queue.length ? "Next" : "Finish"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
