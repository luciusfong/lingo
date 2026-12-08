import { Tuner } from "./components/Tuner";
import { Metronome } from "./components/Metronome";
import { Chords } from "./components/Chords";
import { Changes } from "./components/Changes";
import { Strum } from "./components/Strum";
import { Fingerstyle } from "./components/Fingerstyle";
import { Notes } from "./components/Notes";
import { TabReading } from "./components/TabReading";
import { Ear } from "./components/Ear";
import { PlayAlong } from "./components/PlayAlong";
import { GuitarProgressView } from "./components/GuitarProgressView";
import { useGuitarProgress } from "./progress";
import "./guitar.css";

export const GUITAR_TABS = {
  tuner: "Tuner",
  metronome: "Metronome",
  chords: "Chords",
  changes: "Changes",
  strum: "Strum",
  fingerstyle: "Fingerstyle",
  notes: "Notes",
  tab: "Tab",
  ear: "Ear",
  playalong: "Play along",
  progress: "Progress",
} as const;

export type GuitarTab = keyof typeof GUITAR_TABS;

export function isGuitarTab(t: string | undefined): t is GuitarTab {
  return !!t && t in GUITAR_TABS;
}

export function GuitarCourse({ tab, go }: { tab: GuitarTab; go: (t: GuitarTab) => void }) {
  const { progress, update, reset } = useGuitarProgress();
  const props = { progress, update };
  return (
    <>
      <nav className="tabs" aria-label="Guitar practice">
        {(Object.keys(GUITAR_TABS) as GuitarTab[]).map((t) => (
          <a
            key={t}
            href={`#/gt/${t}`}
            className="tab"
            aria-current={t === tab ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              go(t);
            }}
          >
            {GUITAR_TABS[t]}
          </a>
        ))}
      </nav>
      <main>
        {tab === "tuner" && <Tuner {...props} />}
        {tab === "metronome" && <Metronome {...props} />}
        {tab === "chords" && <Chords {...props} />}
        {tab === "changes" && <Changes {...props} />}
        {tab === "strum" && <Strum {...props} />}
        {tab === "fingerstyle" && <Fingerstyle {...props} />}
        {tab === "notes" && <Notes {...props} />}
        {tab === "tab" && <TabReading {...props} />}
        {tab === "ear" && <Ear {...props} />}
        {tab === "playalong" && <PlayAlong {...props} />}
        {tab === "progress" && <GuitarProgressView progress={progress} onReset={reset} />}
      </main>
    </>
  );
}
