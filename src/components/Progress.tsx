import { levelsOf, type Language } from "../data/types";
import { streak, type LangProgress } from "../lib/progress";
import { testFor } from "../data/tests";
import { CHECK_PASS, overall, themesOf } from "../lib/tests";
import { describeDay, dueCount, nextDue } from "../lib/review";

export function ProgressView({ lang, progress, onReset }: { lang: Language; progress: LangProgress; onReset: () => void }) {
  const scores = lang.phrases.map((p) => progress.speak[p.id]);
  const tried = scores.filter((s) => s !== undefined).length;
  const clear = scores.filter((s) => (s ?? 0) >= 85).length;
  const dialoguesDone = lang.dialogues.filter((d) => progress.dialogues[d.id] === d.questions.length).length;
  const pct = (c: number, t: number) => (t ? `${Math.round((c / t) * 100)}%` : "—");

  const due = dueCount(lang, progress);
  const upcoming = nextDue(lang, progress);
  const scheduled = Object.keys(progress.review).length;

  const themes = themesOf(lang);
  const tests = levelsOf(lang).flatMap((l) => testFor(lang.code, l) ?? []);

  const rows: [string, string, string][] = [
    [
      "Review",
      `${due} due`,
      due === 0 && upcoming
        ? `next ${describeDay(upcoming.day)}; ${scheduled} phrases on the schedule`
        : `${scheduled} phrases on the schedule`,
    ],
    ["Speaking", `${clear} of ${lang.phrases.length}`, `phrases said clearly (85% or more); ${tried} tried`],
    ["Listening", pct(progress.listen.correct, progress.listen.total), `of ${progress.listen.total} phrases understood`],
    ["Comprehension", `${dialoguesDone} of ${lang.dialogues.length}`, "conversations fully understood"],
    [lang.script, pct(progress.letters.correct, progress.letters.total), `of ${progress.letters.total} ${lang.roots ? "roots" : "sounds"} recognised`],
    ...(lang.roots ? [] : [["Writing", pct(progress.writing.correct, progress.writing.total), `of ${progress.writing.total} letters and words written well`] as [string, string, string]]),
    [
      "Tests",
      `${themes.filter((t) => (progress.checks[t]?.best ?? 0) >= CHECK_PASS).length} of ${themes.length}`,
      ["topic checks passed.", ...tests.map((t) => `${t.title}: ${overall(t, progress.tests).text}`)].join(" "),
    ],
    ["Streak", `${streak(progress.days)} ${streak(progress.days) === 1 ? "day" : "days"}`, `${progress.days.length} days practised in total`],
  ];

  return (
    <div className="module module-narrow">
      <section className="stage stage-left">
        <dl className="stats">
          {rows.map(([k, v, d]) => (
            <div key={k} className="stat">
              <dt>{k}</dt>
              <dd>
                <strong>{v}</strong> <span>{d}</span>
              </dd>
            </div>
          ))}
        </dl>
        <h2>Phrases</h2>
        <ul className="heat" aria-label="Speaking score per phrase">
          {lang.phrases.map((p, i) => {
            const s = scores[i];
            return (
              <li
                key={p.id}
                title={`${p.text} — ${s === undefined ? "not tried" : `${s}%`}`}
                className={s === undefined ? "" : s >= 85 ? "good" : "try"}
                lang={lang.bcp47}
              >
                {p.text}
              </li>
            );
          })}
        </ul>
        <p className="note">Progress is saved in this browser only.</p>
        <button
          className="btn btn-quiet"
          onClick={() => {
            if (window.confirm(`Clear all ${lang.name} progress in this browser?`)) onReset();
          }}
        >
          Clear {lang.name} progress
        </button>
      </section>
    </div>
  );
}
