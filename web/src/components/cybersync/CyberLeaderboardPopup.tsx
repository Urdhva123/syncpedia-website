"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type LbPopupStudent = {
  rank: number;
  displayName: string;
  publicId?: string;
  emailMasked?: string;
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
  if (/^CS[-_]/i.test(clean) || /^SP[-_]/i.test(clean)) {
    const tail = clean.replace(/[^A-Za-z0-9]/g, "").slice(-2);
    return (tail || "ID").toUpperCase();
  }
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0] || ""}${parts[1]![0] || ""}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function CrownIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 17h18l-1.5-9-4.5 3.5L12 5l-3 6.5L4.5 8 3 17zm0 2h18v2H3v-2z" />
    </svg>
  );
}

export function CyberLeaderboardPopup({
  open,
  onClose,
  title,
  subtitle,
  students,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  students: LbPopupStudent[];
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.classList.add("cs-lb-modal-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      document.documentElement.classList.remove("cs-lb-modal-open");
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const ordered = [...students].sort((a, b) => a.rank - b.rank);
  const top3 = ordered.filter((s) => s.rank >= 1 && s.rank <= 3).slice(0, 3);
  const rest = ordered.filter((s) => s.rank >= 4);
  const podiumOrder: (1 | 2 | 3)[] =
    top3.length === 1 ? [1] : top3.length === 2 ? [2, 1] : [2, 1, 3];

  const modal = (
    <div className="cs-lb-modal" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="cs-lb-modal-backdrop" aria-label="Close" onClick={onClose} />
      <div className="cs-lb-modal-panel">
        <header className="cs-lb-modal-head">
          <div className="cs-lb-modal-head-copy">
            <p className="cs-lb-modal-kicker">Live board</p>
            <h3>{title}</h3>
            {subtitle ? <p className="cs-lb-modal-sub">{subtitle}</p> : null}
          </div>
          <button type="button" className="cs-lb-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>

        {top3.length ? (
          <div className="cs-lb-modal-podium" aria-label="Top 3">
            {podiumOrder.map((rank) => {
              const s = top3.find((x) => x.rank === rank) || top3[rank - 1];
              if (!s) return null;
              const id = s.publicId || s.displayName;
              return (
                <div key={`p-${rank}-${id}`} className={`cs-lb-modal-podium-col is-r${rank}`}>
                  {rank === 1 ? (
                    <span className="cs-lb-modal-crown">
                      <CrownIcon />
                    </span>
                  ) : (
                    <span className="cs-lb-modal-crown-spacer" />
                  )}
                  <div className={`cs-lb-modal-avatar is-r${rank}`}>{initials(id)}</div>
                  <span className={`cs-lb-modal-rank-badge is-r${rank}`}>{rank}</span>
                  <strong className="cs-lb-modal-id" title={id}>
                    {id}
                  </strong>
                  <span className="cs-lb-modal-name" title={s.displayName}>
                    {s.displayName}
                  </span>
                  <span className="cs-lb-modal-email">{s.emailMasked || "xxxxxxxx@gmail.com"}</span>
                  <div className={`cs-lb-modal-pedestal is-r${rank}`} />
                </div>
              );
            })}
          </div>
        ) : (
          <p className="cs-lb-modal-empty">Leaderboard will appear when scores are live.</p>
        )}

        <div className="cs-lb-modal-list-wrap">
          <p className="cs-lb-modal-list-title">Exam leaderboard</p>
          {rest.length ? (
            <ul className="cs-lb-modal-list">
              {rest.map((s) => {
                const id = s.publicId || s.displayName;
                return (
                  <li key={`r-${s.rank}-${id}`}>
                    <span className="cs-lb-modal-list-rank">{s.rank}</span>
                    <span className="cs-lb-modal-list-av">{initials(id)}</span>
                    <div className="cs-lb-modal-list-meta">
                      <strong title={id}>{id}</strong>
                      <em title={s.displayName}>{s.displayName}</em>
                      <span>{s.emailMasked || "xxxxxxxx@gmail.com"}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="cs-lb-modal-empty soft">Ranks 4+ appear as more students write.</p>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
