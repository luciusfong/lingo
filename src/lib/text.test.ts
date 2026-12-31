import { describe, expect, it } from "vitest";
import { markTarget, similarity } from "./score";
import { cells, graphemes } from "./text";

describe("splitting text into squares", () => {
  it("keeps marks with their letter", () => {
    expect(graphemes("น้ำที่")).toEqual(["น้ำ", "ที่"]);
    expect(graphemes("नमस्ते")).toEqual(["न", "म", "स्ते"]);
    expect(graphemes("ধন্যবাদ")).toEqual(["ধ", "ন্য", "বা", "দ"]);
    expect(graphemes("Où ça")).toEqual(["O", "ù", " ", "ç", "a"]);
  });

  it("keeps Arabic words and Tibetan syllables whole", () => {
    expect(cells("أين الحمام؟", "ar")).toEqual(["أين", " ", "الحمام", "؟"]);
    expect(cells("བཀྲ་ཤིས་བདེ་ལེགས།", "bo")).toEqual(["བཀྲ་", "ཤིས་", "བདེ་", "ལེགས།"]);
  });
});

describe("scoring speech in the new scripts", () => {
  it("ignores spelling differences recognisers make", () => {
    expect(similarity("شكراً جزيلاً", "شكرا جزيلا")).toBe(100);
    expect(similarity("माफ़ कीजिए", "माफ कीजिए")).toBe(100);
    expect(similarity("¿Cómo está?", "cómo está")).toBe(100);
    expect(similarity("Λούσιους", "ΛΟΎΣΙΟΥΣ")).toBe(100);
  });

  it("marks the word that was missed", () => {
    const marks = markTarget(cells("قهوة من فضلك", "ar"), "قهوة فضلك");
    expect(marks.filter((m) => !m.ok).map((m) => m.ch)).toEqual(["من"]);
  });

  it("still marks single letters", () => {
    expect(markTarget(cells("Привет!", "ru"), "привт").filter((m) => !m.ok).map((m) => m.ch)).toEqual(["е"]);
  });
});
