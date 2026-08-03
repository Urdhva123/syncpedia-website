/** Student Hot feed topics — English only, career/learning oriented. */

export const HOT_BUCKETS = [
  "tech",
  "nasa",
  "politics",
  "markets",
  "motivation",
  "games",
] as const;

export type HotBucket = (typeof HOT_BUCKETS)[number];

export const HOT_BUCKET_SET = new Set<string>(HOT_BUCKETS);

/** GDELT Doc API queries — keep short (~1 req / 5s). Always `sourcelang:eng`. */
export const HOT_QUERIES: { q: string; category: HotBucket }[] = [
  {
    q: '(technology OR "artificial intelligence" OR AI OR cybersecurity OR software OR startup OR semiconductor OR coding) sourcelang:eng',
    category: "tech",
  },
  {
    q: '(NASA OR Artemis OR "International Space Station" OR "James Webb" OR "Mars rover" OR astronaut OR "space exploration") sourcelang:eng',
    category: "nasa",
  },
  {
    q: '("education policy" OR "student loan" OR "digital policy" OR "tech regulation" OR "climate policy" OR "youth employment" OR "public policy" OR parliament) sourcelang:eng',
    category: "politics",
  },
  {
    q: '("stock market" OR Sensex OR Nifty OR Nasdaq OR investing OR "equity market" OR "share market" OR IPO OR "mutual fund") sourcelang:eng',
    category: "markets",
  },
  {
    q: '("student success" OR scholarship OR internship OR "career advice" OR "study tips" OR motivation OR "skill development" OR "first job") sourcelang:eng',
    category: "motivation",
  },
  {
    q: '("video game" OR gaming OR esports OR "game development" OR Steam OR PlayStation OR Xbox OR Nintendo OR "indie game") sourcelang:eng',
    category: "games",
  },
];

const BLOCK =
  /\b(bollywood|hollywood|celebrity|gossip|sex tape|porn|xxx|murder|homicide|rape|killed in|mass shooting|horror film|reality tv|astrology|horoscope|ipl score|cricket score|football score|boxing match|wwe|wrestling|tiktok dance|onlyfans|nude|affair with|divorce drama|wedding photos)\b/i;

/** Reject non-English scripts / mostly non-Latin headlines. */
export function looksEnglishTitle(title: string): boolean {
  const t = String(title || "").trim();
  if (t.length < 12) return false;
  if (/[\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0600-\u06FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(t)) {
    return false;
  }
  const letters = (t.match(/[A-Za-z]/g) || []).length;
  const nonAscii = (t.match(/[^\x00-\x7F]/g) || []).length;
  if (letters < 10) return false;
  if (nonAscii > Math.max(2, Math.floor(t.length * 0.12))) return false;
  return true;
}

export function isStudentHotWorthy(title: string, language?: string): boolean {
  if (language && !/^english$/i.test(String(language).trim()) && !/^eng/i.test(String(language).trim())) {
    return false;
  }
  if (!looksEnglishTitle(title)) return false;
  if (BLOCK.test(title)) return false;
  return true;
}

export function mapHotBucket(category: string | null | undefined): HotBucket | null {
  const c = String(category || "").toLowerCase().trim();
  if (HOT_BUCKET_SET.has(c)) return c as HotBucket;
  if (c === "technology" || c === "ai") return "tech";
  if (c === "space") return "nasa";
  if (c === "stocks" || c === "finance" || c === "market") return "markets";
  if (c === "gaming" || c === "esports") return "games";
  if (c === "students" || c === "career") return "motivation";
  // Drop legacy entertainment / generic education dumps
  return null;
}

export function hotBucketBadgeClass(bucket: HotBucket): string {
  switch (bucket) {
    case "tech":
      return "bg-forest/10 text-forest";
    case "nasa":
      return "bg-sky-500/10 text-sky-700";
    case "politics":
      return "bg-foreground/[0.06] text-foreground";
    case "markets":
      return "bg-emerald-500/10 text-emerald-700";
    case "motivation":
      return "bg-amber-500/10 text-amber-800";
    case "games":
      return "bg-violet-500/10 text-violet-700";
    default:
      return "bg-surface text-ink-muted";
  }
}

export function hotBucketPlaceholderClass(bucket: HotBucket): string {
  switch (bucket) {
    case "tech":
      return "bg-forest/12";
    case "nasa":
      return "bg-sky-500/12";
    case "politics":
      return "bg-foreground/[0.08]";
    case "markets":
      return "bg-emerald-500/12";
    case "motivation":
      return "bg-amber-500/12";
    case "games":
      return "bg-violet-500/12";
    default:
      return "bg-surface";
  }
}
