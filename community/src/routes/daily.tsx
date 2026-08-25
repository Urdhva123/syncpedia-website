import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowLeft, Check, GraduationCap, Loader2, Sparkles, Star, Target } from "lucide-react";
import { useEffect } from "react";
import { FireFlame } from "@/components/fire-flame";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import { LevelBadge } from "@/components/level-badge";
import { AchievementsLink, MissionRow, SpotlightCard } from "@/components/daily-engagement-parts";
import { CinematicTabIntro, EARN_TAB_BACKGROUNDS, preloadEarnTabBackgrounds } from "@/components/cinematic-tab-intro";
import { EarnGoldPoster } from "@/components/earn-gold-poster";
import { MobileShell } from "@/components/mobile-shell";
import type { EngagementHub } from "@/lib/engagement.functions";
import { pageHead } from "@/lib/seo";
import { useEarningsEnabled } from "@/lib/use-feature-flags";
import { useEngagementHub } from "@/lib/use-engagement-hub";
import { hasCachedProfile, isSignedOut } from "@/lib/session";
import { useHydrated } from "@/lib/use-hydrated";

export const Route = createFileRoute("/daily")({
  head: () =>
    pageHead({
      title: "Daily progress",
      description: "Track your streak, complete today's objectives, and earn Syncpedia coins.",
      path: "/daily",
    }),
  component: DailyRouteGate,
});

function DailyRouteGate() {
  const earningsEnabled = useEarningsEnabled();
  if (!earningsEnabled) return <Navigate to="/" />;
  return <DailyPage />;
}

