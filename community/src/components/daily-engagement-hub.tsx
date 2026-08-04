import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, Flame, Loader2, Sparkles } from "lucide-react";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import { LevelBadge } from "@/components/level-badge";
import { useEngagementHub } from "@/lib/use-engagement-hub";
import { useResolvedUniqueId } from "@/lib/identity";
import { useHydrated } from "@/lib/use-hydrated";
import { hasCachedProfile, isSignedOut } from "@/lib/session";

/** Compact home-feed teaser — full experience lives at /daily */
export function DailyEngagementHub() {
  const hydrated = useHydrated();
  const uid = useResolvedUniqueId();
  const { hub, hubRefreshing, celebration, claimM } = useEngagementHub();

  // localStorage only after hydrate — reading it during SSR/hydration → #418
  if (!hydrated) return null;
  if (isSignedOut() || (!uid && !hasCachedProfile())) return null;

  const missionPct = hub.missionsTotal > 0 ? Math.round((hub.missionsDone / hub.missionsTotal) * 100) : 0;

  return (
    <section className="px-5 pb-3 pt-2">
      {celebration ? (
        <div className="mb-2 rounded-xl border border-lime/25 bg-lime/10 px-3 py-2 text-center">
          <p className="text-[13px] font-semibold text-lime">{celebration}</p>
        </div>
      ) : null}

      <div
        className={`gaming-mission-card overflow-hidden rounded-2xl transition-opacity ${hubRefreshing ? "opacity-90" : ""}`}
      >
        <div className="flex items-center gap-3 p-3.5">
          <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/[0.06]">
            <svg className="absolute inset-0 h-12 w-12 -rotate-90" viewBox="0 0 48 48" aria-hidden>
              <circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" className="text-white/10" strokeWidth="3" />
              <circle
                cx="24"
                cy="24"
                r="18"
                fill="none"
                stroke="currentColor"
                className={hub.allMissionsComplete ? "text-lime" : "text-orange"}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${(missionPct / 100) * 113} 113`}
              />
            </svg>
            <Flame className="h-4 w-4 text-orange" strokeWidth={2} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <LevelBadge level={hub.level} size="sm" />
              <span className="text-[14px] font-semibold text-foreground">{hub.levelTitle}</span>
              <span className="text-[12px] tabular-nums text-lime">· {hub.streak}d streak</span>
            </div>
            <p className="mt-0.5 truncate text-[12px] text-ink-muted">
              {hub.allMissionsComplete
                ? "All objectives complete — legendary run"
                : !hub.checkedInToday
                  ? `Check in (+${hub.checkInReward}) · ${hub.coinsLeftToday} coins left today`
                  : `${hub.missionsDone}/${hub.missionsTotal} objectives · ${hub.coinsLeftToday} coins left`}
            </p>
          </div>

          {!hub.checkedInToday ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                claimM.mutate();
              }}
              disabled={claimM.isPending}
              className="gaming-mission-cta inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] disabled:opacity-60"
            >
              {claimM.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <Sparkles className="h-3 w-3" />
                  +{hub.checkInReward}
                  <img src={goldCoin} alt="" className="h-3 w-3" />
                </>
              )}
            </button>
          ) : (
            <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-lime/25 bg-lime/10 px-2.5 text-[10px] font-bold text-lime">
              <Check className="h-3 w-3" strokeWidth={3} />
              Done
            </span>
          )}
        </div>

        <div className="px-4 pb-3">
          <div className="h-1 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="gaming-progress-bar h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.max(missionPct, hub.checkedInToday ? 8 : 4)}%` }}
            />
          </div>
        </div>

        <Link
          to="/daily"
          className="flex items-center justify-between border-t border-white/[0.08] px-4 py-2.5 text-[12px] active:bg-white/[0.04]"
        >
          <span className="font-semibold text-foreground">Open daily missions</span>
          <span className="inline-flex items-center gap-0.5 font-medium text-lime">
            Rewards & streak
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
          </span>
        </Link>
      </div>
    </section>
  );
}
