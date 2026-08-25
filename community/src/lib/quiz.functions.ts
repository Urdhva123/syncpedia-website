import { createServerFn } from "@tanstack/react-start";
import { QUIZ_BANK_META, QUIZ_EXAM_SIZE, quizMetaFromBank } from "./quiz-bank";
import { gradeQuizAnswers, parseQuestionsJson } from "./quiz-grade.server";
import { buildQuizPlayFromBank, type QuizPlayPayload } from "./quiz-play.shared";
import { quizTop3Bonus, quizTop3BonusLabel, stripAnswers } from "./quiz-utils";
import type { QuizAttemptAnswer, QuizLeaderboardRow, QuizQuestionDef } from "./quiz.types";

export type { QuizPlayPayload };

export async function seedQuizBank(s: ReturnType<typeof import("./db.server").sql>) {
  const { loadAllQuizBanks } = await import("./quiz-bank.server");
  for (const quiz of loadAllQuizBanks()) {
    const questionsJson = JSON.stringify(quiz.questions);
    await s`
      INSERT INTO quizzes (id, community_slug, title, description, questions_count, minutes, coins, questions_json, created_at)
      VALUES (
        ${quiz.id}, ${quiz.community_slug}, ${quiz.title}, ${quiz.description},
        ${QUIZ_EXAM_SIZE}, ${quiz.minutes}, ${quiz.coins}, ${questionsJson}, now()
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        questions_count = EXCLUDED.questions_count,
        minutes = EXCLUDED.minutes,
        coins = EXCLUDED.coins,
        questions_json = EXCLUDED.questions_json
    `;
  }
}

async function db() {
  const { requireDb } = await import("./db-access.server");
  return requireDb();
}

function bankMeta(quizId: string) {
  return QUIZ_BANK_META.find((q) => q.id === quizId) ?? null;
}

async function bankQuestions(quizId: string): Promise<QuizQuestionDef[]> {
  const { loadQuizBankQuestions } = await import("./quiz-bank.server");
  return loadQuizBankQuestions(quizId);
}

async function loadQuizQuestions(s: ReturnType<typeof import("./db.server").sql>, quizId: string) {
  const rows = (await s`
    SELECT questions_json FROM quizzes WHERE id = ${quizId} LIMIT 1
  `) as { questions_json: string | null }[];
  const fromDb = parseQuestionsJson(rows[0]?.questions_json);
  if (fromDb.length >= QUIZ_EXAM_SIZE) return fromDb;
  return bankQuestions(quizId);
}

async function loadDrawQuestions(
  s: ReturnType<typeof import("./db.server").sql>,
  quizId: string,
  uid: string,
) {
  const rows = (await s`
    SELECT questions_json FROM quiz_draws
    WHERE quiz_id = ${quizId} AND user_unique_id = ${uid}
    LIMIT 1
  `) as { questions_json: string | null }[];
  return parseQuestionsJson(rows[0]?.questions_json);
}

export const getQuizPlay = createServerFn({ method: "POST" })
  .inputValidator((d: { quizId: string; deviceKey: string }) => {
    if (!d.quizId?.trim()) throw new Error("quizId required");
    return { quizId: d.quizId.trim().slice(0, 80), deviceKey: d.deviceKey ?? "" };
  })
  .handler(async ({ data }): Promise<QuizPlayPayload | null> => {
    const base = buildQuizPlayFromBank(data.quizId);
    if (!base) return null;

    try {
      const s = await db();
      const play: QuizPlayPayload = { ...base, questions: [] };

      const { isValidDeviceKey } = await import("./security.server");
      if (isValidDeviceKey(data.deviceKey)) {
        const profiles = (await s`
          SELECT unique_id FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
        `) as { unique_id: string }[];
        const uid = profiles[0]?.unique_id;
        if (uid) {
          const attempts = (await s`
            SELECT score, max_score, duration_sec, created_at
            FROM quiz_attempts
            WHERE quiz_id = ${data.quizId} AND user_unique_id = ${uid}
            LIMIT 1
          `) as { score: number; max_score: number; duration_sec: number; created_at: string }[];
          if (attempts[0]) {
            play.previousAttempt = {
              ...attempts[0],
              pct:
                attempts[0].max_score > 0
                  ? Math.round((attempts[0].score / attempts[0].max_score) * 100)
                  : 0,
            };
          }
        }
      }

      return play;
    } catch {
      return base;
    }
  });

