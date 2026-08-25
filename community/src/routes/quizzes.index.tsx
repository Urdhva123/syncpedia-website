import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { CoinPill } from "@/components/coin-pill";
import {
  CinematicTabIntro,
  EARN_TAB_BACKGROUNDS,
  preloadEarnTabBackgrounds,
} from "@/components/cinematic-tab-intro";
import { EarnGoldPoster } from "@/components/earn-gold-poster";
import {
  GigArenaStatsStrip,
  GigEarnHeroBanner,
  GigListCard,
  QuizArenaStatsStrip,
  QuizArenaTabs,
  QuizEarnHeroBanner,
  QuizListCard,
  QuizSectionTitle,
} from "@/components/quiz-gaming-ui";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MobileShell, MobileHeader } from "@/components/mobile-shell";
import { listGigs } from "@/lib/communities.functions";
import { listQuizzes } from "@/lib/social.functions";
import { getMyQuizStatuses } from "@/lib/quiz.functions";
import { QUIZ_BANK_LIST } from "@/lib/quiz-bank";
import { useCoinDisplay } from "@/lib/use-coin-display";
import { useEarningsEnabled } from "@/lib/use-feature-flags";
import { pageHead } from "@/lib/seo";

const DEVICE_KEY = "syncpedia_device_key";

export const Route = createFileRoute("/quizzes/")({
  head: () =>
    pageHead({
      title: "Quizzes & Earnings",
      description: "Take quizzes, complete gigs, and earn Syncpedia coins in your community.",
      path: "/quizzes",
    }),
  validateSearch: (s: Record<string, unknown>) => ({
    tab: s.tab === "gigs" ? ("gigs" as const) : ("quizzes" as const),
  }),
  component: EarnRouteGate,
});

function EarnRouteGate() {
  const earningsEnabled = useEarningsEnabled();
  if (!earningsEnabled) return <Navigate to="/" />;
  return <EarnPage />;
}

