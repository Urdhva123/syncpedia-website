import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Trophy } from "lucide-react";
import { GlobalQuizLeaderboard } from "@/components/global-quiz-leaderboard";
import { QuizLeaderboard } from "@/components/quiz-leaderboard";
import { QuizGamingHeader, QuizGamingShell, QuizSectionTitle } from "@/components/quiz-gaming-ui";
import { MobileShell } from "@/components/mobile-shell";
import { useIdentity } from "@/lib/identity";
import { getAllQuizLeaderboards } from "@/lib/quiz.functions";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/leaderboard")({
  head: () =>
    pageHead({
      title: "Quiz Leaderboard",
      description: "Top scores across all Syncpedia technology quizzes.",
      path: "/leaderboard",
    }),
  component: LeaderboardPage,
});

function LeaderboardPage() {
  const identity = useIdentity();
  const fetchBoards = useServerFn(getAllQuizLeaderboards);
  const boardsQ = useQuery({
    queryKey: ["quiz-leaderboard", "all"],
    queryFn: () => fetchBoards(),
    staleTime: 30_000,
  });

  const data = boardsQ.data;
  const hasScores =
    (data?.global.length ?? 0) > 0 || (data?.byQuiz.some((q) => q.rows.length) ?? false);

  return (
    <MobileShell className="quiz-arena">
      <QuizGamingShell>
        <QuizGamingHeader
          title="Quiz leaderboard"
          subtitle="All quiz results · ranked by total marks"
          backTo="/quizzes"
          backSearch={{ tab: "quizzes" }}
          right={
            <Link
              to="/quizzes"
              search={{ tab: "quizzes" }}
              className="quiz-arena-enter-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white"
            >
              Play
            </Link>
          }
        />

        <div className="px-5 pb-24 pt-2">
          {boardsQ.isLoading ? (
            <div className="grid place-items-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-red-400" />
            </div>
          ) : !hasScores ? (
            <div className="quiz-arena-card px-5 py-10 text-center">
              <Trophy className="mx-auto h-10 w-10 text-[#5b6678]" />
              <p className="mt-3 text-[15px] font-bold text-[#243447]">No scores yet</p>
              <p className="mt-1 text-[13px] text-[#5b6678]">Complete quizzes to climb the leaderboard.</p>
              <Link
                to="/quizzes"
                search={{ tab: "quizzes" }}
                className="quiz-arena-enter-btn mt-5 inline-block rounded-xl px-5 py-2.5 text-[14px] font-bold text-white"
              >
                Browse quizzes
              </Link>
            </div>
          ) : (
            <>
              <section>
                <QuizSectionTitle>Overall ranking</QuizSectionTitle>
                <p className="mb-3 text-[12px] text-[#5b6678]">Total marks across all quizzes completed</p>
                <GlobalQuizLeaderboard
                  rows={data?.global ?? []}
                  highlightId={identity.uniqueId}
                  variant="arena"
                />
              </section>

              <section className="mt-10">
                <QuizSectionTitle>By quiz</QuizSectionTitle>
                <p className="mb-4 text-[12px] text-[#5b6678]">Top 10 per quiz · ties broken by fastest time</p>
                <ul className="space-y-4">
                  {(data?.byQuiz ?? []).map((quiz) => (
                    <li key={quiz.quizId} className="quiz-arena-card p-4">
                      <Link
                        to="/quizzes/$id/leaderboard"
                        params={{ id: quiz.quizId }}
                        className="flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-bold text-[#243447]">{quiz.title}</p>
                          <p className="text-[11px] text-[#5b6678]">
                            {quiz.rows.length ? `${quiz.rows.length} ranked` : "No scores yet"}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wide text-lime-300">
                          View
                        </span>
                      </Link>
                      {quiz.rows.length > 0 ? (
                        <div className="mt-3">
                          <QuizLeaderboard rows={quiz.rows} highlightId={identity.uniqueId} />
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </div>
      </QuizGamingShell>
    </MobileShell>
  );
}
