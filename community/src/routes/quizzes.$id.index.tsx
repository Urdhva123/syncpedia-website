import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  Loader2,
  Share2,
  Trophy,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import { LevelBadge } from "@/components/level-badge";
import {
  findUserRow,
  formatDuration,
  QuizLeaderboardPreview,
} from "@/components/quiz-leaderboard";
import { QuizPlayer } from "@/components/quiz-player";
import {
  QuizArenaBottomBar,
  QuizArenaBtn,
  QuizArenaLinkBtn,
  QuizChallengeHero,
  QuizGamingHeader,
  QuizGamingShell,
  QuizParticipationBadge,
  QuizScoreCard,
  QuizSectionTitle,
} from "@/components/quiz-gaming-ui";
import { MobileShell } from "@/components/mobile-shell";
import { QUIZ_BANK_LIST, QUIZ_DIFFICULTY_LABEL } from "@/lib/quiz-bank";
import { useIdentity } from "@/lib/identity";
import {
  getQuizAttemptReview,
  getQuizLeaderboard,
  getQuizPlay,
  startQuizExam,
  submitQuizAttempt,
  type QuizReviewResult,
  type QuizSubmitResult,
} from "@/lib/quiz.functions";
import type { QuizAttemptAnswer, QuizQuestionPublic } from "@/lib/quiz.types";
import { useCoinBalance } from "@/lib/use-coin-balance";
import { invalidateEngagementWallet } from "@/lib/engagement-sync";
import { triggerCoinBurst } from "@/lib/coin-burst-events";
import { pageHead } from "@/lib/seo";

const DEVICE_KEY = "syncpedia_device_key";

type Phase = "intro" | "playing" | "results" | "review";

export const Route = createFileRoute("/quizzes/$id/")({
  head: ({ params }) =>
    pageHead({
      title: "Quiz details",
      description: "Take a technology quiz and earn Syncpedia coins.",
      path: `/quizzes/${params.id}`,
    }),
  notFoundComponent: () => (
    <MobileShell immersive className="earn-gold quiz-arena">
      <div className="px-6 pt-20 text-center text-ink-muted">Quiz not found.</div>
    </MobileShell>
  ),
  component: QuizDetailPage,
});

function QuizDetailPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const identity = useIdentity();
  const { refetch: refetchCoins } = useCoinBalance();
  const [phase, setPhase] = useState<Phase>("intro");
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [review, setReview] = useState<QuizReviewResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [examQuestions, setExamQuestions] = useState<QuizQuestionPublic[] | null>(null);

  const deviceKey =
    typeof window !== "undefined" ? localStorage.getItem(DEVICE_KEY) ?? "" : "";

  const fetchPlay = useServerFn(getQuizPlay);
  const fetchBoard = useServerFn(getQuizLeaderboard);
  const fetchReview = useServerFn(getQuizAttemptReview);
  const startExam = useServerFn(startQuizExam);
  const submit = useServerFn(submitQuizAttempt);

  const playQ = useQuery({
    queryKey: ["quiz-play", id, deviceKey],
    queryFn: () => fetchPlay({ data: { quizId: id, deviceKey } }),
    retry: 2,
    enabled: !!id,
  });

  const boardQ = useQuery({
    queryKey: ["quiz-leaderboard", id],
    queryFn: () => fetchBoard({ data: { quizId: id } }),
    enabled: !!id,
  });

  const reviewM = useMutation({
    mutationFn: () => fetchReview({ data: { quizId: id, deviceKey } }),
    onSuccess: (res) => {
      if (res) {
        setReview(res);
        setPhase("review");
      } else {
        setToast("Could not load your answers.");
      }
    },
    onError: () => setToast("Could not load your answers."),
  });

  const startM = useMutation({
    mutationFn: () => startExam({ data: { quizId: id, deviceKey } }),
    onSuccess: (res) => {
      setExamQuestions(res.questions);
      setResult(null);
      setToast(null);
      setPhase("playing");
    },
    onError: (err) => {
      setToast(err instanceof Error ? err.message : "Could not start quiz.");
    },
  });

  const submitM = useMutation({
    mutationFn: (payload: { answers: Record<string, QuizAttemptAnswer>; durationSec: number }) =>
      submit({
        data: {
          quizId: id,
          deviceKey,
          answers: payload.answers,
          durationSec: payload.durationSec,
        },
      }),
    onSuccess: (res) => {
      setResult(res);
      setPhase("results");
      refetchCoins();
      invalidateEngagementWallet(qc, identity.uniqueId ?? "");
      qc.invalidateQueries({ queryKey: ["quiz-play", id] });
      qc.invalidateQueries({ queryKey: ["quiz-leaderboard", id] });
      qc.invalidateQueries({ queryKey: ["my-quiz-statuses"] });
      const added =
        Number(res.coinsEarned || 0) +
        Number(res.perfectBonus || 0) +
        Number(res.top3Bonus || 0) +
        Number(res.engagement?.missionCoins || 0);
      triggerCoinBurst(added);
    },
    onError: (err) => {
      setToast(err instanceof Error ? err.message : "Could not submit quiz.");
    },
  });

  if (playQ.isLoading) {
    return (
      <MobileShell immersive className="earn-gold quiz-arena">
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
        </div>
      </MobileShell>
    );
  }

  if (playQ.isError || !playQ.data) {
    return (
      <MobileShell immersive className="earn-gold quiz-arena">
        <div className="px-6 pt-20 text-center">
          <p className="text-[15px] text-foreground">Could not load this quiz.</p>
          <button
            type="button"
            onClick={() => playQ.refetch()}
            className="mt-6 rounded-full bg-forest px-6 py-3 text-[14px] font-semibold text-white"
          >
            Retry
          </button>
          <Link to="/quizzes" search={{ tab: "quizzes" }} className="mt-4 block text-[13px] text-forest">
            Back to quizzes
          </Link>
        </div>
      </MobileShell>
    );
  }

  const { quiz, previousAttempt } = playQ.data;
  const participated = !!previousAttempt;
  const userRank = findUserRow(boardQ.data ?? [], identity.uniqueId);

  const headerSubtitle =
    phase === "playing"
      ? "In progress"
      : phase === "results"
        ? "Your results"
        : phase === "review"
          ? "Answer review"
          : participated
            ? "Completed"
            : "Not started yet";

  const quizIndex = QUIZ_BANK_LIST.findIndex((q) => q.id === id);

  return (
    <MobileShell immersive className="earn-gold quiz-arena">
      <QuizGamingShell>
      <QuizGamingHeader
        title="Quiz details"
        subtitle={headerSubtitle + (quiz.coins > 0 ? ` · Win coins & top-3 bonus` : "")}
        backTo="/quizzes"
        backSearch={{ tab: "quizzes" }}
        right={
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              setToast("Link copied");
            }}
            className="grid h-9 w-9 place-items-center rounded-full border border-[var(--arena-border)] bg-[var(--arena-gold)]/10 text-[var(--arena-gold)]"
            aria-label="Share"
          >
            <Share2 strokeWidth={1.75} className="h-4 w-4" />
          </button>
        }
      />

      {phase === "playing" && examQuestions?.length ? (
        <QuizPlayer
          questions={examQuestions}
          submitting={submitM.isPending}
          onSubmit={(answers, durationSec) => submitM.mutate({ answers, durationSec })}
        />
      ) : phase === "playing" ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
        </div>
      ) : phase === "results" && result ? (
        <QuizResultsView
          result={result}
          boardRows={boardQ.data ?? []}
          highlightId={identity.uniqueId}
          quizId={id}
          onBack={() => {
            setResult(null);
            setExamQuestions(null);
            setPhase("intro");
          }}
        />
      ) : phase === "review" && review ? (
        <QuizReviewView
          review={review}
          onBack={() => {
            setReview(null);
            setPhase("intro");
          }}
        />
      ) : (
        <>
          <article className="px-5 pb-36 pt-4">
            <QuizChallengeHero
              title={quiz.title}
              questionsCount={quiz.questions_count}
              minutes={quiz.minutes}
              coins={quiz.coins}
              participated={participated}
              pct={previousAttempt?.pct}
              quizIndex={quizIndex >= 0 ? quizIndex : undefined}
            />

            <div className="mt-4">
              <QuizParticipationBadge participated={participated} pct={previousAttempt?.pct} />
            </div>

            <p className="mt-4 text-[14px] leading-relaxed text-[var(--arena-muted)]">
              {quiz.description || "Battle through questions, climb the leaderboard, and stack Syncpedia coins."}
            </p>

            {participated && previousAttempt ? (
              <div className="mt-5">
                <QuizScoreCard
                  pct={previousAttempt.pct}
                  score={previousAttempt.score}
                  maxScore={previousAttempt.max_score}
                  rank={userRank?.rank}
                  durationSec={previousAttempt.duration_sec}
                />
              </div>
            ) : null}

            {"difficulty" in quiz && quiz.difficulty ? (
              <div className="mt-4">
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/80">
                  {QUIZ_DIFFICULTY_LABEL[quiz.difficulty as keyof typeof QUIZ_DIFFICULTY_LABEL]}
                </span>
              </div>
            ) : null}

            <section className="mt-8">
              <QuizSectionTitle>Leaderboard</QuizSectionTitle>
              <div className="mt-1">
                {boardQ.isLoading ? (
                  <p className="text-[13px] text-[var(--arena-muted)]">Loading warriors…</p>
                ) : (
                  <QuizLeaderboardPreview
                    rows={boardQ.data ?? []}
                    highlightId={identity.uniqueId}
                    quizId={id}
                  />
                )}
              </div>
            </section>
          </article>

          <QuizArenaBottomBar>
            {!identity.uniqueId ? (
              <p className="mb-2 text-center text-[11px] text-[var(--arena-muted)]">Sign in to enter the arena</p>
            ) : null}

            {participated ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <QuizArenaLinkBtn to="/quizzes/$id/leaderboard" params={{ id }}>
                    Leaderboard
                  </QuizArenaLinkBtn>
                  <QuizArenaBtn
                    variant="primary"
                    disabled={reviewM.isPending}
                    onClick={() => reviewM.mutate()}
                  >
                    {reviewM.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Check answers"}
                  </QuizArenaBtn>
                </div>
                <button
                  type="button"
                  disabled={!deviceKey || !identity.uniqueId || startM.isPending}
                  onClick={() => {
                    setToast(null);
                    startM.mutate();
                  }}
                  className="w-full py-2 text-[13px] font-semibold text-red-400"
                >
                  {startM.isPending ? "Drawing questions…" : "Retake to climb ranks"}
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <QuizArenaLinkBtn to="/quizzes/$id/leaderboard" params={{ id }}>
                  Leaderboard
                </QuizArenaLinkBtn>
                <QuizArenaBtn
                    variant="primary"
                    disabled={!deviceKey || !identity.uniqueId || startM.isPending}
                    onClick={() => {
                      setToast(null);
                      startM.mutate();
                    }}
                  >
                    {startM.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Start quiz"}
                  </QuizArenaBtn>
              </div>
            )}

            {toast ? <p className="mt-2 text-center text-[11px] text-[#9ca3b8]">{toast}</p> : null}
          </QuizArenaBottomBar>
        </>
      )}
      </QuizGamingShell>
    </MobileShell>
  );
}

