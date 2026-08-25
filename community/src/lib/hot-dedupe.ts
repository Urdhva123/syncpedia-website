/** Normalize article URLs so tracking/AMP/mobile variants dedupe together. */
export function normalizeHotUrl(url: string): string {
  try {
    const u = new URL(url.trim());
    u.hash = "";
    u.search = "";
    let host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host.startsWith("m.")) host = host.slice(2);
    let path = u.pathname.replace(/\/+$/, "") || "/";
    path = path.replace(/\/amp$/i, "").replace(/^\/amp\//i, "/");
    return `${u.protocol}//${host}${path}`.toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

/** Normalize CDN / social image URLs for duplicate detection. */
export function normalizeHotImage(url: string | null | undefined): string {
  if (!url?.trim()) return "";
  try {
    const u = new URL(url.trim());
    u.hash = "";
    // Keep only path — drop size/cache query noise from CDNs
    u.search = "";
    let host = u.hostname.toLowerCase().replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "") || "/";
    return `${host}${path}`.toLowerCase();
  } catch {
    return url.trim().toLowerCase().split("?")[0] ?? "";
  }
}

/** Normalize titles for near-duplicate detection (syndicated copies). */
export function normalizeHotTitle(title: string): string {
  let t = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  // Drop publisher / site suffixes: "… | Katherine Times", "… - The Rural"
  t = t.replace(/\s*[|\u2013\u2014\-]\s*[^|]+$/g, "");
  t = t
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  return t;
}

/** First N words — catches same story with slightly different endings. */
export function hotTitleCore(title: string, words = 10): string {
  const parts = normalizeHotTitle(title).split(" ").filter(Boolean);
  return parts.slice(0, words).join(" ");
}

export type HotDedupeItem = {
  id: string;
  title: string;
  url: string;
  imageUrl?: string | null;
  thumbnail?: string | null;
  createdAt: number;
  pinned?: boolean;
};

/** Drop duplicate stories — prefer pinned, then newest, then items with images. */
export function dedupeHotFeed<T extends HotDedupeItem>(items: T[]): T[] {
  const sorted = [...items].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    const ai = a.imageUrl || a.thumbnail ? 1 : 0;
    const bi = b.imageUrl || b.thumbnail ? 1 : 0;
    if (bi !== ai) return bi - ai;
    return b.createdAt - a.createdAt;
  });

  const seenTitles = new Set<string>();
  const seenCores = new Set<string>();
  const seenUrls = new Set<string>();
  const seenImages = new Set<string>();
  const seenIds = new Set<string>();
  const out: T[] = [];

  for (const item of sorted) {
    if (seenIds.has(item.id)) continue;

    const urlKey = normalizeHotUrl(item.url);
    const titleKey = normalizeHotTitle(item.title);
    const coreKey = hotTitleCore(item.title, 10);
    const imageKey = normalizeHotImage(item.imageUrl || item.thumbnail);

    if (urlKey && seenUrls.has(urlKey)) continue;
    if (imageKey.length >= 24 && seenImages.has(imageKey)) continue;
    if (titleKey.length >= 16 && seenTitles.has(titleKey)) continue;
    if (coreKey.length >= 28 && seenCores.has(coreKey)) continue;

    seenIds.add(item.id);
    if (urlKey) seenUrls.add(urlKey);
    if (imageKey.length >= 24) seenImages.add(imageKey);
    if (titleKey.length >= 16) seenTitles.add(titleKey);
    if (coreKey.length >= 28) seenCores.add(coreKey);
    out.push(item);
  }

  return out;
}

/** Image-first feed — cap imageless tail so the list looks visual. */
export function prioritizeHotWithImages<T extends HotDedupeItem>(items: T[], max = 180): T[] {
  const withImg = items.filter((h) => h.imageUrl || h.thumbnail);
  const withoutImg = items.filter((h) => !h.imageUrl && !h.thumbnail);
  const tail = Math.max(0, Math.min(12, max - withImg.length));
  return [...withImg, ...withoutImg.slice(0, tail)].slice(0, max);
}
