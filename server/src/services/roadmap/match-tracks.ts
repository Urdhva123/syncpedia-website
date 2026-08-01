import { getTrack, ROADMAP_TRACKS, type SelfLevel } from "./taxonomy.js";

export type RankedTrack = {
  id: string;
  title: string;
  tagline: string;
  score: number;
  relatedTrackIds: string[];
  exact: boolean;
};

function tokenize(q: string): string[] {
  return String(q || "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s/-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

/** Score taxonomy tracks for a free-text career query. Returns ranked related tracks. */
export function matchTracks(
  query: string,
  limit = 5,
): {
  query: string;
  tracks: RankedTrack[];
  exact: boolean;
  message: string;
} {
  const q = String(query || "").trim();
  const tokens = tokenize(q);
  const hayQ = q.toLowerCase();

  const scored: RankedTrack[] = ROADMAP_TRACKS.map((track) => {
    let score = 0;
    const blob = `${track.title} ${track.tagline} ${track.keywords.join(" ")}`.toLowerCase();

    if (hayQ && blob.includes(hayQ)) score += 40;
    for (const kw of track.keywords) {
      const k = kw.toLowerCase();
      if (hayQ === k) score += 50;
      else if (hayQ.includes(k) || k.includes(hayQ)) score += 22;
      for (const t of tokens) {
        if (k === t) score += 18;
        else if (k.includes(t) || t.includes(k)) score += 8;
      }
    }
    for (const t of tokens) {
      if (blob.includes(t)) score += 4;
    }
    return {
      id: track.id,
      title: track.title,
      tagline: track.tagline,
      score,
      relatedTrackIds: track.relatedTrackIds,
      exact: score >= 40,
    };
  });

  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  const top = scored.filter((t) => t.score > 0).slice(0, limit);

  const tracks =
    top.length > 0
      ? top
      : scored.slice(0, Math.min(limit, 4)).map((t, i) => ({
          ...t,
          score: Math.max(1, 4 - i),
          exact: false,
        }));

  const exact = tracks.some((t) => t.exact);
  const message = exact
    ? "Here are career tracks that match what you described. Pick one to build your ladder."
    : "No exact match — here are the closest Syncpedia career tracks. Pick one to continue.";

  return { query: q, tracks, exact, message };
}

/** Expand related tracks around a selected id (selected first, then related). */
export function relatedAround(trackId: string, limit = 5): RankedTrack[] {
  const primary = getTrack(trackId);
  if (!primary) return [];
  const ids = [primary.id, ...primary.relatedTrackIds];
  const out: RankedTrack[] = [];
  for (const id of ids) {
    const t = getTrack(id);
    if (!t) continue;
    out.push({
      id: t.id,
      title: t.title,
      tagline: t.tagline,
      score: id === trackId ? 100 : 50,
      relatedTrackIds: t.relatedTrackIds,
      exact: id === trackId,
    });
    if (out.length >= limit) break;
  }
  return out;
}

export type { SelfLevel };
