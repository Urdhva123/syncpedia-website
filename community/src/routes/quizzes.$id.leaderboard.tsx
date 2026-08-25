import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import {
  findUserRow,
  QuizLeaderboardList,
  QuizLeaderboardPodium,
  QuizLeaderboardStickyYou,
} from "@/components/quiz-leaderboard";
import { QuizGamingHeader, QuizGamingShell, QuizSectionTitle } from "@/components/quiz-gaming-ui";
import { MobileShell } from "@/components/mobile-shell";
import { useIdentity } from "@/lib/identity";
import { useDeviceKey } from "@/lib/use-device-key";
import { getQuizLeaderboard, getQuizPlay } from "@/lib/quiz.functions";
import { QUIZ_BANK_LIST } from "@/lib/quiz-bank";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/quizzes/$id/leaderboard")({
  head: ({ params }) =>
    pageHead({
      title: "Quiz leaderboard",
      description: "See how you rank against other quiz participants.",
      path: `/quizzes/${params.id}/leaderboard`,
    }),
  component: QuizLeaderboardPage,
});

function QuizLeaderboardPage() {
  const { id } = Route.useParams();
  const identity = useIdentity();
  const fetchBoard = useServerFn(getQuizLeaderboard);
  const fetchPlay = useServerFn(getQuizPlay);

  const { deviceKey, hydrated: deviceHydrated } = useDeviceKey();

  const meta = QUIZ_BANK_LIST.find((q) => q.id === id);

  const playQ = useQuery({
    queryKey: ["quiz-play", id, deviceKey],
    queryFn: () => fetchPlay({ data: { quizId: id, deviceKey } }),
    enabled: !!id,
  });

  const boardQ = useQuery({
    queryKey: ["quiz-leaderboard", id],
    queryFn: () => fetchBoard({ data: { quizId: id } }),
    enabled: !!id,
  });

  const rows = boardQ.data ?? [];
  const userRow = findUserRow(rows, identity.uniqueId);
  const participated = !!playQ.data?.previousAttempt;
  const title = playQ.data?.quiz.title ?? meta?.title ?? "Quiz";

  return (
    <MobileShell immersive className="earn-gold quiz-arena">
      <QuizGamingShell>
        <QuizGamingHeader
          title="Leaderboard"
          subtitle="Check your position"
          backTo="/quizzes/$id/"
          backParams={{ id }}
        />

        <div className={"px-5 pb-32 pt-2 " + (userRow && userRow.rank > 3 ? "pb-28" : "")}>
          <p className="mb-4 text-center text-[12px] font-medium text-[var(--arena-muted)]">{title}</p>

          {boardQ.isLoading ? (
            <div className="grid place-items-center py-20">
              <Loader2 className="h-6 w-6 animate-spin text-red-400" />
            </div>
          ) : (
            <>
              {!participated ? (
                <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-[13px] font-medium text-red-200">
                  You haven&apos;t played yet — complete the quiz to claim your rank!
                </div>
              ) : null}

              <QuizLeaderboardPodium rows={rows} highlightId={identity.uniqueId} />

              {rows.length > 3 ? (
                <section className="mt-6">
                  <QuizSectionTitle>Quiz leaderboard</QuizSectionTitle>
                  <QuizLeaderboardList rows={rows} highlightId={identity.uniqueId} startRank={4} />
                </section>
              ) : null}

              {rows.length > 0 ? (
                <p className="mt-6 text-center text-[11px] text-[#9ca3b8]">
                  Ties broken by fastest completion time.
                </p>
              ) : null}
            </>
          )}
        </div>

        {userRow && userRow.rank > 3 ? <QuizLeaderboardStickyYou row={userRow} /> : null}
      </QuizGamingShell>
    </MobileShell>
  );
}
