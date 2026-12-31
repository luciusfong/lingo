import { useEffect, useMemo, useRef, useState } from "react";
import { ModuleProps, MicIcon, SpeakerIcon, say } from "./common";
import { testFor, type LevelTest, type SpeakingSection, type TestSection, type WritingSection } from "../data/tests";
import type { LangCode, Level } from "../data";
import { selfRecordingSupported, startRecording, stopSpeaking, type Recording } from "../lib/speech";
import { dayKey } from "../lib/review";
import {
  CHECK_PASS,
  buildCheck,
  clock,
  countText,
  markGroups,
  markTicks,
  overall,
  recordCheck,
  recordSection,
  sectionSummary,
  startSection,
  studyNext,
  themesOf,
  type LiveGroup,
  type LiveQuestion,
  type Mark,
} from "../lib/tests";

/** As in the exams, each recording can be played twice. */
const MAX_PLAYS = 2;

/** Everything about the test in progress. Saved, so switching tabs or reloading doesn't lose it. */
interface Attempt {
  kind: "section" | "check";
  /** Section id, or the topic name for a check. */
  id: string;
  /** Epoch ms when time runs out; null for topic checks. */
  endsAt: number | null;
  stage: "answer" | "mark" | "done";
  page: number;
  groups: LiveGroup[];
  answers: Record<string, number>;
  plays: Record<string, number>;
  text: string;
  ticks: boolean[];
}

// A1 keeps the key it had before there were levels.
const storeKey = (code: LangCode, level: Level) => `lingo.test.${code}${level === "A1" ? "" : `.${level}`}`;

function loadAttempt(code: LangCode, level: Level): Attempt | null {
  try {
    const a = JSON.parse(localStorage.getItem(storeKey(code, level)) ?? "null") as Attempt | null;
    if (!a) return null;
    // The section may have changed or gone in an app update.
    if (a.kind === "section" && !testFor(code, level)?.sections.some((s) => s.id === a.id)) return null;
    return a;
  } catch {
    return null;
  }
}

