import type { LangCode } from "../types";
import type { LevelTest } from "./types";
import { koreanTest } from "./korean";
import { russianTest } from "./russian";
import { turkishTest } from "./turkish";

export const levelTests: Record<LangCode, LevelTest> = { ko: koreanTest, ru: russianTest, tr: turkishTest };
export * from "./types";
