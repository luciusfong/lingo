// Practice tests modelled on official exams. Questions are original, not taken from past papers.

/** What a question tests. Missed skills feed the "Study next" list. */
export interface Skill {
  label: string;
  /** One line on what to go over. */
  hint: string;
}

export interface TestQuestion {
  id: string;
  skill: string;
  /** Left out when the group's text already is the question (a gap to fill). */
  q?: string;
  /** The correct answer comes first here; options are shuffled when a test starts. */
  options: string[];
  /** Shown after marking. */
  why?: string;
}

export interface TestGroup {
  id: string;
  /** Instruction in English. */
  prompt: string;
  text?: string;
  /** Spoken lines. Shown as a transcript only after marking. */
  audio?: { speaker: string; text: string }[];
  questions: TestQuestion[];
}

interface SectionBase {
  id: string;
  title: string;
  minutes: number;
}

export interface ChoiceSection extends SectionBase {
  kind: "choice";
  groups: TestGroup[];
  /** Pick this many groups per attempt, spread evenly over the skills. */
  draw?: number;
}

export interface WritingSection extends SectionBase {
  kind: "writing";
  task: string;
  /** A text to read first and retell. */
  source?: string;
  points: string[];
  minSentences: number;
  minQuestions: number;
  sample: string;
  checklist: { skill: string; text: string }[];
}

export interface SpeakingTask {
  id: string;
  skill: string;
  prompt: string;
  /** A line to reply to, played aloud. */
  cue?: string;
  /** A text to read first and retell. */
  source?: string;
  sample: string;
}

export interface SpeakingSection extends SectionBase {
  kind: "speaking";
  tasks: SpeakingTask[];
}

export type TestSection = ChoiceSection | WritingSection | SpeakingSection;

export type Scoring =
  /** Every section must reach the pass mark, in per cent. */
  | { kind: "each"; pass: number }
  /** Sections are worth 100 points each and the total decides the level. */
  | { kind: "total"; levels: { name: string; from: number }[] };

export interface LevelTest {
  title: string;
  /** How the practice test differs from the official exam. */
  compare: string[];
  scoring: Scoring;
  skills: Record<string, Skill>;
  sections: TestSection[];
}

/** Shorthand for a question: options are separated by "|", correct one first. */
export function ask(id: string, skill: string, q: string | undefined, options: string, why?: string): TestQuestion {
  return { id, skill, q, options: options.split("|"), why };
}
