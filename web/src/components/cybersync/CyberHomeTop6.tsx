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

function CrownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 17h18l-1.5-9-4.5 3.5L12 5l-3 6.5L4.5 8 3 17zm0 2h18v2H3v-2z" />
    </svg>
  );
}

/** Home results: compact Top-3 podium + clean 4–6 list (fits the hero card). */
export function CyberHomeTop6({
  students,
  animate = false,
}: {
  students: RankStudent[];
  animate?: boolean;
}) {
  const ordered = [...students].sort((a, b) => a.rank - b.rank).slice(0, 6);
  const top3 = ordered.filter((s) => s.rank >= 1 && s.rank <= 3).slice(0, 3);
  const rest = ordered.filter((s) => s.rank >= 4 && s.rank <= 6);

  if (!ordered.length) return null;

  return (
    <div className={`cs-home-board v2 ${animate ? "is-animate" : ""}`}>
      {top3.length ? (
        <div className="cs-home-podium" aria-label="Top 3">
          {top3.map((s) => {
            const rank = Math.min(3, Math.max(1, s.rank)) as 1 | 2 | 3;
            return (
              <div key={`p-${rank}-${s.displayName}`} className={`cs-home-podium-col is-r${rank}`}>
                {rank === 1 ? (
                  <span className="cs-home-crown">
                    <CrownIcon />
                  </span>
                ) : (
                  <span className="cs-home-crown-spacer" />
                )}
                <div className={`cs-home-podium-avatar is-r${rank}`}>
                  {initials(s.displayName)}
                  <span
                    className={`cs-home-podium-badge is-r${rank}`}
                    tabIndex={0}
                    aria-label={`${s.displayName}, ${s.collegeName}`}
                  >
                    {rank}
                    <span className="cs-home-tip" role="tooltip">
                      <strong>{s.displayName}</strong>
                      <em>{s.collegeName}</em>
                    </span>
                  </span>
                </div>
                <strong className="cs-home-podium-name" title={s.displayName}>
                  {s.displayName}
                </strong>
                <span className="cs-home-podium-college" title={s.collegeName}>
                  {s.collegeName}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      {rest.length ? (
        <ul className="cs-home-rest" aria-label="Ranks 4 to 6">
          {rest.map((s) => (
            <li key={`r-${s.rank}-${s.displayName}`}>
              <span className="cs-home-rest-rank">{s.rank}</span>
              <span className="cs-home-rest-avatar">{initials(s.displayName)}</span>
              <div className="cs-home-rest-meta">
                <strong title={s.displayName}>{s.displayName}</strong>
                <em title={s.collegeName}>{s.collegeName}</em>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
