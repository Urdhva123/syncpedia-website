import type { QuizQuestionDef } from "./quiz.types";
import seed01 from "./quiz-banks/seed_qz_01.json";
import seed02 from "./quiz-banks/seed_qz_02.json";
import seed03 from "./quiz-banks/seed_qz_03.json";
import seed04 from "./quiz-banks/seed_qz_04.json";
import seed05 from "./quiz-banks/seed_qz_05.json";
import seed06 from "./quiz-banks/seed_qz_06.json";
import seed07 from "./quiz-banks/seed_qz_07.json";
import seed08 from "./quiz-banks/seed_qz_08.json";
import seed09 from "./quiz-banks/seed_qz_09.json";
import seed10 from "./quiz-banks/seed_qz_10.json";
import { QUIZ_BANK_META } from "./quiz-bank";

const BANKS: Record<string, QuizQuestionDef[]> = {
  seed_qz_01: seed01 as QuizQuestionDef[],
  seed_qz_02: seed02 as QuizQuestionDef[],
  seed_qz_03: seed03 as QuizQuestionDef[],
  seed_qz_04: seed04 as QuizQuestionDef[],
  seed_qz_05: seed05 as QuizQuestionDef[],
  seed_qz_06: seed06 as QuizQuestionDef[],
  seed_qz_07: seed07 as QuizQuestionDef[],
  seed_qz_08: seed08 as QuizQuestionDef[],
  seed_qz_09: seed09 as QuizQuestionDef[],
  seed_qz_10: seed10 as QuizQuestionDef[],
};

export function loadQuizBankQuestions(quizId: string): QuizQuestionDef[] {
  return BANKS[quizId] ?? [];
}

export function loadAllQuizBanks() {
  return QUIZ_BANK_META.map((meta) => ({
    ...meta,
    questions: loadQuizBankQuestions(meta.id),
  }));
}