/** `lang` holds only the phrases of `level`. */
export function Test({ lang, level, voice, progress, update }: ModuleProps & { level: Level }) {
  const test = testFor(lang.code, level);
  const [attempt, setAttempt] = useState<Attempt | null>(() => loadAttempt(lang.code, level));
  const top = useRef<HTMLDivElement>(null);
  const section = attempt?.kind === "section" ? test?.sections.find((s) => s.id === attempt.id) : undefined;

  useEffect(() => {
    try {
      if (attempt && attempt.stage !== "done") localStorage.setItem(storeKey(lang.code, level), JSON.stringify(attempt));
      else localStorage.removeItem(storeKey(lang.code, level));
    } catch {
      /* storage unavailable */
    }
  }, [attempt, lang.code, level]);

  useEffect(() => () => stopSpeaking(), []);

  // A new page or stage starts at its top.
  useEffect(() => {
    stopSpeaking();
    if (attempt && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  }, [attempt?.id, attempt?.page, attempt?.stage]);

  const change = (next: Partial<Attempt>) => setAttempt((a) => a && { ...a, ...next });

  const blank = { stage: "answer" as const, page: 0, answers: {}, plays: {}, text: "", ticks: [] };

  function startPart(s: TestSection) {
    setAttempt({ ...blank, kind: "section", id: s.id, endsAt: Date.now() + s.minutes * 60_000, groups: s.kind === "choice" ? startSection(s) : [] });
  }

  function startCheck(theme: string) {
    setAttempt({ ...blank, kind: "check", id: theme, endsAt: null, groups: buildCheck(lang, theme) });
  }

  /** Hand in the answers. Writing and speaking go on to self-marking first. */
  function finish() {
    if (!attempt || attempt.stage !== "answer") return;
    if (section && section.kind !== "choice") return change({ stage: "mark" });
    const mark = markGroups(attempt.groups, attempt.answers);
    update((p) => (attempt.kind === "check" ? recordCheck(p, attempt.id, mark.percent) : recordSection(p, attempt.id, mark, dayKey())));
    change({ stage: "done" });
  }

  function finishMarking(items: { skill: string }[]) {
    if (!attempt) return;
    const mark = markTicks(items, attempt.ticks);
    update((p) => recordSection(p, attempt.id, mark, dayKey()));
    change({ stage: "done" });
  }

  if (!attempt)
    return <Menu {...{ lang, test, voice, progress, update }} onPart={startPart} onCheck={startCheck} />;

  const title = section?.title ?? attempt.id;
  const items = section?.kind === "writing" ? section.checklist : section?.kind === "speaking" ? section.tasks : null;
  const mark = attempt.stage !== "done" ? null : items ? markTicks(items, attempt.ticks) : markGroups(attempt.groups, attempt.answers);

  return (
    <div className="module module-narrow" ref={top}>
      <section className="stage stage-left test-stage">
        <div className="test-head">
          <h2>{title}</h2>
          {attempt.stage === "answer" && attempt.endsAt !== null && <Timer endsAt={attempt.endsAt} onEnd={finish} />}
          {attempt.stage !== "done" && (
            <button
              className="btn btn-quiet"
              onClick={() => {
                if (window.confirm("Leave this test? Your answers won't be saved.")) setAttempt(null);
              }}
            >
              Leave
            </button>
          )}
        </div>

        {mark && (
          <Result
            mark={mark}
            pass={attempt.kind === "check" ? CHECK_PASS : test?.scoring.kind === "each" ? test.scoring.pass : null}
            selfMarked={!!items}
            onBack={() => setAttempt(null)}
          />
        )}

        {attempt.groups.length > 0 && attempt.stage === "answer" && (
          <Paper {...{ lang, voice }} attempt={attempt} change={change} onFinish={finish} />
        )}
        {attempt.groups.length > 0 && attempt.stage === "done" &&
          attempt.groups.map((g) => (
            <div key={g.id} className="test-review">
              <GroupView {...{ lang, voice }} group={g} answers={attempt.answers} review />
            </div>
          ))}

        {section?.kind === "writing" && (
          <Writing lang={lang} section={section} attempt={attempt} change={change} onFinish={finish} onMarked={() => finishMarking(section.checklist)} />
        )}
        {section?.kind === "speaking" && (
          <Speaking {...{ lang, voice }} section={section} attempt={attempt} change={change} onFinish={finish} onMarked={() => finishMarking(section.tasks)} />
        )}
      </section>
    </div>
  );
}

function Menu({ lang, test, progress, onPart, onCheck }: ModuleProps & { test: LevelTest | undefined; onPart: (s: TestSection) => void; onCheck: (theme: string) => void }) {
  const next = test ? studyNext(test, progress.tests) : [];
  const pass = test?.scoring.kind === "each" ? test.scoring.pass : null;
  return (
    <div className="module module-narrow">
      {test && (
        <section className="stage stage-left test-stage">
          <h2>{test.title}</h2>
          <p className="test-verdict">{overall(test, progress.tests).text}</p>
          <ul className="test-list">
            {test.sections.map((s) => {
              const r = progress.tests[s.id];
              return (
                <li key={s.id}>
                  <div>
                    <strong>{s.title}</strong>
                    <span>{sectionSummary(s)}</span>
                    {r && (
                      <span className={pass === null ? "" : r.best >= pass ? "test-good" : "test-try"}>
                        Best {r.best}
                        {pass === null ? " points" : "%"}, last {r.last}
                        {pass === null ? "" : "%"}
                      </span>
                    )}
                  </div>
                  <button className="btn btn-seal" aria-label={`${r ? "Retake" : "Start"} ${s.title}`} onClick={() => onPart(s)}>
                    {r ? "Retake" : "Start"}
                  </button>
                </li>
              );
            })}
          </ul>
          <details className="test-compare">
            <summary>How this compares with the official exam</summary>
            <ul>
              {test.compare.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </details>
        </section>
      )}

      {test && next.length > 0 && (
        <section className="stage stage-left test-stage">
          <h2>Study next</h2>
          <p className="test-verdict">What you missed most in your latest attempts.</p>
          <ul className="test-list">
            {next.map(({ skill, missed }) => (
              <li key={skill}>
                <div>
                  <strong>{test.skills[skill].label}</strong>
                  <span>{test.skills[skill].hint}</span>
                </div>
                <span className="test-try">{missed} missed</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="stage stage-left test-stage">
        <h2>Topic checks</h2>
        <p className="test-verdict">A quick check after you finish a topic. {CHECK_PASS}% is a pass.</p>
        <ul className="test-list">
          {themesOf(lang).map((t) => {
            const r = progress.checks[t];
            return (
              <li key={t}>
                <div>
                  <strong>{t}</strong>
                  {r && <span className={r.best >= CHECK_PASS ? "test-good" : "test-try"}>Best {r.best}%, last {r.last}%</span>}
                </div>
                <button className="btn btn-quiet" aria-label={`Check ${t}`} onClick={() => onCheck(t)}>
                  Check
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Timer({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const [now, setNow] = useState(Date.now);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      if (Date.now() >= endsAt) {
        clearInterval(t);
        end.current();
      }
    };
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [endsAt]);
  const left = endsAt - now;
  return (
    <span className={`test-timer${left < 60_000 ? " test-try" : ""}`} role="timer" aria-label="Time left">
      {clock(left)}
    </span>
  );
}

function Result({ mark, pass, selfMarked, onBack }: { mark: Mark; pass: number | null; selfMarked: boolean; onBack: () => void }) {
  return (
    <div className="test-result" role="status">
      <p className="score">
        <strong>{pass === null ? `${mark.percent} points` : `${mark.percent}%`}</strong>
        <span>{pass === null ? "out of 100." : mark.percent >= pass ? "Passed." : `Not yet. You need ${pass}%.`}</span>
      </p>
      <p className="note">
        {selfMarked ? `You ticked ${mark.correct} of ${mark.total}.` : `${mark.correct} of ${mark.total} right. Your answers are below.`}
      </p>
      <button className="btn btn-seal" onClick={onBack}>
        Back to tests
      </button>
    </div>
  );
}

type Change = (next: Partial<Attempt>) => void;
type Voiced = Pick<ModuleProps, "lang" | "voice">;

function Paper({ lang, voice, attempt, change, onFinish }: Voiced & { attempt: Attempt; change: Change; onFinish: () => void }) {
  const { groups, answers, page } = attempt;
  const group = groups[page];
  const last = page === groups.length - 1;
  const total = groups.reduce((n, g) => n + g.questions.length, 0);
  const blank = total - Object.keys(answers).length;
  const first = groups.slice(0, page).reduce((n, g) => n + g.questions.length, 0) + 1;
  const to = first + group.questions.length - 1;

  return (
    <>
      <progress className="test-progress" value={to} max={total} aria-label="Progress through the test" />
      <GroupView
        key={group.id}
        {...{ lang, voice, group, answers }}
        first={first}
        plays={attempt.plays[group.id] ?? 0}
        onPlay={() => change({ plays: { ...attempt.plays, [group.id]: (attempt.plays[group.id] ?? 0) + 1 } })}
        onAnswer={(id, i) => change({ answers: { ...answers, [id]: i } })}
      />
      {last && blank > 0 && (
        <p className="note">
          {blank} {blank === 1 ? "question has" : "questions have"} no answer yet. Blank answers count as wrong.
        </p>
      )}
      <div className="nav-row">
        <button className="btn btn-quiet" disabled={page === 0} onClick={() => change({ page: page - 1 })}>
          Previous
        </button>
        <span className="note test-count">{first === to ? `${first} of ${total}` : `${first}–${to} of ${total}`}</span>
        <button className="btn btn-seal" onClick={() => (last ? onFinish() : change({ page: page + 1 }))}>
          {last ? "Finish" : "Next"}
        </button>
      </div>
    </>
  );
}

function GroupView({
  lang,
  voice,
  group,
  answers,
  first,
  plays = 0,
  onPlay,
  onAnswer,
  review,
}: Voiced & {
  group: LiveGroup;
  answers: Record<string, number>;
  /** Number of the first question; left out in the review. */
  first?: number;
  plays?: number;
  onPlay?: () => void;
  onAnswer?: (id: string, option: number) => void;
  review?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const speakers = useMemo(() => [...new Set(group.audio?.map((l) => l.speaker))], [group]);

  async function play() {
    if (!group.audio || playing) return;
    setPlaying(true);
    onPlay?.();
    for (const l of group.audio) {
      if (!alive.current) return;
      await say(lang, voice, l.text, { pitch: speakers.indexOf(l.speaker) % 2 ? 1.35 : 1 });
      await new Promise((r) => setTimeout(r, 350));
    }
    if (alive.current) setPlaying(false);
  }

  const left = MAX_PLAYS - plays;
  // Topic checks have English meanings as options; exam options are in the language being tested.
  const latin = (s: string) => lang.code !== "tr" && /^[\x00-\x7F]*$/.test(s);
  const textLang = (s: string) => (latin(s) ? undefined : lang.bcp47);

  return (
    <div>
      <p className="test-prompt">{group.prompt}</p>
      {group.audio && (
        <div className="controls controls-left">
          <button className="btn" onClick={play} disabled={playing || (!review && left <= 0)}>
            <SpeakerIcon /> {playing ? "Playing" : "Play"}
          </button>
          {!review && <span className="note test-plays">{left > 0 ? `${left} ${left === 1 ? "play" : "plays"} left` : "No plays left"}</span>}
        </div>
      )}
      {group.text && (
        <p className="test-text" lang={lang.bcp47}>
          {group.text}
        </p>
      )}
      {review && group.audio && (
        <p className="test-text" lang={lang.bcp47}>
          {group.audio.map((l) => (l.speaker ? `${l.speaker}: ${l.text}` : l.text)).join("\n")}
        </p>
      )}
      {group.questions.map((q, i) => (
        <QuestionView
          key={q.id}
          q={q}
          number={first === undefined ? undefined : first + i}
          picked={answers[q.id]}
          review={review}
          langOf={textLang}
          onPick={(o) => onAnswer?.(q.id, o)}
        />
      ))}
    </div>
  );
}

function QuestionView({
  q,
  number,
  picked,
  review,
  langOf,
  onPick,
}: {
  q: LiveQuestion;
  number?: number;
  picked: number | undefined;
  review?: boolean;
  langOf: (s: string) => string | undefined;
  onPick: (option: number) => void;
}) {
  return (
    <fieldset className="question">
      <legend>
        {number !== undefined && `Question ${number}`}
        {number !== undefined && q.q && ". "}
        {q.q && <span lang={langOf(q.q)}>{q.q}</span>}
        {number === undefined && !q.q && "Your answer"}
      </legend>
      {q.options.map((o, i) => (
        <label key={i} className={`answer ${review ? (i === q.answer ? "right" : i === picked ? "wrong" : "") : ""}`}>
          <input type="radio" name={q.id} checked={picked === i} disabled={review} onChange={() => onPick(i)} />
          <span lang={langOf(o)}>{o}</span>
          {review && i === picked && i !== q.answer && <span className="test-tag">your answer</span>}
          {review && i === q.answer && <span className="test-tag">correct</span>}
        </label>
      ))}
      {review && picked === undefined && <p className="note">You left this blank.</p>}
      {review && q.why && <p className="note">{q.why}</p>}
    </fieldset>
  );
}

interface SelfMarkedProps {
  attempt: Attempt;
  change: Change;
  onFinish: () => void;
  onMarked: () => void;
}

function Tick({ attempt, change, i, children }: Pick<SelfMarkedProps, "attempt" | "change"> & { i: number; children: string }) {
  return (
    <label className="answer">
      <input
        type="checkbox"
        checked={!!attempt.ticks[i]}
        disabled={attempt.stage === "done"}
        onChange={(e) => {
          const ticks = attempt.ticks.slice();
          ticks[i] = e.target.checked;
          change({ ticks });
        }}
      />
      {children}
    </label>
  );
}

function Writing({ lang, section, attempt, change, onFinish, onMarked }: SelfMarkedProps & { lang: ModuleProps["lang"]; section: WritingSection }) {
  const count = countText(attempt.text);
  const answering = attempt.stage === "answer";
  return (
    <>
      <p className="test-prompt">{section.task}</p>
      {section.source && (
        <p className="test-text" lang={lang.bcp47}>
          {section.source}
        </p>
      )}
      <ul className="test-points">
        {section.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <textarea
        className="test-write"
        lang={lang.bcp47}
        rows={10}
        aria-label="Your text"
        spellCheck={false}
        autoCorrect="off"
        readOnly={!answering}
        value={attempt.text}
        onChange={(e) => change({ text: e.target.value })}
      />
      <p className="note">
        {count.sentences} of {section.minSentences} sentences, {count.questions} of {section.minQuestions} questions. The app only counts; it doesn't check your {lang.name}.
      </p>
      {answering ? (
        <div className="nav-row test-end">
          <button className="btn btn-seal" onClick={onFinish}>
            Finish and mark
          </button>
        </div>
      ) : (
        <>
          <h3>Sample answer</h3>
          <p className="test-text" lang={lang.bcp47}>
            {section.sample}
          </p>
          <h3>Mark your text</h3>
          <p className="note">Compare it with the sample and tick what is true.</p>
          {section.checklist.map((c, i) => (
            <Tick key={c.text} {...{ attempt, change, i }}>
              {c.text}
            </Tick>
          ))}
          {attempt.stage === "mark" && (
            <div className="nav-row test-end">
              <button className="btn btn-seal" onClick={onMarked}>
                Save my mark
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function Speaking({ lang, voice, section, attempt, change, onFinish, onMarked }: SelfMarkedProps & Voiced & { section: SpeakingSection }) {
  const [clips, setClips] = useState<Record<string, string>>({});
  const [rec, setRec] = useState<{ id: string; r: Recording } | null>(null);
  const [micError, setMicError] = useState(false);
  const live = useRef<Recording | null>(null);
  const urls = useRef<string[]>([]);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      live.current?.stop();
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  async function stopRec() {
    const r = live.current;
    const id = rec?.id;
    if (!r || !id) return;
    live.current = null;
    setRec(null);
    const url = await r.stop();
    if (!url) return;
    urls.current.push(url);
    if (alive.current) setClips((c) => ({ ...c, [id]: url }));
  }

  async function record(id: string) {
    stopSpeaking();
    const r = await startRecording();
    if (!r) return setMicError(true);
    if (!alive.current) return void r.stop();
    setMicError(false);
    live.current = r;
    setRec({ id, r });
  }

  // When time runs out mid-recording, keep what was said.
  useEffect(() => {
    if (attempt.stage !== "answer") stopRec();
  }, [attempt.stage]);

  const answering = attempt.stage === "answer";
  const { page } = attempt;
  const last = page === section.tasks.length - 1;
  const shown = answering ? [section.tasks[page]] : section.tasks;

  return (
    <>
      {answering && <progress className="test-progress" value={page + 1} max={section.tasks.length} aria-label="Progress through the test" />}
      {attempt.stage === "mark" && <p className="note">Compare each answer with the sample. Tick it if you said it clearly and got the point across.</p>}
      {shown.map((t) => {
        const i = section.tasks.indexOf(t);
        return (
          <div key={t.id} className={answering ? "" : "test-review"}>
            <p className="test-prompt">
              {i + 1}. {t.prompt}
            </p>
            {t.source && (
              <p className="test-text" lang={lang.bcp47}>
                {t.source}
              </p>
            )}
            {t.cue && (
              <div className="controls controls-left">
                <button className="btn" disabled={!!rec} onClick={() => say(lang, voice, t.cue!)}>
                  <SpeakerIcon /> Play the question
                </button>
              </div>
            )}
            {answering &&
              (selfRecordingSupported && !micError ? (
                <div className="controls controls-left">
                  {rec ? (
                    <button className="btn btn-seal recording" onClick={stopRec}>
                      <span className="pulse" /> Stop
                    </button>
                  ) : (
                    <button className="btn btn-seal" onClick={() => record(t.id)}>
                      <MicIcon /> {clips[t.id] ? "Record again" : "Record your answer"}
                    </button>
                  )}
                </div>
              ) : (
                <p className="note">
                  {micError ? "The microphone isn't available. " : ""}Say your answer aloud, then go on. You'll compare it with a sample at the end.
                </p>
              ))}
            {clips[t.id] && <audio controls src={clips[t.id]} aria-label={`Your answer to task ${i + 1}`} />}
            {!answering && (
              <>
                {t.cue && (
                  <p className="test-text" lang={lang.bcp47}>
                    {t.cue}
                  </p>
                )}
                <p className="note">Sample answer</p>
                <p className="test-text" lang={lang.bcp47}>
                  {t.sample}
                </p>
                <Tick {...{ attempt, change, i }}>I could do this.</Tick>
              </>
            )}
          </div>
        );
      })}
      {answering && (
        <div className="nav-row">
          <button className="btn btn-quiet" disabled={page === 0 || !!rec} onClick={() => change({ page: page - 1 })}>
            Previous
          </button>
          <span className="note test-count">
            {page + 1} of {section.tasks.length}
          </span>
          <button className="btn btn-seal" disabled={!!rec} onClick={() => (last ? onFinish() : change({ page: page + 1 }))}>
            {last ? "Finish and mark" : "Next"}
          </button>
        </div>
      )}
      {attempt.stage === "mark" && (
        <div className="nav-row test-end">
          <button className="btn btn-seal" onClick={onMarked}>
            Save my mark
          </button>
        </div>
      )}
    </>
  );
}