export const startQuizExam = createServerFn({ method: "POST" })
  .inputValidator((d: { quizId: string; deviceKey: string }) => {
    if (!d.quizId?.trim()) throw new Error("quizId required");
    return { quizId: d.quizId.trim().slice(0, 80), deviceKey: d.deviceKey ?? "" };
  })
  .handler(async ({ data }) => {
    const { isValidDeviceKey, rateLimit, clientIp } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Sign in to start a quiz.");
    rateLimit(`quiz-start:${data.deviceKey}`, 20, 60_000);
    rateLimit(`quiz-start-ip:${clientIp()}`, 40, 60_000);

    if (!quizMetaFromBank(data.quizId)) throw new Error("Quiz not found.");

    const s = await db();
    const profiles = (await s`
      SELECT unique_id FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { unique_id: string }[];
    const uid = profiles[0]?.unique_id;
    if (!uid) throw new Error("Create your profile before taking quizzes.");

    const bank = await loadQuizQuestions(s, data.quizId);
    if (bank.length < QUIZ_EXAM_SIZE) throw new Error("Quiz bank is not ready.");

    const { drawExamQuestions } = await import("./quiz-draw.server");
    const drawn = drawExamQuestions(bank, QUIZ_EXAM_SIZE);
    const questionsJson = JSON.stringify(drawn);

    await s`
      INSERT INTO quiz_draws (quiz_id, user_unique_id, questions_json, created_at)
      VALUES (${data.quizId}, ${uid}, ${questionsJson}, now())
      ON CONFLICT (quiz_id, user_unique_id) DO UPDATE SET
        questions_json = EXCLUDED.questions_json,
        created_at = now()
    `;

    return {
      questions: stripAnswers(drawn),
      examSize: QUIZ_EXAM_SIZE,
      bankSize: bank.length,
    };
  });

export type QuizSubmitResult = {
  score: number;
  maxScore: number;
  pct: number;
  breakdown: { questionId: string; correct: boolean; points: number; earned: number }[];
  coinsEarned: number;
  perfectBonus: number;
  top3Rank: number | null;
  top3Bonus: number;
  message: string;
  engagement?: {
    missionCoins: number;
    missionXp: number;
    missionLabel: string;
    xpGained: number;
    levelUp: boolean;
    newLevel: number;
  };
};

export const submitQuizAttempt = createServerFn({ method: "POST" })
  .inputValidator((d: {
    quizId: string;
    deviceKey: string;
    answers: Record<string, QuizAttemptAnswer>;
    durationSec?: number;
  }) => {
    if (!d.quizId?.trim()) throw new Error("quizId required");
    const answers = d.answers ?? {};
    const keyCount = Object.keys(answers).length;
    if (keyCount > 20) throw new Error("Too many answers.");
    return {
      quizId: d.quizId.trim().slice(0, 80),
      deviceKey: d.deviceKey ?? "",
      answers,
      durationSec: Math.max(0, Math.floor(Number(d.durationSec) || 0)),
    };
  })
  .handler(async ({ data }): Promise<QuizSubmitResult> => {
    const { isValidDeviceKey, rateLimit, clientIp } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Sign in to submit a quiz.");
    rateLimit(`quiz-submit:${data.deviceKey}`, 12, 60_000);
    rateLimit(`quiz-submit-ip:${clientIp()}`, 24, 60_000);

    const meta = bankMeta(data.quizId);
    if (!meta) throw new Error("Quiz not found.");

    const s = await db();

    const profiles = (await s`
      SELECT unique_id FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { unique_id: string }[];
    const uid = profiles[0]?.unique_id;
    if (!uid) throw new Error("Create your profile before taking quizzes.");

    const questions = await loadDrawQuestions(s, data.quizId, uid);
    if (questions.length < QUIZ_EXAM_SIZE) throw new Error("Start the quiz first to get your 15 questions.");

    const validIds = new Set(questions.map((q) => q.id));
    const sanitizedAnswers: Record<string, QuizAttemptAnswer> = {};
    for (const [key, value] of Object.entries(data.answers)) {
      if (validIds.has(key) && value !== undefined) sanitizedAnswers[key] = value;
    }

    const maxDurationSec = Math.min(
      Math.max((meta.minutes ?? 30) * 120, 300),
      7200,
    );
    const durationSec = Math.min(data.durationSec, maxDurationSec);
    const answersJson = JSON.stringify(sanitizedAnswers);
    if (answersJson.length > 32_000) throw new Error("Invalid submission.");
    const drawnJson = JSON.stringify(questions);

    const quizRows = (await s`
      SELECT id, COALESCE(coins, 0)::int AS coins FROM quizzes WHERE id = ${data.quizId} LIMIT 1
    `) as { id: string; coins: number }[];
    const quizCoins = quizRows[0]?.coins ?? meta.coins ?? 0;

    const { score, maxScore, breakdown } = gradeQuizAnswers(questions, sanitizedAnswers);
    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

    const attemptId = `qza_${data.quizId.slice(0, 12)}_${uid.replace(/[^A-Z0-9]/gi, "").slice(0, 10)}`;

    const existing = (await s`
      SELECT id FROM quiz_attempts WHERE quiz_id = ${data.quizId} AND user_unique_id = ${uid} LIMIT 1
    `) as { id: string }[];

    if (existing[0]) {
      await s`
        UPDATE quiz_attempts
        SET score = ${score}, max_score = ${maxScore}, answers_json = ${answersJson},
            duration_sec = ${durationSec}, drawn_json = ${drawnJson}, created_at = now()
        WHERE id = ${existing[0].id}
      `;
    } else {
      await s`
        INSERT INTO quiz_attempts (id, quiz_id, user_unique_id, device_key, score, max_score, answers_json, duration_sec, drawn_json)
        VALUES (${attemptId}, ${data.quizId}, ${uid}, ${data.deviceKey}, ${score}, ${maxScore}, ${answersJson}, ${durationSec}, ${drawnJson})
      `;
    }

    let coinsEarned = 0;
    let perfectBonus = 0;
    if (pct >= 50 && quizCoins > 0) {
      coinsEarned = Math.max(1, Math.round((quizCoins * pct) / 100));
      const inserted = (await s`
        INSERT INTO coin_ledger (user_unique_id, action_key, amount)
        VALUES (${uid}, ${`quiz:${data.quizId}`}, ${coinsEarned})
        ON CONFLICT (user_unique_id, action_key) DO NOTHING
        RETURNING amount
      `) as { amount: number }[];
      if (!inserted.length) coinsEarned = 0;
    }

    if (pct === 100) {
      const bonus = Math.max(5, Math.round(quizCoins * 0.25));
      const inserted = (await s`
        INSERT INTO coin_ledger (user_unique_id, action_key, amount)
        VALUES (${uid}, ${`quiz:${data.quizId}:perfect`}, ${bonus})
        ON CONFLICT (user_unique_id, action_key) DO NOTHING
        RETURNING amount
      `) as { amount: number }[];
      perfectBonus = inserted[0]?.amount ?? 0;
    }

    let top3Rank: number | null = null;
    let top3Bonus = 0;
    if (pct >= 50) {
      const ranked = (await s`
        SELECT user_unique_id
        FROM quiz_attempts
        WHERE quiz_id = ${data.quizId}
        ORDER BY score DESC, duration_sec ASC NULLS LAST, created_at ASC
      `) as { user_unique_id: string }[];
      const rank = ranked.findIndex((r) => r.user_unique_id === uid) + 1;
      if (rank >= 1 && rank <= 3) {
        top3Rank = rank;
        const bonus = quizTop3Bonus(rank as 1 | 2 | 3, quizCoins);
        const top3Key = `quiz:${data.quizId}:top3`;
        const prev = (await s`
          SELECT amount FROM coin_ledger
          WHERE user_unique_id = ${uid} AND action_key = ${top3Key}
          LIMIT 1
        `) as { amount: number }[];
        const prevAmt = Number(prev[0]?.amount ?? 0);
        const upserted = (await s`
          INSERT INTO coin_ledger (user_unique_id, action_key, amount)
          VALUES (${uid}, ${top3Key}, ${bonus})
          ON CONFLICT (user_unique_id, action_key)
          DO UPDATE SET amount = GREATEST(coin_ledger.amount, EXCLUDED.amount)
          RETURNING amount
        `) as { amount: number }[];
        const newAmt = Number(upserted[0]?.amount ?? 0);
        top3Bonus = Math.max(0, newAmt - prevAmt);
      }
    }

    let engagement: QuizSubmitResult["engagement"];
    try {
      const { addXp, tryDailyMission, ensureEngagementRow } = await import("./engagement.server");
      const { levelFromXp } = await import("./engagement.constants");
      const { XP_REWARDS } = await import("./engagement.constants");

      await ensureEngagementRow(s, uid);
      const before = (await s`
        SELECT total_xp FROM user_engagement WHERE user_unique_id = ${uid} LIMIT 1
      `) as { total_xp: number }[];
      const oldLevel = levelFromXp(before[0]?.total_xp ?? 0);

      let xpGained = 0;
      if (!existing[0]) {
        xpGained += await addXp(s, uid, XP_REWARDS.quiz);
      }

      const mission = await tryDailyMission(s, uid, "quiz");
      xpGained += mission.xp;
      const after = (await s`
        SELECT total_xp FROM user_engagement WHERE user_unique_id = ${uid} LIMIT 1
      `) as { total_xp: number }[];
      const newLevel = levelFromXp(after[0]?.total_xp ?? 0);

      if (xpGained > 0 || mission.coins > 0) {
        engagement = {
          missionCoins: mission.coins,
          missionXp: mission.xp,
          missionLabel: mission.label,
          xpGained,
          levelUp: newLevel > oldLevel,
          newLevel,
        };
      }
    } catch {
      /* engagement is optional */
    }

    const top3Part =
      top3Rank && top3Bonus > 0
        ? ` ${quizTop3BonusLabel(top3Rank as 1 | 2 | 3)} bonus: +${top3Bonus} coins.`
        : top3Rank
          ? ` You're #${top3Rank} on the leaderboard!`
          : "";

    const message =
      pct === 100
        ? `Perfect score! ${coinsEarned ? `+${coinsEarned} coins` : ""}${perfectBonus ? ` +${perfectBonus} bonus` : ""}.${top3Part}`
        : pct >= 50
          ? `You scored ${pct}% — ${coinsEarned ? `+${coinsEarned} coins earned` : "nice work!"}.${top3Part}`
          : `You scored ${pct}%. Score 50%+ to earn coins. Retake to improve!`;

    return {
      score,
      maxScore,
      pct,
      breakdown,
      coinsEarned,
      perfectBonus,
      top3Rank,
      top3Bonus,
      message,
      engagement,
    };
  });

export type QuizParticipationStatus = {
  quizId: string;
  score: number;
  max_score: number;
  pct: number;
  duration_sec: number;
};

export const getMyQuizStatuses = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string }) => ({ deviceKey: d.deviceKey ?? "" }))
  .handler(async ({ data }): Promise<QuizParticipationStatus[]> => {
    try {
      const { isValidDeviceKey } = await import("./security.server");
      if (!isValidDeviceKey(data.deviceKey)) return [];

      const s = await db();
      const profiles = (await s`
        SELECT unique_id FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
      `) as { unique_id: string }[];
      const uid = profiles[0]?.unique_id;
      if (!uid) return [];

      const rows = (await s`
        SELECT quiz_id, score, max_score, duration_sec
        FROM quiz_attempts WHERE user_unique_id = ${uid}
      `) as { quiz_id: string; score: number; max_score: number; duration_sec: number }[];

      return rows.map((r) => ({
        quizId: r.quiz_id,
        score: r.score,
        max_score: r.max_score,
        pct: r.max_score > 0 ? Math.round((r.score / r.max_score) * 100) : 0,
        duration_sec: r.duration_sec ?? 0,
      }));
    } catch {
      return [];
    }
  });