function EarnPage() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const coins = useCoinDisplay();
  const setTab = (t: "quizzes" | "gigs") =>
    navigate({ search: { tab: t }, replace: true });

  const listG = useServerFn(listGigs);
  const gigsQ = useQuery({ queryKey: ["public", "gigs"], queryFn: () => listG() });
  const gigs = gigsQ.data ?? [];

  const listQ = useServerFn(listQuizzes);
  const quizzesQ = useQuery({
    queryKey: ["public", "quizzes"],
    queryFn: () => listQ(),
    initialData: QUIZ_BANK_LIST,
    staleTime: 60_000,
  });
  const quizzes = quizzesQ.data ?? QUIZ_BANK_LIST;

  const hydrated = useHydrated();
  const [deviceKey, setDeviceKey] = useState("");
  useEffect(() => {
    try {
      setDeviceKey(localStorage.getItem(DEVICE_KEY) ?? "");
    } catch {
      setDeviceKey("");
    }
  }, []);
  const fetchStatuses = useServerFn(getMyQuizStatuses);
  const statusesQ = useQuery({
    queryKey: ["my-quiz-statuses", deviceKey],
    queryFn: () => fetchStatuses({ data: { deviceKey } }),
    enabled: hydrated && !!deviceKey,
    staleTime: 30_000,
  });
  const statusByQuiz = new Map((statusesQ.data ?? []).map((s) => [s.quizId, s]));

  const maxQuizCoins = Math.max(...quizzes.map((q) => q.coins), 0);
  const completedCount = (statusesQ.data ?? []).length;
  const totalPoolCoins = quizzes.reduce((s, q) => s + q.coins, 0);
  const firstUnplayedIdx = quizzes.findIndex((q) => !statusByQuiz.has(q.id));

  const maxGigPay = Math.max(...gigs.map((g) => g.pay), 0);
  const totalGigPay = gigs.reduce((s, g) => s + g.pay, 0);
  const totalGigCoins = gigs.reduce((s, g) => s + g.coins, 0);

  useEffect(() => {
    preloadEarnTabBackgrounds();
  }, []);

  return (
    <MobileShell className={tab === "gigs" ? "earn-gold quiz-arena quiz-arena--gigs" : "earn-gold quiz-arena"}>
      <CinematicTabIntro key={tab} tab={tab} backgroundImage={EARN_TAB_BACKGROUNDS[tab]}>
      <MobileHeader
        title={tab === "quizzes" ? "Quizzes" : "Gigs"}
        subtitle={
          tab === "quizzes" ? "Compete · rank · earn" : "Apply · deliver · earn"
        }
        className="!border-[rgba(232,197,71,0.16)] !bg-[#0a0a0a]/92"
        left={
          <Link
            to="/"
            aria-label="Back"
            className="grid h-9 w-9 place-items-center rounded-full border border-[rgba(232,197,71,0.28)] bg-[rgba(232,197,71,0.1)] text-[#e8c547] active:scale-95"
          >
            <ChevronLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
          </Link>
        }
        right={<CoinPill amount={coins.headerAmount} mode={coins.mode} />}
      />

      <div className="cine-tab-switcher relative z-[45] px-5 pt-4">
        <QuizArenaTabs tab={tab} onQuizzes={() => setTab("quizzes")} onGigs={() => setTab("gigs")} />
      </div>

      <div className="mt-4 px-5 pb-8">
        {tab === "quizzes" ? (
          <>
            <EarnGoldPoster variant="quizzes" ctaTo="/daily" ctaLabel="Enter the arena" />
            <QuizEarnHeroBanner
              maxCoins={maxQuizCoins}
              completed={completedCount}
              total={quizzes.length}
            />
            <QuizArenaStatsStrip
              total={quizzes.length}
              completed={completedCount}
              totalCoins={totalPoolCoins}
            />
            {quizzes.length === 0 && (
              <p className="px-1 py-10 text-center text-[13px] text-ink-muted">
                {quizzesQ.isFetching && !quizzesQ.data?.length
                  ? "Loading…"
                  : quizzesQ.isError
                    ? "Could not load quizzes. Pull to refresh."
                    : "No quizzes yet."}
              </p>
            )}
            {quizzes.length > 0 ? <QuizSectionTitle>All challenges</QuizSectionTitle> : null}
            {quizzes.map((q, i) => {
              const status = statusByQuiz.get(q.id);
              const participated = !!status;
              return (
                <QuizListCard
                  key={q.id}
                  id={q.id}
                  title={q.title}
                  questionsCount={q.questions_count}
                  minutes={q.minutes}
                  coins={q.coins}
                  difficulty={q.difficulty}
                  participated={participated}
                  pct={status?.pct}
                  quizIndex={i}
                  featured={i === firstUnplayedIdx}
                />
              );
            })}
          </>
        ) : (
          <>
            <EarnGoldPoster variant="gigs" ctaTo="/coins" ctaLabel="View earnings" />
            <GigEarnHeroBanner
              openCount={gigs.length}
              maxPay={maxGigPay}
              totalCoins={totalGigCoins}
            />
            <GigArenaStatsStrip
              open={gigs.length}
              totalPay={totalGigPay}
              totalCoins={totalGigCoins}
            />
            {gigs.length === 0 && (
              <p className="px-1 py-10 text-center text-[13px] text-ink-muted">
                {gigsQ.isLoading ? "Loading…" : "No gigs yet."}
              </p>
            )}
            {gigs.length > 0 ? <QuizSectionTitle>All gigs</QuizSectionTitle> : null}
            {gigs.map((g, i) => (
              <GigListCard
                key={g.id}
                id={g.id}
                title={g.title}
                poster={g.poster}
                communitySlug={g.community_slug}
                location={g.location}
                duration={g.duration}
                pay={g.pay}
                coins={g.coins}
                gigIndex={i}
                featured={i === 0}
              />
            ))}
          </>
        )}
      </div>
      </CinematicTabIntro>
    </MobileShell>
  );
}
