import type { LangCode } from "../types";
import type { LevelTest } from "./types";
import { koreanTest } from "./korean";
import { russianTest } from "./russian";
import { turkishTest } from "./turkish";

/** Practice tests for the languages that have one; the others offer topic checks only. */
export const levelTests: Record<"ko" | "ru" | "tr", LevelTest> & Partial<Record<LangCode, LevelTest>> = { ko: koreanTest, ru: russianTest, tr: turkishTest };
export * from "./types";
