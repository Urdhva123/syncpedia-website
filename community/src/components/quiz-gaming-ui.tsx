import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Calendar, Check, ChevronRight, Crown, Flame, MapPin, Sparkles, Trophy, Wallet, Zap } from "lucide-react";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import quizzesHoodedBg from "@/assets/quizzes-hooded-ring.png";
import { quizTop3Bonus } from "@/lib/quiz-utils";

export function QuizGamingShell({ children }: { children: ReactNode }) {
  return <div className="quiz-arena min-h-[100dvh]">{children}</div>;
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
    <header className="sticky top-0 z-30 border-b border-[var(--arena-border)] bg-[var(--arena-surface)]/95 backdrop-blur-md">
      <div className="flex items-center gap-2 px-3 py-2.5 pt-[max(env(safe-area-inset-top),10px)]">
        <Link
          to={backTo}
          params={backParams}
          search={backSearch}
          className="grid h-9 w-9 place-items-center rounded-full border border-[var(--arena-border)] bg-[var(--arena-purple)]/10 text-[var(--arena-text)]"
          aria-label="Back"
        >
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold text-[var(--arena-text)]">{title}</p>
          {subtitle ? <p className="truncate text-[11px] text-[var(--arena-muted)]">{subtitle}</p> : null}
        </div>
        {right}
      </div>
    </header>
  );
}

function difficultyStyle(d?: string) {
  const dlc = (d ?? "easy").toLowerCase();
  if (dlc === "hard") return "text-[var(--arena-red)]";
  if (dlc === "medium") return "text-[var(--arena-gold)]";
  return "text-[var(--arena-lime)]";
}

/** Fake-but-stable “players live” from quiz id */
function livePlayers(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i) * (i + 7)) % 997;
  return 180 + (h % 820);
}

function useCountUp(end: number, duration = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const reduce =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || end <= 0) {
      setN(end);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - p) ** 3;
      setN(Math.round(end * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [end, duration]);
  return n;
}

