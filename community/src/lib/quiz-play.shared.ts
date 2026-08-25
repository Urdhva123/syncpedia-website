import { quizMetaFromBank } from "./quiz-bank";
import { stripAnswers } from "./quiz-utils";
import type { DbQuiz } from "./social.functions";

export type QuizPlayPayload = {
  quiz: DbQuiz;
  questions: ReturnType<typeof stripAnswers>;
  previousAttempt: {
    score: number;
    max_score: number;
    pct: number;
    duration_sec: number;
    created_at: string;
  } | null;
};

/** Client + server fallback — quiz meta without the full question bank. */
export function buildQuizPlayFromBank(quizId: string): QuizPlayPayload | null {
  const meta = quizMetaFromBank(quizId);
  if (!meta) return null;

  return {
    quiz: meta as DbQuiz,
    questions: [],
    previousAttempt: null,
  };
}
