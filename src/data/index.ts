import { korean } from "./korean";
import { russian } from "./russian";
import { turkish } from "./turkish";
import type { Language, LangCode } from "./types";

export const languages: Record<LangCode, Language> = { ko: korean, ru: russian, tr: turkish };
export const languageList: Language[] = [korean, russian, turkish];
export * from "./types";
