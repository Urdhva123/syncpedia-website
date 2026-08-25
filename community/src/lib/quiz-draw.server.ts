import { QUIZ_EXAM_SIZE } from "./quiz-bank";
import type { QuizQuestionDef } from "./quiz.types";

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

function shuffleMcq(q: QuizQuestionDef): QuizQuestionDef {
  if (q.type !== "mcq" || !q.options?.length || typeof q.answer !== "number") return q;
  const order = q.options.map((_, i) => i);
  shuffleInPlace(order);
  return {
    ...q,
    options: order.map((i) => q.options![i]!),
    answer: order.indexOf(q.answer),
  };
}

/** Pick `size` questions at random and jumbles MCQ option order. */
export function drawExamQuestions(bank: QuizQuestionDef[], size = QUIZ_EXAM_SIZE): QuizQuestionDef[] {
  if (!bank.length) return [];
  const picked = shuffleInPlace(bank.slice()).slice(0, Math.min(size, bank.length));
  return picked.map(shuffleMcq);
}
