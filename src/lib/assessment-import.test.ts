import { describe, expect, it } from "vitest";
import { parseQuestionBlocks } from "./assessment-import";

describe("assessment question import", () => {
  it("matches an explicitly selected Arabic answer letter", () => {
    const result = parseQuestionBlocks(
      "1. ما الجهاز المستخدم؟\nأ) لوحة مفاتيح\nب) فأرة\nالإجابة: ب",
      "assessment-1",
      4,
    );

    expect(result.questions).toHaveLength(1);
    expect(result.questions[0]?.correct_answer).toBe("فأرة");
    expect(result.questions[0]?.sort_order).toBe(4);
  });

  it("skips a question when no correct answer is provided instead of guessing", () => {
    const result = parseQuestionBlocks(
      "1. ما الجهاز المستخدم؟\nأ) لوحة مفاتيح\nب) فأرة",
      "assessment-1",
      1,
    );

    expect(result.questions).toHaveLength(0);
    expect(result.skippedWithoutAnswer).toBe(1);
  });

  it("skips an answer that does not match an available option", () => {
    const result = parseQuestionBlocks(
      "1. ما الجهاز المستخدم؟\nأ) لوحة مفاتيح\nب) فأرة\nالإجابة: شاشة",
      "assessment-1",
      1,
    );

    expect(result.questions).toHaveLength(0);
    expect(result.skippedWithoutAnswer).toBe(1);
  });
});