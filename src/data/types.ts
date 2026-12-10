export type LangCode = "ko" | "ru" | "tr";

export interface Phrase {
  id: string;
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
  /** Where to install a voice if the device has none. */
  voiceHelp: string;
}
