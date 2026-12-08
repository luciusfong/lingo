import { useMemo, useState } from "react";
import { bass, chuck, click, hat, kick, pluck, snare, strum } from "../audio";
import { bassStrings, chord, chordMidis } from "../data/chords";
import { EASY_SWAPS, SONGS, songChords, type Feel, type Song } from "../data/songs";
import { usePracticeClock, useSequencer } from "../hooks";
import { addSeconds, type GuitarProps } from "../progress";
import { STANDARD, pcFromName } from "../theory";
import { BeatDots, ChordDiagram, PlayButton, Tempo } from "./shared";

const FEEL: Record<Feel, { beats: number; spb: number; label: string }> = {
  straight: { beats: 4, spb: 2, label: "4/4" },
  waltz: { beats: 3, spb: 2, label: "3/4" },
  sixeight: { beats: 2, spb: 3, label: "6/8" },
  shuffle: { beats: 4, spb: 3, label: "4/4 shuffle" },
};

/** Bass register: E2 up to D#3. */
function bassNote(pc: number, offset = 0) {
  let m = 40 + ((pc - 4 + 12) % 12) + offset;
  while (m >= 53) m -= 12;
  return m;
}

const BOOGIE = [0, 4, 7, 9, 10, 9, 7, 4];
const FOLK = "D-DU-UDU";
const WALTZ = "D-DUDU";
const ARP: (string | number)[] = ["B", 3, 4, 5, 4, 3];

export function chordAt(bar: string, i: number, perBar: number): string {
  const parts = bar.split(" ");
  return parts[Math.min(parts.length - 1, Math.floor((i / perBar) * parts.length))];
}

interface Mix {
  drums: boolean;
  bass: boolean;
  guitar: boolean;
  click: boolean;
}

