import { arabic } from "./arabic";
import { bengali } from "./bengali";
import { french } from "./french";
import { german } from "./german";
import { greek } from "./greek";
import { hindi } from "./hindi";
import { hungarian } from "./hungarian";
import { korean } from "./korean";
import { latin } from "./latin";
import { russian } from "./russian";
import { spanish } from "./spanish";
import { tagalog } from "./tagalog";
import { thai } from "./thai";
import { tibetan } from "./tibetan";
import { turkish } from "./turkish";
import type { Language, LangCode } from "./types";

export const languages: Record<LangCode, Language> = {
  ar: arabic,
  bn: bengali,
  fr: french,
  de: german,
  el: greek,
  hi: hindi,
  hu: hungarian,
  ko: korean,
  la: latin,
  ru: russian,
  es: spanish,
  tl: tagalog,
  th: thai,
  bo: tibetan,
  tr: turkish,
};
/** Every language, in the order of the course menu (alphabetical). */
export const languageList: Language[] = Object.values(languages);
export * from "./types";
