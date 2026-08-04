import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Calendar, Check, ChevronRight, Crown, Flame, MapPin, Sparkles, Trophy, Wallet, Zap } from "lucide-react";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import { quizTop3Bonus } from "@/lib/quiz-utils";

export function QuizGamingShell({ children }: { children: ReactNode }) {
  return <div className="quiz-arena min-h-full">{children}</div>;
}

export function QuizGamingHeader({
  title,
  subtitle,
  backTo,
  backParams,
  backSearch,
  right,
}: {
  title: string;
  subtitle?: string;
  backTo: string;
  backParams?: Record<string, string>;
  backSearch?: Record<string, string>;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#1a1a26]/90 backdrop-blur-md">
      <div className="flex items-center gap-2 px-3 py-2.5 pt-[max(env(safe-area-inset-top),10px)]">
        <Link
          to={backTo}
          params={backParams}
          search={backSearch}
          className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/10 text-white active:bg-white/15"
          aria-label="Back"
        >
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold text-white">{title}</p>
          {subtitle ? <p className="truncate text-[11px] text-[#d0d0e0]">{subtitle}</p> : null}
        </div>
        {right}
      </div>
    </header>
  );
}

function difficultyStyle(d?: string) {
  const dlc = (d ?? "easy").toLowerCase();
  if (dlc === "hard") return "text-[#f0a090]";
  if (dlc === "medium") return "text-[#e8d5a3]";
  return "text-[#a8c4a0]";
}

/** Fake-but-stable “players live” from quiz id */
function livePlayers(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i) * (i + 7)) % 997;
  return 180 + (h % 820);
}

export function QuizArenaStatsStrip({
  total,
  completed,
  totalCoins,
}: {
  total: number;
  completed: number;
  totalCoins: number;
}) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="mb-5 grid grid-cols-3 gap-2">
      {[
        { label: "Completed", value: `${completed}/${total}`, icon: Check },
        { label: "Progress", value: `${pct}%`, icon: Flame },
        { label: "Pool", value: `+${totalCoins}`, icon: Trophy, coin: true },
      ].map(({ label, value, icon: Icon, coin }) => (
        <div key={label} className="quiz-arena-stat-pill rounded-2xl px-2.5 py-3 text-center">
          <Icon className="mx-auto h-3.5 w-3.5 text-[#8f8982]" strokeWidth={1.75} />
          <p className="mt-1.5 flex items-center justify-center gap-0.5 text-[15px] font-semibold tabular-nums tracking-tight text-white">
            {value}
            {coin ? <img src={goldCoin} alt="" className="h-3 w-3" /> : null}
          </p>
          <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[#8f8982]">{label}</p>
        </div>
      ))}
    </div>
  );
}

