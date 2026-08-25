"use client";

type RankStudent = {
  rank: number;
  displayName: string;
  collegeName: string;
  score: number;
  scholarship?: string;
  city?: string;
};

function initials(name: string): string {
  const clean = String(name || "")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim();
  if (!clean) return "?";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0] || ""}${parts[1]![0] || ""}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function TrophyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4V2h10v2h3a1 1 0 0 1 1 1v2a5 5 0 0 1-4.58 4.97A5.002 5.002 0 0 1 13 17.9V20h3v2H8v-2h3v-2.1A5.002 5.002 0 0 1 7.58 11.97 5 5 0 0 1 3 7V5a1 1 0 0 1 1-1h3zm0 2H5v1a3 3 0 0 0 3 3V6zm10 0v4a3 3 0 0 0 3-3V6h-3z" />
    </svg>
  );
}

/** App-style ranked list (same pattern as app.syncpedia.in) — trophy medals for top 3. */
export function CyberTop6Bars({
  students,
  animate = false,
  showScholarship = false,
  showScore = true,
  compact = false,
  limit = 6,
  onOpen,
}: {
  students: RankStudent[];
  animate?: boolean;
  showScholarship?: boolean;
  showScore?: boolean;
  compact?: boolean;
  limit?: number;
  onOpen?: () => void;
}) {
  const ordered = [...students].sort((a, b) => a.rank - b.rank).slice(0, Math.max(1, limit));

  if (!ordered.length) return null;

  return (
    <ul
      className={`cs-lb-list ${animate ? "is-animate" : ""} ${compact ? "is-compact" : ""}${showScore ? "" : " no-score"}${onOpen ? " is-clickable" : ""}`}
      aria-label="Leaderboard"
      onClick={onOpen}
      onKeyDown={
        onOpen
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
    >
      {ordered.map((s, i) => {
        const rank = Math.min(99, Math.max(1, Number(s.rank) || i + 1));
        const medal = rank === 1 ? "is-gold" : rank === 2 ? "is-silver" : rank === 3 ? "is-bronze" : "";
        return (
          <li key={`${s.rank}-${s.displayName}`} className={medal} style={{ ["--row-delay" as string]: `${0.05 * i}s` }}>
            <span className={`cs-lb-medal ${medal || "is-plain"}`}>{rank <= 3 ? <TrophyIcon /> : rank}</span>
            <span className="cs-lb-avatar" aria-hidden="true">
              {initials(s.displayName)}
            </span>
            <div className="cs-lb-list-meta">
              <strong>{s.displayName}</strong>
              <em>
                {s.collegeName}
                {s.city ? ` · ${s.city}` : ""}
                {showScholarship && s.scholarship ? ` · ${s.scholarship} scholarship` : ""}
              </em>
            </div>
            {showScore ? <b className="cs-lb-list-score">{s.score}</b> : null}
          </li>
        );
      })}
    </ul>
  );
}
