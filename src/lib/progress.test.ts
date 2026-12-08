// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { streak, useProgress } from "./progress";

const KEY = "lingo.progress.v1";

// Local noon on 2026-03-01, so "yesterday" crosses a month boundary.
const NOW = new Date(2026, 2, 1, 12, 0, 0);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("streak", () => {
  it("is 0 with no practice", () => {
    expect(streak([])).toBe(0);
  });

  it("counts today", () => {
    expect(streak(["2026-03-01"])).toBe(1);
  });

  it("counts back across a month boundary", () => {
    expect(streak(["2026-02-27", "2026-02-28", "2026-03-01"])).toBe(3);
  });

  it("is not broken when today has not been practised yet", () => {
    expect(streak(["2026-02-27", "2026-02-28"])).toBe(2);
  });

  it("is 0 when the last practice was before yesterday", () => {
    expect(streak(["2026-02-26", "2026-02-27"])).toBe(0);
  });

  it("stops at the first gap", () => {
    expect(streak(["2026-02-20", "2026-02-21", "2026-02-28", "2026-03-01"])).toBe(2);
  });

  it("ignores order and duplicates", () => {
    expect(streak(["2026-03-01", "2026-02-28", "2026-03-01", "2026-02-28"])).toBe(2);
  });

  it("handles a leap day", () => {
    vi.setSystemTime(new Date(2028, 2, 1, 12));
    expect(streak(["2028-02-28", "2028-02-29", "2028-03-01"])).toBe(3);
  });
});

describe("useProgress", () => {
  const stored = () => JSON.parse(localStorage.getItem(KEY) ?? "null");

  it("starts empty for both languages", () => {
    const { result } = renderHook(() => useProgress());
    for (const lang of ["ko", "ru"] as const) {
      expect(result.current.progress[lang]).toEqual({
        speak: {},
        listen: { correct: 0, total: 0 },
        dialogues: {},
        letters: { correct: 0, total: 0 },
        days: [],
        review: {},
      });
    }
  });

  it("loads saved progress and fills in fields missing from older saves", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ko: { speak: { hello: 92 }, days: ["2026-02-28"] } }),
    );
    const { result } = renderHook(() => useProgress());
    expect(result.current.progress.ko.speak).toEqual({ hello: 92 });
    expect(result.current.progress.ko.days).toEqual(["2026-02-28"]);
    expect(result.current.progress.ko.letters).toEqual({ correct: 0, total: 0 });
    expect(result.current.progress.ko.review).toEqual({});
    expect(result.current.progress.ru.speak).toEqual({});
  });

  it("starts empty when the saved data is corrupt", () => {
    localStorage.setItem(KEY, "{not json");
    const { result } = renderHook(() => useProgress());
    expect(result.current.progress.ru.days).toEqual([]);
  });

  it("applies an update, records today once, and saves it", () => {
    const { result } = renderHook(() => useProgress());
    const addListen = () =>
      act(() =>
        result.current.update("ru", (p) => ({
          ...p,
          listen: { correct: p.listen.correct + 1, total: p.listen.total + 1 },
        })),
      );
    addListen();
    addListen();
    const ru = result.current.progress.ru;
    expect(ru.listen).toEqual({ correct: 2, total: 2 });
    expect(ru.days).toEqual(["2026-03-01"]);
    expect(result.current.progress.ko.days).toEqual([]);
    expect(stored().ru.listen).toEqual({ correct: 2, total: 2 });
  });

  it("adds a new day when practising on a later date", () => {
    localStorage.setItem(KEY, JSON.stringify({ ko: { days: ["2026-02-28"] } }));
    const { result } = renderHook(() => useProgress());
    act(() => result.current.update("ko", (p) => ({ ...p, speak: { ...p.speak, a: 80 } })));
    expect(result.current.progress.ko.days).toEqual(["2026-02-28", "2026-03-01"]);
    expect(streak(result.current.progress.ko.days)).toBe(2);
  });

  it("resets one language and keeps the other", () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.update("ko", (p) => ({ ...p, dialogues: { d1: 3 } })));
    act(() => result.current.update("ru", (p) => ({ ...p, dialogues: { d1: 2 } })));
    act(() => result.current.reset("ko"));
    expect(result.current.progress.ko.dialogues).toEqual({});
    expect(result.current.progress.ko.days).toEqual([]);
    expect(result.current.progress.ru.dialogues).toEqual({ d1: 2 });
    expect(stored().ko.dialogues).toEqual({});
  });
});
