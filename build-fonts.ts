import { existsSync, readFileSync, readdirSync } from "node:fs";
import type { Plugin } from "vite";

type Range = [number, number];

/** Parses a CSS unicode-range value ("U+20-7E, U+A0, U+4??") into inclusive code point ranges. */
export function parseUnicodeRange(value: string): Range[] {
  return value.split(",").map((part) => {
    const [from, to = from] = part.trim().replace(/^U\+/i, "").split("-");
    return [parseInt(from.replace(/\?/g, "0"), 16), parseInt(to.replace(/\?/g, "F"), 16)];
  });
}

/** Names of the font files whose characters appear in `text`, according to the @font-face rules in `css`. */
export function fontsForText(css: string, text: string): Set<string> {
  const points = [...new Set(text)].map((c) => c.codePointAt(0)!);
  const used = new Set<string>();
  for (const [rule] of css.matchAll(/@font-face\s*\{[^}]*\}/g)) {
    const file = rule.match(/([^/("']+\.woff2)/)?.[1];
    if (!file) continue;
    const range = rule.match(/unicode-range:\s*([^;}]+)/i)?.[1];
    const ranges = range && parseUnicodeRange(range);
    if (!ranges || points.some((p) => ranges.some(([a, b]) => p >= a && p <= b))) used.add(file);
  }
  return used;
}

/** The built app's font files that its own text needs, which is what gets saved for offline use. */
export function fontsUsedByBuild(assetsDir: string): Set<string> {
  const read = (ext: string) =>
    readdirSync(assetsDir)
      .filter((f) => f.endsWith(ext))
      .map((f) => readFileSync(`${assetsDir}/${f}`, "utf8"))
      .join("\n");
  return fontsForText(read(".css"), read(".js"));
}

/** Ships the fonts' licences next to them, as the Open Font License requires. */
export function fontLicences(packages: string[]): Plugin {
  return {
    name: "font-licences",
    apply: "build",
    generateBundle() {
      const source = packages
        .map((name) => {
          const path = `node_modules/@fontsource/${name}/LICENSE`;
          if (!existsSync(path)) this.error(`Missing font licence: ${path}`);
          return `${name}\n\n${readFileSync(path, "utf8").trim()}\n`;
        })
        .join(`\n${"-".repeat(72)}\n\n`);
      this.emitFile({ type: "asset", fileName: "font-licences.txt", source });
    },
  };
}