export function QuizEarnHeroBanner({
  maxCoins,
  completed,
  total,
}: {
  maxCoins: number;
  completed?: number;
  total?: number;
}) {
  return (
    <div className="quiz-arena-premium relative mb-5 overflow-hidden rounded-[1.15rem] border border-white/[0.08] p-5 text-white">
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-[0.12em] text-[#8f8982]">Quiz series</p>
          <p className="mt-2 text-[22px] font-semibold leading-[1.1] tracking-tight text-[#f4f1ec]">
            Win up to <span className="text-[#e879f9]">+{maxCoins}</span> coins
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[#8f8982]">
            Top 3 on each quiz earn a bonus. Fastest time wins ties.
          </p>
          {total != null && completed != null ? (
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-[#e879f9] transition-all"
                style={{ width: `${total > 0 ? (completed / total) * 100 : 0}%` }}
              />
            </div>
          ) : null}
        </div>
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/[0.08] bg-[#1c1c1c]">
          <img src={goldCoin} alt="" className="h-8 w-8" />
        </div>
      </div>

      <div className="relative mt-5 flex gap-2">
        <Link
          to="/leaderboard"
          className="quiz-arena-enter-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] text-white active:scale-[0.98]"
        >
          <Crown className="h-3.5 w-3.5" />
          Leaderboard
        </Link>
        <Link
          to="/daily"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-transparent py-2.5 text-[13px] font-semibold text-[#f4f1ec]/90 active:scale-[0.98]"
        >
          <Flame className="h-3.5 w-3.5 text-[#e879f9]" />
          Daily
        </Link>
      </div>
    </div>
  );
}

export function QuizChallengeHero({
  title,
  questionsCount,
  minutes,
  coins,
  participated,
  pct,
  quizIndex,
}: {
  title: string;
  questionsCount: number;
  minutes: number;
  coins: number;
  participated: boolean;
  pct?: number;
  quizIndex?: number;
}) {
  const dayLabel = quizIndex != null ? `Q${quizIndex + 1}` : "GO";
  return (
    <div className="quiz-arena-hero p-4">
      <div className="relative flex gap-3">
        <div className="quiz-arena-lime-badge grid h-[72px] w-[72px] shrink-0 place-items-center rounded-2xl text-[22px] leading-none shadow-lg">
          {dayLabel}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">Quiz series</p>
          <p className="mt-0.5 text-[15px] font-extrabold leading-tight text-white">{title}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-semibold text-white/90">
            <span className="rounded-md bg-black/25 px-2 py-0.5">{questionsCount} Q</span>
            <span className="rounded-md bg-black/25 px-2 py-0.5">~{minutes} min</span>
            {participated ? (
              <span className="rounded-md bg-lime-400/90 px-2 py-0.5 text-black">Done · {pct}%</span>
            ) : (
              <span className="rounded-md bg-red-500/80 px-2 py-0.5">Live now</span>
            )}
          </div>
        </div>
      </div>
      {coins > 0 ? (
        <div className="relative mt-3 rounded-xl bg-black/30 p-2.5">
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/60">Top 3 win bonus</p>
          <div className="mt-1.5 flex gap-2">
            <PrizeChip rank={1} coins={quizTop3Bonus(1, coins)} />
            <PrizeChip rank={2} coins={quizTop3Bonus(2, coins)} />
            <PrizeChip rank={3} coins={quizTop3Bonus(3, coins)} />
          </div>
          <p className="mt-2 text-[9px] text-white/50">Tie? Fastest time wins.</p>
        </div>
      ) : null}
    </div>
  );
}

function PrizeChip({ rank, coins }: { rank: 1 | 2 | 3; coins: number }) {
  const colors =
    rank === 1 ? "from-yellow-400 to-amber-500 text-black" : rank === 2 ? "from-slate-300 to-slate-400 text-black" : "from-amber-600 to-amber-700 text-white";
  return (
    <div className="flex flex-1 flex-col items-center rounded-lg bg-white/10 px-1 py-1.5">
      <span className={"grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br text-[10px] font-black " + colors}>
        {rank}
      </span>
      <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-white">
        +{coins}
        <img src={goldCoin} alt="" className="h-2.5 w-2.5" />
      </span>
    </div>
  );
}

export function QuizParticipationBadge({ participated, pct }: { participated: boolean; pct?: number }) {
  if (participated) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-lime-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white/90">
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
        Completed{pct != null ? ` · ${pct}%` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-red-300">
      <Zap className="h-3.5 w-3.5" fill="currentColor" />
      Not played yet
    </span>
  );
}

export function QuizScoreCard({
  pct,
  score,
  maxScore,
  rank,
  durationSec,
}: {
  pct: number;
  score: number;
  maxScore: number;
  rank?: number;
  durationSec?: number;
}) {
  return (
    <div className="quiz-arena-card relative overflow-hidden p-4">
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-orange/15 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#d0d0e0]">Your score</p>
          <p className="mt-1 text-[42px] font-black leading-none tracking-tight text-white">{pct}%</p>
          <p className="mt-1 text-[13px] text-[#d0d0e0]">
            {score}/{maxScore} marks
            {durationSec ? ` · ${durationSec}s` : ""}
          </p>
        </div>
        {rank ? (
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-center">
            <Crown className="mx-auto h-4 w-4 text-amber-300" />
            <p className="mt-0.5 text-[20px] font-black tabular-nums text-white">#{rank}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function QuizArenaBottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-7xl max-sm:max-w-[430px] border-t border-white/10 bg-[#1a1a26]/95 px-5 py-4 backdrop-blur-md pb-[max(1rem,env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}

export function QuizArenaBtn({
  variant,
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant: "primary" | "outline" | "completed";
}) {
  const base =
    variant === "primary"
      ? "quiz-arena-btn-primary"
      : variant === "outline"
        ? "quiz-arena-btn-outline"
        : "quiz-arena-btn-completed";
  return (
    <button
      type="button"
      className={`flex flex-1 items-center justify-center gap-2 py-3.5 text-[14px] disabled:opacity-50 ${base} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function QuizArenaLinkBtn({
  to,
  params,
  children,
}: {
  to: string;
  params?: Record<string, string>;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      params={params}
      className="quiz-arena-btn-outline flex flex-1 items-center justify-center py-3.5 text-[14px]"
    >
      {children}
    </Link>
  );
}

export function QuizArenaTabs({
  tab,
  onQuizzes,
  onGigs,
}: {
  tab: "quizzes" | "gigs";
  onQuizzes: () => void;
  onGigs: () => void;
}) {
  return (
    <div className="quiz-arena-tabs relative grid grid-cols-2 rounded-2xl p-1">
      <span
        className="quiz-arena-tabs-active absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl transition-transform duration-300"
        style={{ transform: tab === "gigs" ? "translateX(100%)" : "translateX(0)" }}
      />
      <button
        type="button"
        onClick={onQuizzes}
        className={
          "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-bold transition-colors " +
          (tab === "quizzes" ? "text-white" : "text-[#d0d0e0]")
        }
      >
        <Zap className="h-3.5 w-3.5" fill={tab === "quizzes" ? "currentColor" : "none"} />
        Quizzes
      </button>
      <button
        type="button"
        onClick={onGigs}
        className={
          "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-bold transition-colors " +
          (tab === "gigs" ? "text-white" : "text-[#d0d0e0]")
        }
      >
        <Trophy className="h-3.5 w-3.5" />
        Gigs
      </button>
    </div>
  );
}

export function QuizListCard({
  title,
  questionsCount,
  minutes,
  coins,
  difficulty,
  participated,
  pct,
  quizIndex,
  id,
  featured,
}: {
  title: string;
  questionsCount: number;
  minutes: number;
  coins: number;
  difficulty?: string;
  participated: boolean;
  pct?: number;
  quizIndex: number;
  id: string;
  featured?: boolean;
}) {
  const players = livePlayers(id);
  const diffClass = difficultyStyle(difficulty);
  const indexLabel = String(quizIndex + 1).padStart(2, "0");

  return (
    <Link
      to="/quizzes/$id"
      params={{ id }}
      className={
        "quiz-arena-list-card group mb-3 block overflow-hidden rounded-[1.1rem] transition-colors active:scale-[0.99] " +
        (featured && !participated
          ? "quiz-arena-card-live"
          : participated
            ? "opacity-85"
            : "")
      }
    >
      <div className="flex gap-4 p-4">
        <div className="flex w-11 shrink-0 flex-col items-center pt-0.5">
          {!participated ? (
            <span className="text-[15px] font-semibold tabular-nums tracking-tight text-[#e879f9]">{indexLabel}</span>
          ) : (
            <span className="text-[13px] font-semibold tabular-nums text-[#a8c4a0]">{pct ?? 0}%</span>
          )}
          {featured && !participated ? (
            <span className="mt-1 text-[9px] font-medium tracking-wide text-[#8f8982]">Featured</span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-[#f4f1ec]">
                {title}
              </h3>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#8f8982]">
                <span className={"capitalize " + diffClass}>{difficulty ?? "easy"}</span>
                <span className="text-white/15">·</span>
                <span>{questionsCount} questions</span>
                <span className="text-white/15">·</span>
                <span>{minutes} min</span>
                {!participated ? (
                  <>
                    <span className="text-white/15">·</span>
                    <span>{players.toLocaleString("en-IN")} playing</span>
                  </>
                ) : (
                  <>
                    <span className="text-white/15">·</span>
                    <span className="inline-flex items-center gap-1 text-[#a8c4a0]">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                      Done
                    </span>
                  </>
                )}
              </p>
            </div>
            {coins > 0 ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold tabular-nums text-[#e8d5a3]">
                +{coins}
                <img src={goldCoin} alt="" className="h-3.5 w-3.5" />
              </span>
            ) : null}
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
            <span className="text-[12px] text-[#8f8982]">
              {participated ? "View your rank" : "Top 3 bonus available"}
            </span>
            <span
              className={
                "inline-flex items-center gap-0.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold " +
                (participated
                  ? "border border-white/[0.1] text-[#f4f1ec]/75"
                  : "quiz-arena-enter-btn text-white")
              }
            >
              {participated ? "Results" : "Enter"}
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function QuizSectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <h2 className="text-[12px] font-medium tracking-[0.08em] text-[#8f8982]">{children}</h2>
      <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
    </div>
  );
}

export function ArenaDualTabs<T extends string>({
  tab,
  onLeft,
  onRight,
  left,
  right,
}: {
  tab: T;
  onLeft: () => void;
  onRight: () => void;
  left: { id: T; label: string; icon: ReactNode; activeFill?: boolean };
  right: { id: T; label: string; icon: ReactNode };
}) {
  return (
    <div className="quiz-arena-tabs relative grid grid-cols-2 rounded-2xl p-1">
      <span
        className="quiz-arena-tabs-active absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl transition-transform duration-300"
        style={{ transform: tab === right.id ? "translateX(100%)" : "translateX(0)" }}
      />
      <button
        type="button"
        onClick={onLeft}
        className={
          "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-bold transition-colors " +
          (tab === left.id ? "text-white" : "text-[#d0d0e0]")
        }
      >
        {left.icon}
        {left.label}
      </button>
      <button
        type="button"
        onClick={onRight}
        className={
          "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-bold transition-colors " +
          (tab === right.id ? "text-white" : "text-[#d0d0e0]")
        }
      >
        {right.icon}
        {right.label}
      </button>
    </div>
  );
}

function formatPay(amount: number) {
  if (amount <= 0) return "Unpaid";
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function GigEarnHeroBanner({
  openCount,
  maxPay,
  totalCoins,
}: {
  openCount: number;
  maxPay: number;
  totalCoins: number;
}) {
  return (
    <div className="quiz-arena-premium relative mb-5 overflow-hidden rounded-[1.15rem] border border-white/[0.08] p-5 text-white">
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-[0.12em] text-[#8f8982]">Gig marketplace</p>
          <p className="mt-2 text-[22px] font-semibold leading-[1.1] tracking-tight text-[#f4f1ec]">
            Earn up to <span className="text-[#e879f9]">{formatPay(maxPay)}</span>
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[#8f8982]">
            {openCount} open gig{openCount === 1 ? "" : "s"} · +{totalCoins} coins on delivery
          </p>
        </div>
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/[0.08] bg-[#1c1c1c]">
          <Wallet className="h-7 w-7 text-[#e879f9]" strokeWidth={1.5} />
        </div>
      </div>
      <div className="relative mt-5 flex gap-2">
        <Link
          to="/coins"
          className="quiz-arena-enter-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] text-white active:scale-[0.98]"
        >
          <Trophy className="h-3.5 w-3.5" />
          My earnings
        </Link>
        <Link
          to="/daily"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-transparent py-2.5 text-[13px] font-semibold text-[#f4f1ec]/90 active:scale-[0.98]"
        >
          <Flame className="h-3.5 w-3.5 text-[#e879f9]" />
          Daily
        </Link>
      </div>
    </div>
  );
}

export function GigArenaStatsStrip({
  open,
  totalPay,
  totalCoins,
}: {
  open: number;
  totalPay: number;
  totalCoins: number;
}) {
  return (
    <div className="mb-5 grid grid-cols-3 gap-2">
      {[
        { label: "Open", value: String(open), icon: Zap },
        { label: "Pay pool", value: totalPay > 0 ? formatPay(totalPay) : "—", icon: Wallet },
        { label: "Coins", value: `+${totalCoins}`, icon: Trophy, coin: true },
      ].map(({ label, value, icon: Icon, coin }) => (
        <div key={label} className="quiz-arena-stat-pill rounded-2xl px-2.5 py-3 text-center">
          <Icon className="mx-auto h-3.5 w-3.5 text-[#8f8982]" strokeWidth={1.75} />
          <p className="mt-1.5 flex items-center justify-center gap-0.5 text-[13px] font-semibold tabular-nums tracking-tight text-white">
            {value}
            {coin ? <img src={goldCoin} alt="" className="h-3 w-3" /> : null}
          </p>
          <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[#8f8982]">{label}</p>
        </div>
      ))}
    </div>
  );
}

export function GigListCard({
  id,
  title,
  poster,
  communitySlug,
  location,
  duration,
  pay,
  coins,
  gigIndex,
  featured,
}: {
  id: string;
  title: string;
  poster?: string;
  communitySlug?: string | null;
  location?: string;
  duration?: string;
  pay: number;
  coins: number;
  gigIndex: number;
  featured?: boolean;
}) {
  const indexLabel = String(gigIndex + 1).padStart(2, "0");

  return (
    <Link
      to="/gigs/$id"
      params={{ id }}
      className={
        "quiz-arena-list-card group mb-3 block overflow-hidden rounded-[1.1rem] transition-colors active:scale-[0.99] " +
        (featured ? "gig-arena-card-live" : "")
      }
    >
      <div className="flex gap-4 p-4">
        <div className="flex w-11 shrink-0 flex-col items-center pt-0.5">
          <span className="text-[15px] font-semibold tabular-nums tracking-tight text-[#e879f9]">{indexLabel}</span>
          {featured ? (
            <span className="mt-1 text-[9px] font-medium tracking-wide text-[#8f8982]">Featured</span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-[#f4f1ec]">
                {title}
              </h3>
              {poster ? <p className="mt-1 truncate text-[12px] text-[#8f8982]">{poster}</p> : null}
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#8f8982]">
                <span className="text-[#a8c4a0]">Open</span>
                {communitySlug ? (
                  <>
                    <span className="text-white/15">·</span>
                    <span>c/{communitySlug}</span>
                  </>
                ) : null}
                {location ? (
                  <>
                    <span className="text-white/15">·</span>
                    <span>{location}</span>
                  </>
                ) : null}
                {duration ? (
                  <>
                    <span className="text-white/15">·</span>
                    <span>{duration}</span>
                  </>
                ) : null}
              </p>
            </div>
            <div className="shrink-0 text-right">
              {pay > 0 ? (
                <p className="text-[13px] font-semibold tabular-nums text-[#e879f9]">{formatPay(pay)}</p>
              ) : null}
              {coins > 0 ? (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#e8d5a3]">
                  +{coins}
                  <img src={goldCoin} alt="" className="h-3 w-3" />
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
            <span className="text-[12px] text-[#8f8982]">Coins on delivery</span>
            <span className="quiz-arena-enter-btn inline-flex items-center gap-0.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold text-white">
              Apply
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function EventArenaHeroBanner({
  upcoming,
  freeCount,
  totalCoins,
}: {
  upcoming: number;
  freeCount: number;
  totalCoins: number;
}) {
  return (
    <div className="relative mb-4 overflow-hidden rounded-[1.35rem] border border-forest/25 bg-gradient-to-br from-forest/15 via-[#e2f0b8]/40 to-white p-[1px] shadow-[0_20px_60px_-20px_rgba(46,187,94,0.25)]">
      <div className="relative overflow-hidden rounded-[1.3rem] bg-gradient-to-br from-forest to-[#1f8f45] p-4 text-white">
        <div className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 rounded-full bg-[#e879f9]/15 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e879f9]/30 bg-[#e879f9]/10 px-2.5 py-0.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e879f9] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#e879f9]" />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#f0abfc]">Live events</span>
            </div>
            <p className="mt-2.5 text-[22px] font-black leading-[1.05] tracking-tight text-white">
              {upcoming} upcoming ·{" "}
              <span className="bg-gradient-to-r from-[#e879f9] to-[#f0abfc] bg-clip-text text-transparent">
                {freeCount} free
              </span>
            </p>
            <p className="mt-1.5 text-[12px] leading-snug text-white/70">
              RSVP to earn up to +{totalCoins} coins · meet your community IRL
            </p>
          </div>
          <div className="quiz-arena-coin-float relative shrink-0">
            <div className="grid h-[72px] w-[72px] place-items-center rounded-2xl bg-gradient-to-br from-[#7c3aed] via-[#e879f9] to-[#f0abfc] shadow-[0_8px_28px_rgba(232,121,249,0.4)] ring-2 ring-[#e879f9]/30">
              <Calendar className="h-9 w-9 text-white" strokeWidth={1.75} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EventArenaStatsStrip({
  upcoming,
  freeCount,
  totalCoins,
}: {
  upcoming: number;
  freeCount: number;
  totalCoins: number;
}) {
  return (
    <div className="mb-4 grid grid-cols-3 gap-2">
      {[
        { label: "Upcoming", value: String(upcoming), icon: Calendar },
        { label: "Free", value: String(freeCount), icon: Check },
        { label: "Coins", value: `+${totalCoins}`, icon: Trophy, coin: true },
      ].map(({ label, value, icon: Icon, coin }) => (
        <div key={label} className="quiz-arena-stat-pill rounded-xl px-2.5 py-2.5 text-center">
          <Icon className="mx-auto h-3.5 w-3.5 text-[#e879f9]" strokeWidth={2} />
          <p className="mt-1 flex items-center justify-center gap-0.5 text-[13px] font-black tabular-nums text-white">
            {value}
            {coin ? <img src={goldCoin} alt="" className="h-3 w-3" /> : null}
          </p>
          <p className="text-[9px] font-bold uppercase tracking-wide text-[#d0d0e0]">{label}</p>
        </div>
      ))}
    </div>
  );
}

export function EventListCard({
  id,
  title,
  description,
  communitySlug,
  startsAt,
  location,
  price,
  coins,
  imageUrl,
  eventIndex,
  featured,
  ended,
}: {
  id: string;
  title: string;
  description?: string;
  communitySlug?: string | null;
  startsAt?: string;
  location?: string;
  price: number;
  coins: number;
  imageUrl?: string;
  eventIndex: number;
  featured?: boolean;
  ended?: boolean;
}) {
  const isFree = price <= 0;
  const isEnded = ended === true;
  return (
    <Link
      to="/events/$id"
      params={{ id }}
      className={
        "group mb-3 block w-full overflow-hidden rounded-[1.25rem] border text-left transition-all active:scale-[0.985] touch-manipulation quiz-arena-list-card " +
        (isEnded
          ? "border-white/[0.08] opacity-80"
          : featured
            ? "border-[#e879f9]/40"
            : "border-white/[0.1] hover:border-[#e879f9]/35")
      }
    >
      {featured && !isEnded ? (
        <div className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#7c3aed]/90 via-[#e879f9]/85 to-[#7c3aed]/90 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-white">
          <Sparkles className="h-3 w-3" />
          Featured · RSVP now
          <Sparkles className="h-3 w-3" />
        </div>
      ) : null}
      {isEnded ? (
        <div className="flex items-center justify-center gap-1.5 bg-white/8 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-[#c8cdd8]">
          Event ended
        </div>
      ) : null}
      {imageUrl ? (
        <div className="relative h-28 overflow-hidden">
          <img src={imageUrl} alt="" className="h-full w-full object-cover opacity-90 transition group-hover:scale-[1.02]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a26] via-transparent to-transparent" />
        </div>
      ) : null}
      <div className="flex">
        {!imageUrl ? (
          <div className="relative flex w-[4.5rem] shrink-0 flex-col items-center justify-center border-r border-white/[0.06] py-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-[#e879f9] to-[#7c3aed] text-[17px] font-black text-black shadow-[0_4px_20px_rgba(232,121,249,0.35)]">
              E{eventIndex + 1}
            </div>
          </div>
        ) : null}
        <div className={"min-w-0 flex-1 p-3.5 " + (imageUrl ? "pt-3" : "")}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={
                  "rounded-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ring-1 " +
                  (isFree
                    ? "bg-[#e879f9]/15 text-[#f0abfc] ring-[#e879f9]/25"
                    : "bg-amber-500/15 text-amber-200 ring-amber-500/25")
                }
              >
                {isFree ? "Free" : `₹${Number(price || 0).toLocaleString("en-IN")}`}
              </span>
              {communitySlug ? (
                <span className="rounded-md bg-white/8 px-2 py-0.5 text-[9px] font-bold uppercase text-[#d0d0e0] ring-1 ring-white/10">
                  c/{communitySlug}
                </span>
              ) : null}
            </div>
            {coins > 0 && !isEnded ? (
              <span className="inline-flex items-center gap-0.5 rounded-lg bg-[#e879f9]/20 px-2 py-1 text-[11px] font-black text-[#f0abfc] ring-1 ring-[#e879f9]/20">
                +{coins}
                <img src={goldCoin} alt="" className="h-3 w-3" />
              </span>
            ) : null}
          </div>
          <h3 className="mt-2 line-clamp-2 text-[15px] font-extrabold leading-snug tracking-tight text-white group-hover:text-[#f0abfc]">
            {title}
          </h3>
          {description ? (
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#d0d0e0]">{description}</p>
          ) : null}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-[#d0d0e0]">
            {startsAt ? (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 text-[#e879f9]" />
                {startsAt}
              </span>
            ) : null}
            {location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-[#e879f9]" />
                {location}
              </span>
            ) : null}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className={"text-[11px] font-semibold " + (isEnded ? "text-[#c8cdd8]" : "text-[#f0abfc]")}>
              {isEnded ? "This event has ended" : isFree ? "Free RSVP · earn coins" : "Paid · verify for coins"}
            </span>
            <span
              className={
                "inline-flex items-center gap-0.5 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wide " +
                (isEnded
                  ? "bg-white/10 text-[#c8cdd8]"
                  : "quiz-arena-enter-btn text-white")
              }
            >
              {isEnded ? "View" : "RSVP"}
              <ChevronRight className="h-3 w-3" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