function DailyPage() {
  const hydrated = useHydrated();
  const { uid, hub, hubRefreshing, celebration, claimM } = useEngagementHub();

  useEffect(() => {
    preloadEarnTabBackgrounds();
  }, []);

  // Match SSR: never read localStorage until after mount (avoids React #418).
  if (!hydrated) {
    return (
      <MobileShell immersive className="earn-gold quiz-arena">
        <div className="grid min-h-[40vh] place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
        </div>
      </MobileShell>
    );
  }

  if (isSignedOut() || (!uid && !hasCachedProfile())) {
    return (
      <MobileShell immersive className="earn-gold quiz-arena">
        <header className="sticky top-0 z-30 border-b border-hairline bg-background/95 px-4 py-3 backdrop-blur pt-[max(env(safe-area-inset-top),12px)]">
          <Link to="/" className="inline-flex items-center gap-2 text-[14px] font-medium text-foreground">
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            Back
          </Link>
        </header>
        <div className="px-5 py-16 text-center">
          <p className="font-serif text-[22px] tracking-tight text-foreground">Sign in to track progress</p>
          <p className="mt-2 text-[14px] text-ink-muted">Your daily objectives and streak live here.</p>
        </div>
      </MobileShell>
    );
  }

  const dailyMissions = hub.missions.filter((m) => m.id !== "checkin");
  const missionPct = hub.missionsTotal > 0 ? Math.round((hub.missionsDone / hub.missionsTotal) * 100) : 0;

  return (
    <MobileShell immersive className="earn-gold quiz-arena">
      <CinematicTabIntro tab="daily" backgroundImage={EARN_TAB_BACKGROUNDS.daily}>
      <header className="sticky top-0 z-30 border-b border-hairline bg-background/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3 pt-[max(env(safe-area-inset-top),12px)]">
          <Link
            to="/"
            className="gaming-chrome-btn grid h-9 w-9 place-items-center rounded-full"
            aria-label="Back"
          >
            <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">Syncpedia</p>
            <h1 className="text-[20px] font-bold leading-tight tracking-tight text-[var(--arena-text)]">Daily progress</h1>
          </div>
          <Link to="/coins" className="text-[12px] font-bold text-[var(--arena-gold)]">
            Wallet
          </Link>
        </div>
      </header>

      <div className={`px-5 pb-32 pt-5 transition-opacity ${hubRefreshing ? "opacity-90" : ""}`}>
        {celebration ? (
          <div className="mb-4 rounded-2xl border border-[var(--arena-gold)]/30 bg-[var(--arena-gold)]/12 px-4 py-3 text-center">
            <p className="text-[13px] font-semibold text-[var(--arena-gold)]">{celebration}</p>
          </div>
        ) : null}

        <EarnGoldPoster variant="daily" ctaTo="/quizzes" ctaLabel="Exit the arena" />
        <ProgressHero hub={hub} missionPct={missionPct} claimPending={claimM.isPending} onClaim={() => claimM.mutate()} />

        {hub.quizOfTheDay || hub.certOfTheDay ? (
          <section className="mt-8">
            <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--arena-muted)]">Recommended today</h2>
            <div className="mt-3 space-y-3">
              {hub.quizOfTheDay ? (
                <SpotlightCard
                  to="/quizzes/$id"
                  params={{ id: hub.quizOfTheDay.id }}
                  label="Quiz"
                  title={hub.quizOfTheDay.title}
                  coins={hub.quizOfTheDay.coins}
                  icon={Target}
                />
              ) : null}
              {hub.certOfTheDay ? (
                <SpotlightCard
                  to="/courses/$id"
                  params={{ id: hub.certOfTheDay.id }}
                  label="Certification"
                  title={hub.certOfTheDay.title}
                  coins={hub.certOfTheDay.coins}
                  icon={GraduationCap}
                />
              ) : null}
            </div>
          </section>
        ) : null}

        {dailyMissions.length > 0 ? (
          <section className="mt-8">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--arena-muted)]">Today&apos;s objectives</h2>
                <p className="mt-1 text-[13px] font-medium text-[var(--arena-muted)]">
                  {hub.missionsDone} of {hub.missionsTotal} complete
                </p>
              </div>
              <p className="text-[13px] font-bold tabular-nums text-[var(--arena-gold)]">{hub.coinsLeftToday} coins left</p>
            </div>
            <div className="mt-3 space-y-2.5">
              {dailyMissions.map((m) => (
                <MissionRow key={m.id} mission={m} />
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-8">
          {!hub.perfectDayClaimed && hub.missionsDone >= hub.missionsTotal - 1 && !hub.allMissionsComplete ? (
            <div className="social-card flex items-start gap-3 px-4 py-4">
              <Star className="mt-0.5 h-4 w-4 shrink-0 text-[var(--arena-gold)]" strokeWidth={1.75} />
              <div>
                <p className="text-[14px] font-medium text-foreground">Complete all objectives</p>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Finish the remaining mission for a{" "}
                  <span className="font-semibold text-foreground">+{hub.dailyCompleteBonus} coin</span> completion bonus.
                </p>
              </div>
            </div>
          ) : hub.allMissionsComplete ? (
            <div className="rounded-2xl border border-[var(--arena-gold)]/25 bg-[var(--arena-gold)]/10 px-4 py-4 text-center">
              <p className="text-[14px] font-bold text-[var(--arena-gold)]">All objectives complete for today</p>
              {hub.perfectDayClaimed ? (
                <p className="mt-1 text-[13px] text-ink-muted">+{hub.dailyCompleteBonus} completion bonus earned</p>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="mt-8 grid grid-cols-2 gap-2.5">
          <StatCell label="Quizzes" value={hub.stats.quizzesCompleted} />
          <StatCell label="Questions" value={hub.stats.questionsAsked} />
          <StatCell label="Events" value={hub.stats.eventsAttended} />
          <StatCell label="Balance" value={hub.stats.coinBalance} suffix="coins" />
        </section>

        <div className="mt-4">
          <AchievementsLink count={hub.achievementsUnlocked} />
        </div>
      </div>
      </CinematicTabIntro>
    </MobileShell>
  );
}

function ProgressHero({
  hub,
  missionPct,
  claimPending,
  onClaim,
}: {
  hub: EngagementHub;
  missionPct: number;
  claimPending: boolean;
  onClaim: () => void;
}) {
  return (
    <div className="gaming-mission-card overflow-hidden rounded-[24px] p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <LevelBadge level={hub.level} size="sm" />
            <span className="text-[15px] font-semibold text-[var(--arena-text)]">{hub.levelTitle}</span>
          </div>
          <p className="mt-3 text-[28px] font-bold leading-none tracking-tight text-[var(--arena-text)]">
            {hub.streak}
            <span className="ml-1.5 text-[15px] font-medium text-[var(--arena-muted)]">day streak</span>
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--arena-muted)]">
            {hub.allMissionsComplete
              ? "You've finished everything for today. Come back tomorrow to keep momentum."
              : !hub.checkedInToday
                ? `Start with your check-in (+${hub.checkInReward} coins), then work through today's objectives.`
                : `${hub.coinsLeftToday} coins still available today · ${hub.missionsDone}/${hub.missionsTotal} objectives done`}
          </p>
        </div>
        <FireFlame className="h-10 w-8" />
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[var(--arena-muted)]">
          <span>Level progress</span>
          <span className="tabular-nums text-[var(--arena-text)]">{hub.xpPct}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--arena-border)]">
          <div className="gaming-progress-bar h-full rounded-full transition-all" style={{ width: `${Math.max(hub.xpPct, 4)}%` }} />
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-[var(--arena-muted)]">
          <span>Today's objectives</span>
          <span className="font-semibold text-[var(--arena-gold)]">{missionPct}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--arena-border)]">
          <div className="gaming-progress-bar h-full rounded-full transition-all opacity-90" style={{ width: `${Math.max(missionPct, 4)}%` }} />
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3">
        {!hub.checkedInToday ? (
          <button
            type="button"
            onClick={onClaim}
            disabled={claimPending}
            className="gaming-mission-cta inline-flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-[14px] disabled:opacity-60"
          >
            {claimPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Sparkles className="h-4 w-4" strokeWidth={2} />
                Check in · +{hub.checkInReward}
                <img src={goldCoin} alt="" className="h-4 w-4" />
              </>
            )}
          </button>
        ) : (
          <span className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[var(--arena-gold)]/30 bg-[var(--arena-gold)]/12 py-3 text-[13px] font-bold text-[var(--arena-gold)]">
            <Check className="h-4 w-4" strokeWidth={2.5} />
            Checked in today
          </span>
        )}
      </div>
    </div>
  );
}

function StatCell({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  return (
    <div className="rounded-2xl border border-[var(--arena-border)] bg-[var(--arena-card)] px-4 py-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.35)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--arena-muted)]">{label}</p>
      <p className="mt-1 text-[20px] font-bold tabular-nums tracking-tight text-[var(--arena-gold)]">
        {value}
        {suffix ? <span className="ml-1 text-[11px] font-medium text-[var(--arena-muted)]">{suffix}</span> : null}
      </p>
    </div>
  );
}