function QuizResultsView({
  result,
  boardRows,
  highlightId,
  quizId,
  onBack,
}: {
  result: QuizSubmitResult;
  boardRows: import("@/lib/quiz.types").QuizLeaderboardRow[];
  highlightId?: string | null;
  quizId: string;
  onBack: () => void;
}) {
  return (
    <div className="px-5 pb-32 pt-5">
      <div className="quiz-arena-card p-5 text-center">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--arena-muted)]">Victory score</p>
        <p className="mt-2 text-[52px] font-black leading-none tracking-tight text-[var(--arena-gold)]">{result.pct}%</p>
        <p className="mt-1 text-[15px] text-[var(--arena-text)]">
          {result.score} / {result.maxScore} marks
        </p>
        <p className="mt-3 text-[13px] text-[var(--arena-muted)]">{result.message}</p>
        {(result.coinsEarned > 0 || result.perfectBonus > 0 || result.top3Bonus > 0) && (
          <div className="mt-2 space-y-1">
            {(result.coinsEarned > 0 || result.perfectBonus > 0) && (
              <p className="inline-flex items-center gap-1 text-[14px] font-semibold text-orange">
                <img src={goldCoin} alt="" className="h-4 w-4" />
                +{result.coinsEarned + result.perfectBonus} coins
              </p>
            )}
            {result.top3Rank && result.top3Bonus > 0 ? (
              <p className="inline-flex items-center gap-1 text-[13px] font-bold text-lime-300">
                <Trophy className="h-4 w-4" />
                #{result.top3Rank} on leaderboard · +{result.top3Bonus} bonus
              </p>
            ) : null}
          </div>
        )}
        {result.engagement ? (
          <div className="mt-4 space-y-2 rounded-xl border border-[var(--arena-gold)]/20 bg-[var(--arena-gold)]/10 px-3 py-3 text-left">
            {result.engagement.xpGained > 0 ? (
              <p className="text-[13px] font-bold text-[var(--arena-gold)]">+{result.engagement.xpGained} XP</p>
            ) : null}
            {result.engagement.levelUp ? (
              <p className="inline-flex items-center gap-2 text-[13px] font-bold text-orange">
                Level up! <LevelBadge level={result.engagement.newLevel} size="sm" />
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <section className="mt-6">
        <QuizSectionTitle>Review</QuizSectionTitle>
        <BreakdownList breakdown={result.breakdown} />
      </section>

      <section className="mt-8">
        <QuizSectionTitle>Leaderboard</QuizSectionTitle>
        <div className="mt-3">
          <QuizLeaderboardPreview rows={boardRows} highlightId={highlightId} quizId={quizId} />
        </div>
      </section>

      <button type="button" onClick={onBack} className="quiz-arena-btn-outline mt-8 w-full py-3 text-[14px]">
        Back to quiz details
      </button>
    </div>
  );
}

function QuizReviewView({ review, onBack }: { review: QuizReviewResult; onBack: () => void }) {
  return (
    <div className="px-5 pb-32 pt-5">
      <div className="quiz-arena-card p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--arena-muted)]">Your run</p>
        <p className="mt-2 text-[40px] font-black leading-none text-[var(--arena-gold)]">{review.pct}%</p>
        <p className="mt-1 text-[13px] text-[var(--arena-muted)]">
          {review.score}/{review.maxScore} marks · {formatDuration(review.durationSec)}
        </p>
      </div>

      <section className="mt-6">
        <QuizSectionTitle>Answer breakdown</QuizSectionTitle>
        <BreakdownList breakdown={review.breakdown} />
      </section>

      <button type="button" onClick={onBack} className="quiz-arena-btn-outline mt-8 w-full py-3 text-[14px]">
        Back to quiz details
      </button>
    </div>
  );
}

function BreakdownList({
  breakdown,
}: {
  breakdown: { questionId: string; correct: boolean; points: number; earned: number }[];
}) {
  return (
    <ul className="mt-3 space-y-2">
      {breakdown.map((item, i) => (
        <li
          key={item.questionId}
          className="flex items-center gap-2 rounded-xl border border-[var(--arena-border)] bg-[var(--arena-card)] px-3 py-2.5 text-[13px]"
        >
          {item.correct ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--arena-gold)]" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0 text-[var(--arena-red)]" />
          )}
          <span className="flex-1 text-[var(--arena-muted)]">Q{i + 1}</span>
          <span className={item.correct ? "font-bold text-[var(--arena-gold)]" : "text-[var(--arena-muted)]"}>
            {item.earned}/{item.points}
          </span>
        </li>
      ))}
    </ul>
  );
}
