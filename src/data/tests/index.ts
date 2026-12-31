import type { LangCode, Level } from "../types";
import type { LevelTest } from "./types";
import { koreanTest } from "./korean";
import { russianTest } from "./russian";
import { russianA2Test } from "./russian-a2";
import { turkishTest } from "./turkish";

/** First-level practice tests for the languages that have one; the others offer topic checks only. */
export const levelTests: Record<"ko" | "ru" | "tr", LevelTest> & Partial<Record<LangCode, LevelTest>> = { ko: koreanTest, ru: russianTest, tr: turkishTest };
const a2Tests: Partial<Record<LangCode, LevelTest>> = { ru: russianA2Test };

export function testFor(code: LangCode, level: Level): LevelTest | undefined {
  return level === "A2" ? a2Tests[code] : levelTests[code];
}
export * from "./types";
