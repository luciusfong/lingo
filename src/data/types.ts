export type LangCode =
  | "ko" | "ru" | "tr" | "ar" | "bn" | "bo" | "de" | "el" | "es" | "fr" | "hi" | "hu" | "la" | "th" | "tl";

export const LEVELS = ["A1", "A2"] as const;
export type Level = (typeof LEVELS)[number];

export interface Phrase {
  id: string;
  /** A1 if left out. */
  level?: Level;
  text: string;
  roman: string;
  meaning: string;
  /** Short usage hint shown under the meaning. */
  note?: string;
  theme: string;
}

export interface Letter {
  char: string;
  sound: string;
  /** Syllable or word that demonstrates the sound; this is what gets spoken. */
  example: string;
  exampleMeaning?: string;
  group: string;
}

export interface Line {
  speaker: string;
  text: string;
  meaning: string;
}

export interface Question {
  q: string;
  options: string[];
  answer: number;
}

export interface Dialogue {
  id: string;
  /** A1 if left out. */
  level?: Level;
  title: string;
  setting: string;
  lines: Line[];
  questions: Question[];
}

export interface Language {
  code: LangCode;
  name: string;
  native: string;
  /** BCP-47 tag used for speech synthesis and recognition. */
  bcp47: string;
  script: string;
  phrases: Phrase[];
  letters: Letter[];
  dialogues: Dialogue[];
  /** No device or browser can speak or recognise this language, so it is practised by reading and self-marking. */
  noSpeech?: boolean;
  /** The letters are word roots: `char` is the root, `sound` its meaning, `example` an English word built on it. */
  roots?: boolean;
  /** Tag of a language whose voice reads this one acceptably when it has no voice of its own. */
  fallbackVoice?: string;
  /** Where to install a voice if the device has none. */
  voiceHelp: string;
}

/** The levels a course has lessons for, easiest first. */
export function levelsOf(lang: Language): Level[] {
  return LEVELS.filter((l) => lang.phrases.some((p) => (p.level ?? "A1") === l));
}

/** The course with only one level's phrases and conversations. */
export function atLevel(lang: Language, level: Level): Language {
  const here = (x: { level?: Level }) => (x.level ?? "A1") === level;
  return { ...lang, phrases: lang.phrases.filter(here), dialogues: lang.dialogues.filter(here) };
}
