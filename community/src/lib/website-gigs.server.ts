/**
 * Pull active website Gigs (admin.syncpedia.in → Prisma `gigs`)
 * into the community app earn tab.
 */

import type { DbGig } from "./communities.functions";
import { getEnv } from "./env.server";

type WebsiteGig = {
  id?: string;
  community_slug?: string | null;
  title?: string;
  poster?: string;
  description?: string;
  image_url?: string;
  imageUrl?: string;
  location?: string;
  duration?: string;
  pay?: number | string;
  coins?: number | string;
  active?: boolean;
  created_at?: string | null;
  updatedAt?: string | null;
};

const DEFAULT_GIGS_KEY = "pkly_gigs_6f9265a8c9722d94167aa2ada4e9458454ec0136daf5eb2b";

function apiBase(): string {
  const fromEnv =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
    process.env.VITE_API_URL ||
    process.env.API_URL ||
    "https://api.syncpedia.in";
  return String(fromEnv).replace(/\/$/, "");
}

function gigsKey(): string {
  return getEnv("GIGS_PUBLIC_API_KEY") || DEFAULT_GIGS_KEY;
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function mapWebsiteGig(gig: WebsiteGig): DbGig | null {
  const id = String(gig.id || "").trim();
  const title = String(gig.title || "").trim();
  if (!id || !title) return null;
  if (gig.active === false) return null;
  return {
    id,
    community_slug: String(gig.community_slug || "").trim() || null,
    title: title.slice(0, 200),
    poster: String(gig.poster || "Syncpedia").slice(0, 120),
    description: String(gig.description || "").slice(0, 2000),
    image_url: String(gig.image_url || gig.imageUrl || "").slice(0, 800),
    location: String(gig.location || "").slice(0, 120),
    duration: String(gig.duration || "").slice(0, 80),
    pay: Math.max(0, Math.floor(num(gig.pay))),
    coins: Math.max(0, Math.floor(num(gig.coins))),
    created_at: String(gig.created_at || gig.updatedAt || new Date().toISOString()),
    source: "website",
  };
}

async function gigsFetch(path: string): Promise<Response> {
  const key = gigsKey();
  return fetch(`${apiBase()}${path}`, {
    headers: {
      Accept: "application/json",
      "X-API-Key": key,
    },
    signal: AbortSignal.timeout(8_000),
  });
}

export async function fetchWebsiteGigs(): Promise<DbGig[]> {
  try {
    const res = await gigsFetch("/api/gigs");
    if (!res.ok) return [];
    const data = (await res.json()) as { gigs?: WebsiteGig[] };
    const gigs = Array.isArray(data.gigs) ? data.gigs : [];
    return gigs.map(mapWebsiteGig).filter((g): g is DbGig => Boolean(g));
  } catch (err) {
    console.error("[Syncpedia] website gigs fetch failed", err);
    return [];
  }
}

export async function fetchWebsiteGig(id: string): Promise<DbGig | null> {
  try {
    const res = await gigsFetch(`/api/gigs/${encodeURIComponent(id)}`);
    if (res.ok) {
      const data = (await res.json()) as { gig?: WebsiteGig };
      return data.gig ? mapWebsiteGig(data.gig) : null;
    }
  } catch {
    /* fall through to list */
  }
  const all = await fetchWebsiteGigs();
  return all.find((g) => g.id === id) ?? null;
}
