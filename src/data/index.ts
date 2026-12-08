import { korean } from "./korean";
import { russian } from "./russian";
import type { Language, LangCode } from "./types";

export const languages: Record<LangCode, Language> = { ko: korean, ru: russian };
export const languageList: Language[] = [korean, russian];
export * from "./types";