function ProgressRing({ pct }: { pct: number }) {
  const r = 14;
  const c = 2 * Math.PI * r;
  const fill = Math.max(0, Math.min(100, pct));
  const theta = (fill / 100) * Math.PI * 2;
  const tipX = 18 + r * Math.cos(theta);
  const tipY = 18 + r * Math.sin(theta);
  const flameRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = flameRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const anim = el.animate(
      [
        { transform: "scale(1) rotate(0deg)", offset: 0 },
        { transform: "scale(1.7) rotate(-16deg)", offset: 0.22 },
        { transform: "scale(0.85) rotate(14deg)", offset: 0.46 },
        { transform: "scale(1.45) rotate(-8deg)", offset: 0.72 },
        { transform: "scale(1) rotate(0deg)", offset: 1 },
      ],
      { duration: 1000, easing: "ease-in-out", fill: "forwards" },
    );
    return () => anim.cancel();
  }, []);

  return (
    <span className="quiz-stat-ring mx-auto">
      <svg viewBox="0 0 36 36" className="quiz-stat-ring-svg" aria-hidden>
        <defs>
          <linearGradient id="quizStatRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5b6ceb" />
            <stop offset="100%" stopColor="#3d9b8f" />
          </linearGradient>
        </defs>
        <circle className="quiz-stat-ring-track" cx="18" cy="18" r={r} />
        <circle
          className="quiz-stat-ring-fill"
          cx="18"
          cy="18"
          r={r}
          style={{ strokeDasharray: `${(fill / 100) * c} ${c}` }}
        />
        {fill > 0 ? <circle className="quiz-stat-ring-tip" cx={tipX} cy={tipY} r="2.2" /> : null}
      </svg>
      <span ref={flameRef} className="quiz-stat-flame-wrap">
        <Flame className="quiz-stat-flame" strokeWidth={1.85} />
      </span>
    </span>
  );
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
  const doneN = useCountUp(completed);
  const pctN = useCountUp(pct);
  const poolN = useCountUp(totalCoins);

  return (
    <div className="quiz-arena-stats mb-5 grid grid-cols-3 gap-2">
      <div className="quiz-arena-stat-pill rounded-2xl px-2.5 py-3 text-center">
        <Check className="mx-auto h-3.5 w-3.5 text-[var(--arena-muted)]" strokeWidth={1.75} />
        <p className="mt-1.5 text-[15px] font-semibold tabular-nums tracking-tight text-[var(--arena-text)]">
          {doneN}/{total}
        </p>
        <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[var(--arena-muted)]">Completed</p>
      </div>
      <div className="quiz-arena-stat-pill quiz-arena-stat-pill--progress rounded-2xl px-2.5 py-3 text-center">
        <ProgressRing pct={pctN} />
        <p className="mt-1.5 text-[15px] font-semibold tabular-nums tracking-tight text-[var(--arena-text)]">{pctN}%</p>
        <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[var(--arena-muted)]">Progress</p>
      </div>
      <div className="quiz-arena-stat-pill rounded-2xl px-2.5 py-3 text-center">
        <Trophy className="mx-auto h-3.5 w-3.5 text-[var(--arena-muted)]" strokeWidth={1.75} />
        <p className="mt-1.5 flex items-center justify-center gap-0.5 text-[15px] font-semibold tabular-nums tracking-tight text-[var(--arena-text)]">
          +{poolN}
          <img src={goldCoin} alt="" className="quiz-stat-coin h-3.5 w-3.5" />
        </p>
        <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[var(--arena-muted)]">Pool</p>
      </div>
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
    <div className="quiz-arena-premium relative mb-5 overflow-hidden rounded-[1.25rem] p-5">
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--arena-gold)]">
            Available pool
          </p>
          <p className="mt-2 text-[32px] font-bold leading-none tracking-tight text-[var(--arena-gold)]">
            +{maxCoins}
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--arena-muted)]">
            Coins on a single quiz. Top 3 earn a bonus — fastest time wins ties.
          </p>
          {total != null && completed != null ? (
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-[var(--arena-border)]">
              <div
                className="h-full rounded-full bg-[var(--arena-gold)] transition-all"
                style={{ width: `${total > 0 ? (completed / total) * 100 : 0}%` }}
              />
            </div>
          ) : null}
        </div>
        <div className="earn-gold-chip">
          <img src={goldCoin} alt="" className="h-8 w-8" />
        </div>
      </div>

      <div className="relative mt-5 flex gap-2">
        <Link
          to="/leaderboard"
          className="quiz-arena-enter-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] active:scale-[0.98]"
        >
          <Crown className="h-3.5 w-3.5" />
          Leaderboard
        </Link>
        <Link
          to="/daily"
          className="earn-gold-ghost inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-semibold active:scale-[0.98]"
        >
          <Flame className="h-3.5 w-3.5 text-[var(--arena-gold)]" />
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
    <div className="quiz-arena-hero quiz-arena-hero--start relative overflow-hidden p-4">
      <img src={quizzesHoodedBg} alt="" className="quiz-start-bg" />
      <div className="relative z-[1] flex gap-3">
        <div className="quiz-arena-lime-badge grid h-[72px] w-[72px] shrink-0 place-items-center rounded-2xl text-[22px] leading-none shadow-lg">
          {dayLabel}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--arena-muted)]">Quiz series</p>
          <p className="mt-0.5 text-[15px] font-extrabold leading-tight text-[var(--arena-text)]">{title}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-semibold text-[var(--arena-text)]">
            <span className="rounded-md bg-black/25 px-2 py-0.5">{questionsCount} Q</span>
            <span className="rounded-md bg-black/25 px-2 py-0.5">random from 180</span>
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
        <div className="relative z-[1] mt-3 rounded-xl bg-black/30 p-2.5">
          <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--arena-muted)]">Top 3 win bonus</p>
          <div className="mt-1.5 flex gap-2">
            <PrizeChip rank={1} coins={quizTop3Bonus(1, coins)} />
            <PrizeChip rank={2} coins={quizTop3Bonus(2, coins)} />
            <PrizeChip rank={3} coins={quizTop3Bonus(3, coins)} />
          </div>
          <p className="mt-2 text-[9px] text-[var(--arena-muted)]">Tie? Fastest time wins.</p>
        </div>
      ) : null}
    </div>
  );
}

