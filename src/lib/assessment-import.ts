export type ImportedQuestion = {
  assessment_id: string;
  question_type: "mcq" | "true_false";
  question_text: string;
  options: string[];
  correct_answer: string;
  sort_order: number;
  max_marks: number;
};

const ARABIC_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];
const TRUE_WORDS = ["صح", "صواب", "صحيحة", "صحيح", "true"];
const FALSE_WORDS = ["خطأ", "خطا", "خاطئة", "خاطئ", "false"];

/**
 * يحوّل نص أسئلة ملصوق (من الكتاب أو من الوورد) لأسئلة جاهزة للإضافة.
 * الشكل المتوقع لكل سؤال:
 *   نص السؤال
 *   أ) خيار
 *   ب) خيار
 *   ج) خيار
 *   د) خيار
 *   الإجابة: ب
 * ولو السؤال صح/خطأ يكفي سطر الإجابة فقط:
 *   الإجابة: صح
 * وسطر اختياري "الدرجة: 2" يحدد درجة السؤال (افتراضي 1).
 */
export function parseQuestionBlocks(
  text: string,
  assessmentId: string,
  firstSortOrder: number,
): { questions: ImportedQuestion[]; skippedWithoutAnswer: number } {
  const rawBlocks = text.split(/\n(?=\s*\.?\d+[\s\-\.\)])/g).filter((block) => block.trim());
  const blocks = rawBlocks.length > 0 ? rawBlocks : text.split(/\n\s*\n/).filter((block) => block.trim());
  const questions: ImportedQuestion[] = [];
  let skippedWithoutAnswer = 0;

  for (const block of blocks) {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    const firstLine = lines[0] ?? "";
    const questionText = firstLine.replace(/^(\.?\d+[\.\-)]|س\d*[:\.-])\s*/, "").trim();
    const options: string[] = [];
    let correctAnswer = "";
    let marks = 1;

    for (const line of lines.slice(1)) {
      const marksMatch = line.match(/^الدرجة\s*[:=]\s*(\d+(?:\.\d+)?)/);
      if (marksMatch) {
        marks = Number(marksMatch[1]) || 1;
        continue;
      }
      if (/^(الإجابة|الاجابة|الحل)\s*[:=]/i.test(line)) {
        correctAnswer = line.replace(/^(الإجابة|الاجابة|الحل)\s*[:=]\s*/i, "").trim();
      } else {
        // نشيل حرف الخيار بس لو جاء بعده فاصل، عشان ما ناكلش أول حرف من كلمة زي "وسيلة".
        const cleaned = line.replace(/^[أبجدهـو]\s*[\)\-\.:]\s*/, "").trim();
        if (cleaned) options.push(cleaned);
      }
    }

    if (!questionText) continue;

    const normalized = correctAnswer.replace(/[).\s«»"]/g, "").trim();
    const isTrue = TRUE_WORDS.includes(normalized.toLowerCase()) || TRUE_WORDS.includes(normalized);
    const isFalse = FALSE_WORDS.includes(normalized.toLowerCase()) || FALSE_WORDS.includes(normalized);

    if (isTrue || isFalse) {
      questions.push({
        assessment_id: assessmentId,
        question_type: "true_false",
        question_text: questionText,
        options: ["صح", "خطأ"],
        // الخيارات في شاشة الطالب ثابتة "صح" و"غلط"، فلازم الإجابة تتخزن بنفس اللفظ.
        correct_answer: isTrue ? "صح" : "غلط",
        sort_order: firstSortOrder + questions.length,
        max_marks: marks,
      });
      continue;
    }

    const answerToken = correctAnswer.replace(/[).\s]/g, "");
    let finalAnswer = "";
    if (ARABIC_LETTERS.includes(answerToken)) {
      const answerIndex = ARABIC_LETTERS.indexOf(answerToken);
      finalAnswer = options[answerIndex] ?? "";
    } else if (correctAnswer) {
      finalAnswer = options.find((option) => option.trim() === correctAnswer.trim()) ?? "";
    }

    if (options.length === 0) continue;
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
      max_marks: marks,
    });
  }

  return { questions, skippedWithoutAnswer };
}
