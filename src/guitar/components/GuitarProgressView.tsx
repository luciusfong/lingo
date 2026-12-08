import { streak } from "../../lib/progress";
import { SONGS } from "../data/songs";
import { MELODIES } from "../data/melodies";
import { STRUM_PATTERNS } from "../data/patterns";
import type { GuitarProgress, GuitarTool } from "../progress";
import { pct } from "./shared";

const TOOL_NAMES: Record<GuitarTool, string> = {
  tuner: "Tuner",
  metronome: "Metronome",
  chords: "Chords",
  changes: "Chord changes",
  strum: "Strumming",
  fingerstyle: "Fingerstyle",
  notes: "Notes",
  tab: "Tab",
  ear: "Ear",
  playalong: "Play along",
};

function mins(s: number) {
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function GuitarProgressView({ progress, onReset }: { progress: GuitarProgress; onReset: () => void }) {
  const total = Object.values(progress.seconds).reduce((a, b) => a + (b ?? 0), 0);
  const earAll = Object.values(progress.ear).reduce((a, t) => ({ correct: a.correct + t.correct, total: a.total + t.total }), {
    correct: 0,
    total: 0,
  });
  const changes = Object.entries(progress.changes).sort((a, b) => b[1] - a[1]);
  const tabsDone = MELODIES.filter((m) => progress.tabs[m.id]).length;
  const songsDone = SONGS.filter((s) => progress.songs[s.id]).length;
  const strum = STRUM_PATTERNS.filter((p) => progress.strumBpm[p.id]);

  const rows: [string, string, string][] = [
    [
      "Practice time",
      mins(total),
      Object.entries(progress.seconds)
        .filter(([, s]) => (s ?? 0) >= 30)
        .map(([k, s]) => `${TOOL_NAMES[k as GuitarTool]} ${mins(s ?? 0)}`)
        .join(", ") || "time counts while sound or the mic is on",
    ],
    [
      "Chord changes",
      changes.length ? `${changes[0][1]}/min` : "—",
      changes.length
        ? changes
            .slice(0, 5)
            .map(([k, v]) => `${k} ${v}`)
            .join(", ")
        : "best one-minute counts per pair",
    ],
    [
      "Strumming",
      strum.length ? `${strum.length} patterns` : "—",
      strum.map((p) => `${p.name} at ${progress.strumBpm[p.id]} bpm`).join(", ") || "play a full minute at one tempo",
    ],
    ["Notes", pct(progress.notes), `of ${progress.notes.total} fretboard notes right`],
    ["Tab", `${tabsDone} of ${MELODIES.length}`, "melodies played through with the mic following"],
    ["Ear", pct(earAll), `of ${earAll.total} answers right`],
    ["Play along", `${songsDone} of ${SONGS.length}`, "backing tracks played to the end"],
    [
      "Streak",
      `${streak(progress.days)} ${streak(progress.days) === 1 ? "day" : "days"}`,
      `${progress.days.length} days practised in total`,
    ],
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
        <button
          className="btn btn-quiet"
          onClick={() => {
            if (window.confirm("Reset all guitar progress?")) onReset();
          }}
        >
          Reset guitar progress
        </button>
      </section>
    </div>
  );
}