function PrizeChip({ rank, coins }: { rank: 1 | 2 | 3; coins: number }) {
  const colors =
    rank === 1 ? "from-yellow-400 to-amber-500 text-black" : rank === 2 ? "from-slate-300 to-slate-400 text-black" : "from-amber-600 to-amber-700 text-white";
  return (
    <div className="flex flex-1 flex-col items-center rounded-lg bg-[var(--arena-purple)]/10 px-1 py-1.5">
      <span className={"grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br text-[10px] font-black " + colors}>
        {rank}
      </span>
      <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-[var(--arena-text)]">
        +{coins}
        <img src={goldCoin} alt="" className="h-2.5 w-2.5" />
      </span>
    </div>
  );
}

export function QuizParticipationBadge({ participated, pct }: { participated: boolean; pct?: number }) {
  if (participated) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-lime-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#243447]">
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
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--arena-muted)]">Your score</p>
          <p className="mt-1 text-[42px] font-black leading-none tracking-tight text-[var(--arena-gold)]">{pct}%</p>
          <p className="mt-1 text-[13px] text-[var(--arena-muted)]">
            {score}/{maxScore} marks
            {durationSec ? ` · ${durationSec}s` : ""}
          </p>
        </div>
        {rank ? (
          <div className="rounded-xl border border-[var(--arena-border)] bg-[var(--arena-purple)]/10 px-3 py-2 text-center">
            <Crown className="mx-auto h-4 w-4 text-[var(--arena-gold)]" />
            <p className="mt-0.5 text-[20px] font-black tabular-nums text-[var(--arena-text)]">#{rank}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function QuizArenaBottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="quiz-arena-dock fixed inset-x-0 bottom-0 z-30 mx-auto max-w-7xl max-sm:max-w-[430px] border-t border-[var(--arena-border)] bg-[var(--arena-surface)]/95 px-5 py-4 backdrop-blur-md pb-[max(1rem,env(safe-area-inset-bottom))]">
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
          (tab === "quizzes" ? "quiz-arena-tab-on" : "quiz-arena-tab-off")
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
          (tab === "gigs" ? "quiz-arena-tab-on" : "quiz-arena-tab-off")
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
            <span className="text-[15px] font-semibold tabular-nums tracking-tight text-[var(--arena-purple)]">{indexLabel}</span>
          ) : (
            <span className="text-[13px] font-semibold tabular-nums text-[var(--arena-lime)]">{pct ?? 0}%</span>
          )}
          {featured && !participated ? (
            <span className="mt-1 text-[9px] font-medium tracking-wide text-[var(--arena-muted)]">Featured</span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-[var(--arena-text)]">
                {title}
              </h3>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[var(--arena-muted)]">
                <span className={"capitalize " + diffClass}>{difficulty ?? "easy"}</span>
                <span className="text-[var(--arena-border)]">·</span>
                <span>{questionsCount} random questions</span>
                <span className="text-[var(--arena-border)]">·</span>
                <span>{minutes} min</span>
                {!participated ? (
                  <>
                    <span className="text-[var(--arena-border)]">·</span>
                    <span>{players.toLocaleString("en-IN")} playing</span>
                  </>
                ) : (
                  <>
                    <span className="text-[var(--arena-border)]">·</span>
                    <span className="inline-flex items-center gap-1 text-[var(--arena-lime)]">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                      Done
                    </span>
                  </>
                )}
              </p>
            </div>
            {coins > 0 && !participated ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold tabular-nums text-[var(--arena-gold)]">
                +{coins}
                <img src={goldCoin} alt="" className="h-3.5 w-3.5" />
              </span>
            ) : null}
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-[var(--arena-border)] pt-3">
            <span className="text-[12px] text-[var(--arena-muted)]">
              {participated ? "View your rank" : "Top 3 bonus available"}
            </span>
            <span
              className={
                "inline-flex items-center gap-0.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold " +
                (participated
                  ? "border border-[var(--arena-border)] text-[var(--arena-text)]/75"
                  : "quiz-arena-enter-btn")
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
      <h2 className="text-[12px] font-medium tracking-[0.08em] text-[var(--arena-muted)]">{children}</h2>
      <span className="h-px flex-1 bg-gradient-to-r from-[var(--arena-border)] to-transparent" />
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
          (tab === left.id ? "text-white" : "text-[#5b6678]")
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
          (tab === right.id ? "text-white" : "text-[#5b6678]")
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
    <div className="quiz-arena-premium relative mb-5 overflow-hidden rounded-[1.25rem] p-5">
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--arena-gold)]">
            Available balance
          </p>
          <p className="mt-2 text-[32px] font-bold leading-none tracking-tight text-[var(--arena-gold)]">
            {formatPay(maxPay)}
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--arena-muted)]">
            {openCount} open gig{openCount === 1 ? "" : "s"} · +{totalCoins} coins on delivery
          </p>
        </div>
        <div className="earn-gold-chip">
          <Wallet className="h-7 w-7 text-[var(--arena-gold)]" strokeWidth={1.5} />
        </div>
      </div>
      <div className="relative mt-5 flex gap-2">
        <Link
          to="/coins"
          className="quiz-arena-enter-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] active:scale-[0.98]"
        >
          <Trophy className="h-3.5 w-3.5" />
          My earnings
        </Link>
        <Link
          to="/daily"
          className="earn-gold-ghost inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-semibold active:scale-[0.98]"
        >
          <Flame className="h-3.5 w-3.5 text-[var(--arena-gold)]" />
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
          <Icon className="mx-auto h-3.5 w-3.5 text-[var(--arena-muted)]" strokeWidth={1.75} />
          <p className="mt-1.5 flex items-center justify-center gap-0.5 text-[13px] font-semibold tabular-nums tracking-tight text-[var(--arena-text)]">
            {value}
            {coin ? <img src={goldCoin} alt="" className="h-3 w-3" /> : null}
          </p>
          <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[var(--arena-muted)]">{label}</p>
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
          <span className="text-[15px] font-semibold tabular-nums tracking-tight text-[var(--arena-purple)]">{indexLabel}</span>
          {featured ? (
            <span className="mt-1 text-[9px] font-medium tracking-wide text-[var(--arena-muted)]">Featured</span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-[var(--arena-text)]">
                {title}
              </h3>
              {poster ? <p className="mt-1 truncate text-[12px] text-[var(--arena-muted)]">{poster}</p> : null}
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[var(--arena-muted)]">
                <span className="text-[var(--arena-lime)]">Open</span>
                {communitySlug ? (
                  <>
                    <span className="text-[var(--arena-border)]">·</span>
                    <span>c/{communitySlug}</span>
                  </>
                ) : null}
                {location ? (
                  <>
                    <span className="text-[var(--arena-border)]">·</span>
                    <span>{location}</span>
                  </>
                ) : null}
                {duration ? (
                  <>
                    <span className="text-[var(--arena-border)]">·</span>
                    <span>{duration}</span>
                  </>
                ) : null}
              </p>
            </div>
            <div className="shrink-0 text-right">
              {pay > 0 ? (
                <p className="text-[13px] font-semibold tabular-nums text-[var(--arena-gold)]">{formatPay(pay)}</p>
              ) : null}
              {coins > 0 ? (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--arena-gold)]">
                  +{coins}
                  <img src={goldCoin} alt="" className="h-3 w-3" />
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-[var(--arena-border)] pt-3">
            <span className="text-[12px] text-[var(--arena-muted)]">Coins on delivery</span>
            <span className="quiz-arena-enter-btn inline-flex items-center gap-0.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold">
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
    <div className="relative mb-4 overflow-hidden rounded-[1.25rem] border border-[rgba(70,90,140,0.14)] bg-white px-4 py-3.5">
      <div className="relative flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#eef1fb] px-2 py-0.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2f7a6e] opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#2f7a6e]" />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5b6ceb]">
              Live events
            </span>
          </div>
          <p className="mt-1.5 text-[16px] font-semibold leading-snug tracking-tight text-[#243447]">
            {upcoming} upcoming · <span className="text-[#5b6ceb]">{freeCount} free</span>
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-[#5b6678]">
            RSVP to earn up to +{totalCoins} coins · meet your community IRL
          </p>
        </div>
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eef1fb]">
          <Calendar className="h-5 w-5 text-[#5b6ceb]" strokeWidth={1.75} />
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
          <Icon className="mx-auto h-3.5 w-3.5 text-[#5b6ceb]" strokeWidth={2} />
          <p className="mt-1 flex items-center justify-center gap-0.5 text-[13px] font-black tabular-nums text-[#243447]">
            {value}
            {coin ? <img src={goldCoin} alt="" className="h-3 w-3" /> : null}
          </p>
          <p className="text-[9px] font-bold uppercase tracking-wide text-[#5b6678]">{label}</p>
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
          ? "border-[rgba(70,90,140,0.14)] opacity-80"
          : featured
            ? "border-[#e879f9]/40"
            : "border-[rgba(70,90,140,0.16)] hover:border-[#5b6ceb]/40")
      }
    >
      {featured && !isEnded ? (
        <div className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#4f63d8] via-[#5b6ceb] to-[#3d9b8f] py-1 text-[9px] font-black uppercase tracking-[0.2em] text-white">
          <Sparkles className="h-3 w-3" />
          Featured · RSVP now
          <Sparkles className="h-3 w-3" />
        </div>
      ) : null}
      {isEnded ? (
        <div className="flex items-center justify-center gap-1.5 bg-[#e8eef4] py-1 text-[9px] font-black uppercase tracking-[0.2em] text-[#5b6678]">
          Event ended
        </div>
      ) : null}
      {imageUrl ? (
        <div className="relative h-28 overflow-hidden">
          <img src={imageUrl} alt="" className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
        </div>
      ) : null}
      <div className="flex">
        {!imageUrl ? (
          <div className="relative flex w-[4.5rem] shrink-0 flex-col items-center justify-center border-r border-[rgba(70,90,140,0.12)] py-4">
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
                    ? "bg-[#5b6ceb]/12 text-[#5b6ceb] ring-[#5b6ceb]/25"
                    : "bg-amber-500/15 text-amber-200 ring-amber-500/25")
                }
              >
                {isFree ? "Free" : `₹${Number(price || 0).toLocaleString("en-IN")}`}
              </span>
              {communitySlug ? (
                <span className="rounded-md bg-[#e8eef4] px-2 py-0.5 text-[9px] font-bold uppercase text-[#5b6678] ring-1 ring-[rgba(70,90,140,0.16)]">
                  c/{communitySlug}
                </span>
              ) : null}
            </div>
            {coins > 0 && !isEnded ? (
              <span className="inline-flex items-center gap-0.5 rounded-lg bg-[#5b6ceb]/15 px-2 py-1 text-[11px] font-black text-[#5b6ceb] ring-1 ring-[#5b6ceb]/20">
                +{coins}
                <img src={goldCoin} alt="" className="h-3 w-3" />
              </span>
            ) : null}
          </div>
          <h3 className="mt-2 line-clamp-2 text-[15px] font-extrabold leading-snug tracking-tight text-[#243447] group-hover:text-[#5b6ceb]">
            {title}
          </h3>
          {description ? (
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#5b6678]">{description}</p>
          ) : null}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-[#5b6678]">
            {startsAt ? (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 text-[#5b6ceb]" />
                {startsAt}
              </span>
            ) : null}
            {location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-[#5b6ceb]" />
                {location}
              </span>
            ) : null}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className={"text-[11px] font-semibold " + (isEnded ? "text-[#5b6678]" : "text-[#5b6ceb]")}>
              {isEnded ? "This event has ended" : isFree ? "Free RSVP · earn coins" : "Paid · verify for coins"}
            </span>
            <span
              className={
                "inline-flex items-center gap-0.5 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wide " +
                (isEnded
                  ? "bg-[#5b6ceb]/10 text-[#5b6678]"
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