export function PlayAlong({ progress, update }: GuitarProps) {
  const [song, setSong] = useState<Song | null>(null);
  if (!song)
    return (
      <div className="module module-narrow">
        <section className="stage stage-left">
          <p className="note">
            Backing tracks with drums, bass and a guitar part, all played by the app. Turn the guitar part off and play it yourself. Songs
            are traditional or public domain; the loops are common practice progressions.
          </p>
          <ul className="song-list">
            {SONGS.map((s) => (
              <li key={s.id}>
                <button className="song-item" onClick={() => setSong(s)}>
                  <span className="song-title">{s.title}</span>
                  <span className="song-meta">
                    {s.origin} · {FEEL[s.feel].label} · {songChords(s).join(" ")}
                  </span>
                  <span className={`song-level l${s.level}`}>{["", "Easy", "Medium", "Harder"][s.level]}</span>
                  {progress.songs[s.id] ? <span className="song-done">Played {progress.songs[s.id]}×</span> : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="note">
            Want a particular song? The chords for most songs are easy to find; tell me which ones and they can be added as a chord chart
            here (the app plays its own backing, it doesn't use recordings).
          </p>
        </section>
      </div>
    );
  return <Track key={song.id} song={song} back={() => setSong(null)} update={update} progress={progress} />;
}

function Track({ song, back, update }: GuitarProps & { song: Song; back: () => void }) {
  const feel = FEEL[song.feel];
  const perBar = feel.beats * feel.spb;
  const [bpm, setBpm] = useState(song.bpm);
  const [mix, setMix] = useState<Mix>({ drums: true, bass: true, guitar: true, click: false });
  const [easy, setEasy] = useState(true);
  const [loop, setLoop] = useState(true);
  const bars = useMemo(
    () =>
      song.bars.map((b) =>
        b
          .split(" ")
          .map((c) => (easy && EASY_SWAPS[c] ? EASY_SWAPS[c] : c))
          .join(" "),
      ),
    [song, easy],
  );
  const total = bars.length * perBar;
  const countIn = perBar;

  const seq = useSequencer({
    bpm,
    stepsPerBeat: feel.spb,
    onStep: (step, time) => {
      const onBeat = step % feel.spb === 0;
      if (step < countIn) {
        if (onBeat) click(time, step === 0);
        return;
      }
      const raw = step - countIn;
      if (!loop && raw >= total) return;
      const s = raw % total;
      const b = Math.floor(s / perBar);
      const i = s % perBar;
      const name = chordAt(bars[b], i, perBar);
      const ch = chord(name);
      const rootPc = pcFromName(ch.root);
      const beatLen = 60 / bpm;
      const pos = i % feel.spb;
      const beat = Math.floor(i / feel.spb);
      const changed = i === 0 || chordAt(bars[b], i - 1, perBar) !== name;

      if (mix.click && onBeat) click(time, i === 0, 0.3);

      if (song.feel === "straight") {
        if (mix.drums) {
          if (i === 0 || i === 4 || i === 5) kick(time, i === 5 ? 0.5 : 0.85);
          if (i === 2 || i === 6) snare(time);
          hat(time, pos === 0 ? 0.14 : 0.08);
        }
        if (mix.bass) {
          if (i === 0 || (changed && pos === 0)) bass(bassNote(rootPc), time, beatLen * 1.4);
          else if (i === 4) bass(bassNote(rootPc, 7), time, beatLen * 1.2);
          else if (i === 6) bass(bassNote(rootPc), time, beatLen * 0.9);
        }
        if (mix.guitar) strumStroke(FOLK[i], chordMidis(ch), time);
      } else if (song.feel === "waltz") {
        if (mix.drums) {
          if (i === 0) kick(time);
          if (i === 2 || i === 4) snare(time, 0.16);
          if (pos === 0) hat(time, 0.12);
        }
        if (mix.bass) {
          if (i === 0 || (changed && pos === 0)) bass(bassNote(rootPc), time, beatLen * 1.6);
        }
        if (mix.guitar) strumStroke(WALTZ[i], chordMidis(ch), time);
      } else if (song.feel === "sixeight") {
        if (mix.drums) {
          if (i === 0) kick(time);
          if (i === 3) snare(time, 0.22);
          hat(time, pos === 0 ? 0.11 : 0.06);
        }
        if (mix.bass) {
          if (i === 0) bass(bassNote(rootPc), time, beatLen * 1.5);
          if (i === 3) bass(bassNote(rootPc, 7), time, beatLen * 1.2);
        }
        if (mix.guitar) {
          const t = ARP[i];
          const { root } = bassStrings(ch);
          const string = t === "B" ? root : (t as number);
          const fret = ch.frets[string];
          if (fret >= 0) pluck(STANDARD[string] + fret, time, { gain: 0.45, dur: beatLen * 1.5 });
        }
      } else {
        // Shuffle: triplet grid, play on the first and third of each triplet.
        if (pos === 1) return;
        const half = beat * 2 + (pos === 2 ? 1 : 0);
        if (mix.drums) {
          if (pos === 0 && (beat === 0 || beat === 2)) kick(time);
          if (pos === 0 && (beat === 1 || beat === 3)) snare(time);
          hat(time, pos === 0 ? 0.13 : 0.08);
        }
        if (mix.bass) bass(bassNote(rootPc, BOOGIE[half]), time, beatLen * 0.6, 0.55);
        if (mix.guitar && pos === 0 && (beat === 1 || beat === 3)) strum(chordMidis(ch), time, { gain: 0.26, dur: 0.18 });
      }
    },
    onVisual: (step) => {
      const raw = step - countIn;
      if (raw > 0 && raw % total === 0) update((p) => ({ ...p, songs: { ...p.songs, [song.id]: (p.songs[song.id] ?? 0) + 1 } }));
      if (!loop && raw >= total) seq.stop();
    },
  });
  usePracticeClock(seq.playing, (s) => update((p) => addSeconds(p, "playalong", s)));

  const raw = seq.step - countIn;
  const s = raw >= 0 ? raw % total : -1;
  const bar = s >= 0 ? Math.floor(s / perBar) : 0;
  const i = s >= 0 ? s % perBar : 0;
  const cur = chordAt(bars[bar], i, perBar);
  // Next chord: first different chord after now.
  let next = cur;
  for (let k = 1; k <= total && next === cur; k++) {
    const t = (Math.max(0, s) + k) % total;
    next = chordAt(bars[Math.floor(t / perBar)], t % perBar, perBar);
  }
  const beat = s >= 0 ? Math.floor(i / feel.spb) : seq.playing ? Math.floor(seq.step / feel.spb) : -1;

  return (
    <div className="module">
      <section className="stage">
        <div className="stage-meta">
          <button
            className="link-btn"
            onClick={() => {
              seq.stop();
              back();
            }}
          >
            ← All tracks
          </button>
          <span>
            {song.title} · {feel.label}
          </span>
        </div>
        <div className="pair-row">
          <div className="pair-chord now">
            <ChordDiagram chord={chord(cur)} size={1.6} />
          </div>
          <div className="pair-chord next">
            <span className="next-label">Next</span>
            <ChordDiagram chord={chord(next)} size={0.9} />
          </div>
        </div>
        <BeatDots beats={feel.beats} current={beat} />
        <p className="note">
          {seq.playing && raw < 0 ? "Count in…" : seq.playing ? `Bar ${bar + 1} of ${bars.length}` : (song.note ?? " ")}
        </p>
        <Tempo bpm={bpm} setBpm={setBpm} min={40} max={180} />
        <div className="controls">
          <PlayButton playing={seq.playing} onClick={seq.playing ? seq.stop : seq.start}>
            Play
          </PlayButton>
        </div>
        <div className="mixer">
          {(Object.keys(mix) as (keyof Mix)[]).map((k) => (
            <label key={k} className="toggle">
              <input type="checkbox" checked={mix[k]} onChange={(e) => setMix((m) => ({ ...m, [k]: e.target.checked }))} />
              {{ drums: "Drums", bass: "Bass", guitar: "Guitar part", click: "Click" }[k]}
            </label>
          ))}
          <label className="toggle">
            <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Loop
          </label>
          {song.bars.some((b) => b.split(" ").some((c) => EASY_SWAPS[c])) && (
            <label className="toggle">
              <input type="checkbox" checked={easy} onChange={(e) => setEasy(e.target.checked)} /> Easy F (Fmaj7)
            </label>
          )}
        </div>
      </section>
      <aside className="stage stage-left">
        <h3 className="sub-h">Chart</h3>
        <ol className="chart" style={{ gridTemplateColumns: `repeat(4, 1fr)` }}>
          {bars.map((b, k) => (
            <li key={k} className={seq.playing && s >= 0 && k === bar ? "now" : undefined}>
              {b}
            </li>
          ))}
        </ol>
        <h3 className="sub-h">Chords</h3>
        <div className="chord-strip">
          {[...new Set(bars.flatMap((b) => b.split(" ")))].map((c) => (
            <ChordDiagram key={c} chord={chord(c)} size={0.7} />
          ))}
        </div>
      </aside>
    </div>
  );
}

function strumStroke(k: string | undefined, notes: number[], time: number) {
  if (k === "D") strum(notes, time, { gain: 0.24 });
  else if (k === "U") strum(notes.slice(-4), time, { gain: 0.18, up: true });
  else if (k === "x") chuck(time, 0.25);
}
