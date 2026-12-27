export type ImportedQuestion = {
  assessment_id: string;
  question_type: "mcq";
  question_text: string;
  options: string[];
  correct_answer: string;
  sort_order: number;
  max_marks: number;
};

export function parseQuestionBlocks(
  text: string,
  assessmentId: string,
  firstSortOrder: number,
): { questions: ImportedQuestion[]; skippedWithoutAnswer: number } {
  const rawBlocks = text.split(/\n(?=\s*\.?\d+[\s\-\.\)])/g).filter((block) => block.trim());
  const blocks = rawBlocks.length > 0 ? rawBlocks : text.split(/\n\s*\n/).filter((block) => block.trim());
  const questions: ImportedQuestion[] = [];
  let skippedWithoutAnswer = 0;
  const arabicLetters = ["أ", "ب", "ج", "د", "هـ", "و"];

  for (const block of blocks) {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    const firstLine = lines[0] ?? "";
    const questionText = firstLine.replace(/^(\.?\d+[\.\-)]|س\d*[:\.-])\s*/, "").trim();
    const options: string[] = [];
    let correctAnswer = "";

    for (const line of lines.slice(1)) {
      if (/^(الإجابة|الاجابة|الحل):/i.test(line)) {
        correctAnswer = line.replace(/^(الإجابة|الاجابة|الحل):\s*/i, "").trim();
      } else {
        const cleaned = line.replace(/^[أبجدهـو}{()\.\-\s]+/, "").trim();
        if (cleaned) options.push(cleaned);
      }
    }

    const answerToken = correctAnswer.replace(/[).\s]/g, "");
    let finalAnswer = "";
    if (arabicLetters.includes(answerToken)) {
      const answerIndex = arabicLetters.indexOf(answerToken);
      finalAnswer = options[answerIndex] ?? "";
    } else if (correctAnswer) {
      finalAnswer = options.find((option) => option.trim() === correctAnswer.trim()) ?? "";
    }

    if (!questionText || options.length === 0) continue;
    if (!finalAnswer) {
      skippedWithoutAnswer += 1;
      continue;
    }

    questions.push({
      assessment_id: assessmentId,
      question_type: "mcq",
      question_text: questionText,
      options,
      correct_answer: finalAnswer,
      sort_order: firstSortOrder + questions.length,
      max_marks: 1,
    });
  }

  return { questions, skippedWithoutAnswer };
}
