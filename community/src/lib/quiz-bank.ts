import type { QuizDifficulty } from "./quiz.types";

/** Questions served in one exam attempt. */
export const QUIZ_EXAM_SIZE = 15;
/** Full question bank per course. */
export const QUIZ_BANK_SIZE = 180;

export type QuizBankMeta = {
  id: string;
  community_slug: string;
  title: string;
  description: string;
  difficulty: QuizDifficulty;
  minutes: number;
  coins: number;
};

/** 10 technology quizzes — metadata only (question banks stay on the server). */
export const QUIZ_BANK_META: QuizBankMeta[] = [
  {
    id: "seed_qz_01",
    community_slug: "programming",
    title: "Computer & Tech Basics",
    description: "Hardware, browsers, files, and everyday tech. Each attempt draws 15 random questions from 180.",
    difficulty: "easy",
    minutes: 15,
    coins: 10,
  },
  {
    id: "seed_qz_02",
    community_slug: "programming",
    title: "JavaScript Essentials",
    description: "Variables, types, async, and modern JS. Each attempt draws 15 random questions from 180.",
    difficulty: "easy",
    minutes: 15,
    coins: 15,
  },
  {
    id: "seed_qz_03",
    community_slug: "cloud",
    title: "Git & DevOps Basics",
    description: "Version control, branches, CI/CD, and deploy workflows. Each attempt draws 15 random questions from 180.",
    difficulty: "easy",
    minutes: 15,
    coins: 20,
  },
  {
    id: "seed_qz_04",
    community_slug: "programming",
    title: "Python for Developers",
    description: "Syntax, data structures, and Python 3 patterns. Each attempt draws 15 random questions from 180.",
    difficulty: "medium",
    minutes: 15,
    coins: 25,
  },
  {
    id: "seed_qz_05",
    community_slug: "programming",
    title: "React & Web Basics",
    description: "Components, hooks, state, and modern web apps. Each attempt draws 15 random questions from 180.",
    difficulty: "medium",
    minutes: 15,
    coins: 30,
  },
  {
    id: "seed_qz_06",
    community_slug: "data",
    title: "SQL & Databases",
    description: "Queries, joins, indexes, and relational data. Each attempt draws 15 random questions from 180.",
    difficulty: "medium",
    minutes: 15,
    coins: 35,
  },
  {
    id: "seed_qz_07",
    community_slug: "cloud",
    title: "Cloud Computing 101",
    description: "IaaS, PaaS, scaling, and cloud architecture. Each attempt draws 15 random questions from 180.",
    difficulty: "medium",
    minutes: 15,
    coins: 40,
  },
  {
    id: "seed_qz_08",
    community_slug: "cybersec",
    title: "Cybersecurity Essentials",
    description: "OWASP, auth, encryption, and common attacks. Each attempt draws 15 random questions from 180.",
    difficulty: "hard",
    minutes: 15,
    coins: 45,
  },
  {
    id: "seed_qz_09",
    community_slug: "programming",
    title: "Data Structures & Algorithms",
    description: "Big-O, arrays, trees, graphs, and problem-solving. Each attempt draws 15 random questions from 180.",
    difficulty: "hard",
    minutes: 15,
    coins: 48,
  },
  {
    id: "seed_qz_10",
    community_slug: "programming",
    title: "APIs & System Design",
    description: "REST, HTTP, caching, and scalable services. Each attempt draws 15 random questions from 180.",
    difficulty: "hard",
    minutes: 15,
    coins: 50,
  },
];

export function quizMetaFromBank(id: string) {
  const q = QUIZ_BANK_META.find((x) => x.id === id);
  if (!q) return null;
  return quizMetaEntry(q);
}

function quizMetaEntry(q: QuizBankMeta) {
  return {
    id: q.id,
    community_slug: q.community_slug,
    title: q.title,
    description: q.description,
    difficulty: q.difficulty,
    questions_count: QUIZ_EXAM_SIZE,
    bank_size: QUIZ_BANK_SIZE,
    minutes: q.minutes,
    coins: q.coins,
    created_at: new Date().toISOString(),
  };
}

/** Ordered list for the quizzes page — always real bank entries, never demo placeholders. */
export const QUIZ_BANK_LIST = QUIZ_BANK_META.map(quizMetaEntry);

export const QUIZ_DIFFICULTY_LABEL: Record<QuizDifficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};
