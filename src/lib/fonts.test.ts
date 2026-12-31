import { describe, expect, it } from "vitest";
import { fontsForText, parseUnicodeRange } from "../../build-fonts";

const face = (file: string, range?: string) =>
  `@font-face{font-family:X;src:url(./${file}) format(woff2)${range ? `;unicode-range:${range}` : ""}}`;

describe("fonts saved for offline use", () => {
  it("reads single, spanned and wildcard ranges", () => {
    expect(parseUnicodeRange("U+20-7E, U+A0,U+4??")).toEqual([
      [0x20, 0x7e],
      [0xa0, 0xa0],
      [0x400, 0x4ff],
    ]);
  });

  it("keeps only the slices the text needs", () => {
    const css = face("latin.woff2", "U+20-7E") + face("hangul.woff2", "U+AC00-D7A3") + face("greek.woff2", "U+370-3FF");
    expect(fontsForText(css, "hi 안녕")).toEqual(new Set(["latin.woff2", "hangul.woff2"]));
  });

  it("keeps a font that has no range", () => {
    expect(fontsForText(face("all.woff2"), "a")).toEqual(new Set(["all.woff2"]));
  });
});
