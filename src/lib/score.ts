// Compare what the learner said (recogniser transcript) with the target phrase.

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFC")
    // Turkish İ lower-cases to i + a combining dot; drop the dot so it matches a plain i.
    .replace(/\u0307/g, "")
    .replace(/ё/g, "е")
    .replace(/ς/g, "σ")
    // Arabic: recognisers vary on vowel marks, hamza seats and look-alike endings.
    .replace(/[\u064b-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    // Hindi and Bengali: the dot under a letter is often left out.
    .replace(/[\u093c\u09bc\u200c\u200d]/g, "")
    .replace(/[\s.,!?;:'"«»“”‘’()\-–—…¿¡؟،؛।་།]/g, "");
}

function levenshtein(a: string, b: string): number {
  const A = Array.from(a);
  const B = Array.from(b);
  const prev = Array.from({ length: B.length + 1 }, (_, i) => i);
  for (let i = 1; i <= A.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= B.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (A[i - 1] === B[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[B.length];
}

/** 0–100 similarity between target and heard text. */
export function similarity(target: string, heard: string): number {
  const t = normalize(target);
  const h = normalize(heard);
  if (!t.length) return 0;
  const d = levenshtein(t, h);
  return Math.max(0, Math.round((1 - d / Math.max(t.length, h.length)) * 100));
}

/** Pick the alternative that best matches the target. */
export function bestMatch(target: string, alternatives: string[]): { text: string; score: number } {
  let best = { text: alternatives[0] ?? "", score: 0 };
  for (const alt of alternatives) {
    const score = similarity(target, alt);
    if (score > best.score) best = { text: alt, score };
  }
  return best;
}

/**
 * For each piece of the target (one square on screen), whether it was heard, via LCS over
 * normalised characters. A piece of several characters, such as an Arabic word, counts when at
 * least three quarters of it was heard. Punctuation and spaces are always marked as heard.
 */
export function markTarget(chars: string[], heard: string): { ch: string; ok: boolean }[] {
  const keyIdx: number[] = [];
  const keys: string[] = [];
  chars.forEach((c, i) => {
    for (const n of Array.from(normalize(c))) {
      keyIdx.push(i);
      keys.push(n);
    }
  });
  const h = Array.from(normalize(heard));
  const m = keys.length;
  const n = h.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--)
      dp[i][j] = keys[i] === h[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const missed: number[] = chars.map(() => 0);
  const total: number[] = chars.map(() => 0);
  for (const k of keyIdx) {
    missed[k]++;
    total[k]++;
  }
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (keys[i] === h[j]) {
      missed[keyIdx[i]]--;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return chars.map((ch, idx) => ({ ch, ok: missed[idx] <= total[idx] / 4 }));
}

export function verdict(score: number): string {
  if (score >= 90) return "Clear and accurate.";
  if (score >= 75) return "Close. Listen once more and repeat.";
  if (score >= 50) return "Partly there. Try it slower.";
  return "Not recognised yet. Play it, then copy the rhythm.";
}
