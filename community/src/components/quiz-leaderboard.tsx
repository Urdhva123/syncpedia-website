import { Link } from "@tanstack/react-router";
import { ChevronRight, Crown, Trophy } from "lucide-react";
import type { QuizLeaderboardRow } from "@/lib/quiz.types";

function initials(idOrName: string) {
  const s = idOrName.trim();
  if (!s) return "?";
  // Syncpedia IDs like SP-AB12CD → last 2 alphanumerics
  if (/^SP[-_]/i.test(s)) {
    const tail = s.replace(/[^A-Za-z0-9]/g, "").slice(-2);
    return (tail || "SP").toUpperCase();
  }
  const parts = s.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
}

function formatDuration(sec: number) {
  if (!sec || sec <= 0) return "—";
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

function findUserRow(rows: QuizLeaderboardRow[], highlightId?: string | null) {
  if (!highlightId) return null;
  return rows.find((r) => r.user_unique_id === highlightId) ?? null;
}

function PodiumAvatar({
  row,
  rank,
  highlight,
}: {
  row: QuizLeaderboardRow;
  rank: 1 | 2 | 3;
  highlight?: boolean;
}) {
  const ring =
    rank === 1
      ? "ring-yellow-400/60 bg-gradient-to-br from-yellow-400/30 to-amber-600/20 text-yellow-200"
      : rank === 2
        ? "ring-slate-300/40 bg-gradient-to-br from-slate-400/20 to-slate-600/10 text-slate-200"
        : "ring-amber-600/40 bg-gradient-to-br from-amber-700/30 to-amber-900/20 text-amber-200";
  const pedestal =
    rank === 1
      ? "h-24 bg-gradient-to-t from-yellow-500/30 to-yellow-500/5"
      : rank === 2
        ? "h-16 bg-gradient-to-t from-slate-400/20 to-transparent"
        : "h-12 bg-gradient-to-t from-amber-700/25 to-transparent";
  const size = rank === 1 ? "h-16 w-16 text-[16px]" : "h-12 w-12 text-[12px]";
  const badge =
    rank === 1 ? "bg-yellow-400 text-black" : rank === 2 ? "bg-slate-300 text-black" : "bg-amber-600 text-white";

  return (
    <div className={"flex flex-1 flex-col items-center " + (rank === 1 ? "order-2 -mt-4" : rank === 2 ? "order-1" : "order-3")}>
      {rank === 1 ? <Crown className="mb-1 h-5 w-5 text-yellow-400" fill="currentColor" /> : <div className="h-6" />}
      <div className={"relative grid place-items-center rounded-full ring-2 font-black " + size + " " + ring}>
        {initials(row.display_name)}
        <span className={"absolute -bottom-1 grid h-5 w-5 place-items-center rounded-full text-[10px] font-black " + badge}>
          {rank}
        </span>
      </div>
      <p className={"mt-2 max-w-[90px] truncate text-center text-[12px] font-bold " + (highlight ? "text-orange" : "text-foreground")}>
        {row.display_name}
      </p>
      <p className="mt-0.5 text-[12px] font-bold tabular-nums text-foreground">
        {row.score}/{row.max_score}
      </p>
      <span className="mt-0.5 rounded-full bg-surface/80 px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
        {formatDuration(row.duration_sec)}
      </span>
      <div className={"mt-2 w-full rounded-t-xl " + pedestal} />
    </div>
  );
}

export function QuizLeaderboardPodium({
  rows,
  highlightId,
}: {
  rows: QuizLeaderboardRow[];
  highlightId?: string | null;
}) {
  const top = rows.slice(0, 3);
  if (!top.length) {
    return (
      <p className="rounded-2xl border border-hairline bg-surface px-4 py-10 text-center text-[13px] text-ink-muted">
        No warriors yet — be the first on the board!
      </p>
    );
  }

  const order: (1 | 2 | 3)[] = top.length === 1 ? [1] : top.length === 2 ? [2, 1] : [2, 1, 3];

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-orange/25 via-[#ffde7b]/35 to-background px-4 pb-0 pt-8">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,102,42,0.18),transparent_60%)]" />
      <div className="relative flex items-end justify-center gap-1">
        {order.map((rank) => {
          const row = top[rank - 1];
          if (!row) return null;
          return (
            <PodiumAvatar
              key={row.user_unique_id}
              row={row}
              rank={rank}
              highlight={highlightId === row.user_unique_id}
            />
          );
        })}
      </div>
    </div>
  );
}

export function QuizLeaderboardList({
  rows,
  highlightId,
  startRank = 4,
}: {
  rows: QuizLeaderboardRow[];
  highlightId?: string | null;
  startRank?: number;
}) {
  const rest = rows.filter((r) => r.rank >= startRank);
  if (!rest.length) return null;

  return (
    <ul className="overflow-hidden rounded-2xl border border-hairline bg-surface">
      {rest.map((row) => {
        const isYou = highlightId && row.user_unique_id === highlightId;
        return (
          <li
            key={`${row.user_unique_id}-${row.rank}`}
            className={"flex items-center gap-3 border-b border-[rgba(70,90,140,0.12)] px-4 py-3 last:border-b-0 " + (isYou ? "bg-red-500/10" : "")}
          >
            <span className="w-7 shrink-0 text-center text-[14px] font-bold tabular-nums text-[#5b6678]">{row.rank}</span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#5b6ceb]/10 text-[11px] font-bold text-[#243447]">
              {initials(row.display_name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold text-[#243447]">
                {row.display_name}
                {isYou ? <span className="ml-1 text-[11px] font-bold text-red-400">YOU</span> : null}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[13px] font-bold tabular-nums text-[#243447]">
                {row.score}/{row.max_score}
              </p>
              <p className="rounded-full bg-[#5b6ceb]/10 px-2 py-0.5 text-[10px] font-medium text-[#5b6678]">{formatDuration(row.duration_sec)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function QuizLeaderboardStickyYou({ row }: { row: QuizLeaderboardRow }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-7xl max-sm:max-w-[430px] bg-gradient-to-r from-red-600 to-red-500 px-4 py-3 text-white shadow-[0_-8px_32px_rgba(239,68,68,0.4)] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <span className="w-10 shrink-0 text-center text-[16px] font-black tabular-nums">{row.rank}</span>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/20 text-[12px] font-black">
          {initials(row.display_name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-black">You</p>
          <p className="text-[11px] text-white/80">{row.pct}% · {formatDuration(row.duration_sec)}</p>
        </div>
        <p className="text-[16px] font-black tabular-nums">
          {row.score}/{row.max_score}
        </p>
      </div>
    </div>
  );
}

export function QuizLeaderboardPreview({
  rows,
  highlightId,
  quizId,
}: {
  rows: QuizLeaderboardRow[];
  highlightId?: string | null;
  quizId: string;
}) {
  const userRow = findUserRow(rows, highlightId);
  const top = rows.slice(0, 3);

  return (
    <div className="space-y-3">
      {top.length > 0 ? (
        <ul className="space-y-2">
          {top.map((row) => {
            const isYou = highlightId === row.user_unique_id;
            const medal =
              row.rank === 1 ? "text-yellow-400" : row.rank === 2 ? "text-slate-300" : row.rank === 3 ? "text-amber-600" : "text-[#5b6678]";
            return (
              <li
                key={row.user_unique_id}
                className={
                  "flex items-center gap-3 rounded-xl border px-3 py-2.5 " +
                  (isYou ? "border-lime-400/30 bg-lime-400/10" : "border-[rgba(70,90,140,0.14)] bg-[#fbfcfe]")
                }
              >
                <span className={"grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#5b6ceb]/10 " + medal}>
                  {row.rank <= 3 ? <Trophy className="h-4 w-4" /> : row.rank}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#243447]">
                  {row.display_name}
                  {isYou ? <span className="text-lime-400"> · you</span> : null}
                </span>
                <span className="text-[12px] font-bold tabular-nums text-[#243447]">
                  {row.score}/{row.max_score}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-[rgba(70,90,140,0.14)] bg-[#fbfcfe] px-4 py-5 text-center text-[13px] text-[#5b6678]">
          Be first on the leaderboard — play now!
        </p>
      )}

      {userRow && userRow.rank > 3 ? (
        <p className="text-center text-[12px] text-[#5b6678]">
          Your rank: <span className="font-bold text-[#243447]">#{userRow.rank}</span>
        </p>
      ) : null}

      <Link
        to="/quizzes/$id/leaderboard"
        params={{ id: quizId }}
        className="quiz-arena-btn-outline flex items-center justify-center gap-1 py-3 text-[13px]"
      >
        Full leaderboard
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export function QuizLeaderboard({
  rows,
  highlightId,
}: {
  rows: QuizLeaderboardRow[];
  highlightId?: string | null;
}) {
  return (
    <div className="space-y-3">
      <QuizLeaderboardPodium rows={rows} highlightId={highlightId} />
      <QuizLeaderboardList rows={rows} highlightId={highlightId} startRank={4} />
    </div>
  );
}

export { findUserRow, formatDuration };