export type QuizReviewResult = {
  score: number;
  maxScore: number;
  pct: number;
  durationSec: number;
  breakdown: { questionId: string; correct: boolean; points: number; earned: number }[];
};

export const getQuizAttemptReview = createServerFn({ method: "POST" })
  .inputValidator((d: { quizId: string; deviceKey: string }) => ({
    quizId: d.quizId?.trim().slice(0, 80) ?? "",
    deviceKey: d.deviceKey ?? "",
  }))
  .handler(async ({ data }): Promise<QuizReviewResult | null> => {
    const { isValidDeviceKey } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey) || !data.quizId) return null;

    const s = await db();
    const profiles = (await s`
      SELECT unique_id FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { unique_id: string }[];
    const uid = profiles[0]?.unique_id;
    if (!uid) return null;

    const attempts = (await s`
      SELECT score, max_score, duration_sec, answers_json, COALESCE(drawn_json, '[]') AS drawn_json
      FROM quiz_attempts
      WHERE quiz_id = ${data.quizId} AND user_unique_id = ${uid}
      LIMIT 1
    `) as {
      score: number;
      max_score: number;
      duration_sec: number;
      answers_json: string;
      drawn_json: string;
    }[];
    if (!attempts[0]) return null;

    let answers: Record<string, QuizAttemptAnswer> = {};
    try {
      answers = JSON.parse(attempts[0].answers_json || "{}");
    } catch {
      answers = {};
    }

    let questions = parseQuestionsJson(attempts[0].drawn_json);
    if (!questions.length) {
      const draw = await loadDrawQuestions(s, data.quizId, uid);
      questions = draw;
    }
    if (!questions.length) return null;

    const { score, maxScore, breakdown } = gradeQuizAnswers(questions, answers);
    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

    return {
      score,
      maxScore,
      pct,
      durationSec: attempts[0].duration_sec ?? 0,
      breakdown,
    };
  });

export const getQuizLeaderboard = createServerFn({ method: "GET" })
  .inputValidator((d: { quizId: string }) => {
    if (!d.quizId?.trim()) throw new Error("quizId required");
    return { quizId: d.quizId.trim().slice(0, 80) };
  })
  .handler(async ({ data }) => {
    try {
      const s = await db();
      const rows = (await s`
      SELECT qa.user_unique_id, qa.score, qa.max_score, qa.duration_sec, qa.created_at
      FROM quiz_attempts qa
      WHERE qa.quiz_id = ${data.quizId}
      ORDER BY qa.score DESC, qa.duration_sec ASC NULLS LAST, qa.created_at ASC
      LIMIT 50
    `) as {
      user_unique_id: string;
      score: number;
      max_score: number;
      duration_sec: number;
      created_at: string;
    }[];

    return rows.map((r, i): QuizLeaderboardRow => ({
      rank: i + 1,
      user_unique_id: r.user_unique_id,
      display_name: r.user_unique_id,
      score: r.score,
      max_score: r.max_score,
      pct: r.max_score > 0 ? Math.round((r.score / r.max_score) * 100) : 0,
      duration_sec: r.duration_sec ?? 0,
      created_at: r.created_at,
    }));
    } catch {
      return [];
    }
  });

export const getAllQuizLeaderboards = createServerFn({ method: "GET" }).handler(async () => {
  const { QUIZ_BANK_LIST } = await import("./quiz-bank");
  const empty: import("./quiz.types").QuizLeaderboardBundle = {
    global: [],
    byQuiz: QUIZ_BANK_LIST.map((q) => ({ quizId: q.id, title: q.title, rows: [] })),
  };

  try {
    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) return empty;

    const globalRaw = (await s`
      SELECT qa.user_unique_id,
             COUNT(*)::int AS quizzes_completed,
             SUM(qa.score)::int AS total_score,
             SUM(qa.max_score)::int AS total_max_score
      FROM quiz_attempts qa
      GROUP BY qa.user_unique_id
      ORDER BY total_score DESC, quizzes_completed DESC
      LIMIT 50
    `) as {
      user_unique_id: string;
      quizzes_completed: number;
      total_score: number;
      total_max_score: number;
    }[];

    const global = globalRaw.map((r, i): import("./quiz.types").GlobalQuizLeaderboardRow => ({
      rank: i + 1,
      user_unique_id: r.user_unique_id,
      display_name: r.user_unique_id,
      quizzes_completed: r.quizzes_completed,
      total_score: r.total_score,
      total_max_score: r.total_max_score,
      avg_pct: r.total_max_score > 0 ? Math.round((r.total_score / r.total_max_score) * 100) : 0,
    }));

    const byQuiz: import("./quiz.types").QuizLeaderboardBundle["byQuiz"] = [];
    for (const quiz of QUIZ_BANK_LIST) {
      const rows = (await s`
        SELECT qa.user_unique_id, qa.score, qa.max_score, qa.duration_sec, qa.created_at
        FROM quiz_attempts qa
        WHERE qa.quiz_id = ${quiz.id}
        ORDER BY qa.score DESC, qa.duration_sec ASC NULLS LAST, qa.created_at ASC
        LIMIT 10
      `) as {
        user_unique_id: string;
        score: number;
        max_score: number;
        duration_sec: number;
        created_at: string;
      }[];

      byQuiz.push({
        quizId: quiz.id,
        title: quiz.title,
        rows: rows.map((r, i): QuizLeaderboardRow => ({
          rank: i + 1,
          user_unique_id: r.user_unique_id,
          display_name: r.user_unique_id,
          score: r.score,
          max_score: r.max_score,
          pct: r.max_score > 0 ? Math.round((r.score / r.max_score) * 100) : 0,
          duration_sec: r.duration_sec ?? 0,
          created_at: r.created_at,
        })),
      });
    }

    return { global, byQuiz };
  } catch {
    return empty;
  }
});
