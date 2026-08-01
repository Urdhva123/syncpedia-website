import { SITE } from "@/lib/site";
import type { BlogPost } from "@/data/blogs";

export type HotApiItem = {
  id: string;
  title: string;
  url: string;
  source: string;
  bucket: string;
  imageUrl: string | null;
  summary: string | null;
  pinned?: boolean;
  createdAt: number;
};

export type DailyHotPost = BlogPost & {
  coverImage: string | null;
  sourceUrl: string;
  fromHot: true;
};

const BUCKET_TOPIC: Record<string, { topic: string; color: string }> = {
  tech: { topic: "Technology", color: "blue" },
  nasa: { topic: "Space", color: "blue" },
  politics: { topic: "Business", color: "pink" },
  markets: { topic: "Business", color: "green" },
  motivation: { topic: "Careers", color: "orange" },
  games: { topic: "Technology", color: "brown" },
};

export function slugifyHotTitle(title: string, id: string): string {
  const base = String(title || "trending")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  const shortId = String(id || "x")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-8)
    .toLowerCase();
  return `hot-${base || "story"}-${shortId || "daily"}`;
}

function esc(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** SEO-ready deep body for a Hot story mirrored onto the marketing blogs. */
export function buildHotBlogBody(item: HotApiItem): string {
  const title = esc(item.title);
  const source = esc(item.source || "Syncpedia Hot");
  const bucket = esc(item.bucket || "tech");
  const summary = esc(
    item.summary ||
      "Student-focused briefing mirrored from Syncpedia Hot — trending technology, space, markets, and career signals.",
  );
  const sourceUrl = item.url && /^https?:\/\//i.test(item.url) ? item.url : "";

  return [
    `<p class="lede"><strong>Daily trending:</strong> ${title}</p>`,
    `<p>${summary} This Syncpedia Newsroom post is part of our daily SEO upload — curated from the Syncpedia student app Hot feed so learners get the same signal on the website, with full context and next actions.</p>`,
    `<h2>What this story is about</h2>`,
    `<p><strong>${title}</strong> sits in the <em>${bucket}</em> lane. Source desk: ${source}. We expand the headline into student-relevant angles: skills, careers, and what to practice this week.</p>`,
    `<h2>Why students should care</h2>`,
    `<ul>`,
    `<li><strong>Skill signal:</strong> map the headline to one concrete skill you can demonstrate in a portfolio.</li>`,
    `<li><strong>Interview story:</strong> turn the news into a 60-second “problem → approach → metric” narrative.</li>`,
    `<li><strong>Career path:</strong> note which roles touch this topic (engineering, data, product, cyber, research).</li>`,
    `<li><strong>India lens:</strong> ask how hiring, remote work, or campus projects change if this trend continues.</li>`,
    `</ul>`,
    `<h2>Topics inside this briefing</h2>`,
    `<h3>1. Context and incentives</h3>`,
    `<p>Who benefits if this story is true? Who pays? Separating marketing claims from measurable outcomes is the core Syncpedia habit.</p>`,
    `<h3>2. Mechanisms and tools</h3>`,
    `<p>Name the underlying stack: models, markets, missions, policies, or platforms. Students who can explain mechanisms sound senior earlier.</p>`,
    `<h3>3. Risks and trade-offs</h3>`,
    `<p>Every trend has failure modes — cost, privacy, reliability, or uneven access. Write one paragraph on what could go wrong.</p>`,
    `<h3>4. Student action plan</h3>`,
    `<ol>`,
    `<li>Skim one primary source (official post, paper, or dataset).</li>`,
    `<li>Ship a tiny demo or one-page brief within 48 hours.</li>`,
    `<li>Ask a mentor or peer for critique.</li>`,
    `<li>Add one résumé bullet with a metric.</li>`,
    `</ol>`,
    `<h2>SEO keywords this article targets</h2>`,
    `<p>Syncpedia daily trending blogs · ${bucket} news for students · ${source} analysis · career skills India · technology learning pathways · internship interview topics</p>`,
    `<h2>FAQ</h2>`,
    `<h3>Is this the same feed as the Syncpedia app?</h3>`,
    `<p>Yes — Hot stories are curated for students (tech, NASA, light politics, markets, motivation, games) and mirrored here daily for SEO and website readers.</p>`,
    `<h3>How often does this update?</h3>`,
    `<p>We aim to publish about 10 trending uploads each day, with images when available, in the middle of the blogs page between evergreen guides and the full archive.</p>`,
    sourceUrl
      ? `<p class="blog-note">Original coverage may also appear at <a href="${esc(sourceUrl)}" rel="noopener noreferrer" target="_blank">${source}</a>. Prefer Syncpedia courses and mentors to convert reading into proof of work.</p>`
      : `<p class="blog-note">Explore Syncpedia <a href="/courses">courses</a> and <a href="/mentor-apply">mentor applications</a> to turn trending topics into portfolio proof.</p>`,
  ].join("\n");
}

export function hotItemToDailyPost(item: HotApiItem, index: number): DailyHotPost {
  const meta = BUCKET_TOPIC[item.bucket] || BUCKET_TOPIC.tech!;
  const slug = slugifyHotTitle(item.title, item.id);
  const rawMs = Number(item.createdAt);
  const created =
    Number.isFinite(rawMs) && rawMs > 0 ? new Date(rawMs) : new Date();
  const safe = Number.isNaN(created.getTime()) ? new Date() : created;
  const iso = safe.toISOString();
  const date = safe.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  const summary =
    item.summary ||
    `${item.title} — daily Syncpedia trending briefing for students (${item.bucket}).`;

  return {
    id: 9000 + index,
    slug,
    title: item.title,
    topic: meta.topic,
    color: meta.color,
    source: item.source || "Syncpedia Hot",
    publisher: "Syncpedia Newsroom",
    date,
    iso_date: iso,
    summary: summary.slice(0, 280),
    read_minutes: 8,
    body: buildHotBlogBody(item),
    coverImage: item.imageUrl,
    sourceUrl: item.url,
    fromHot: true,
  };
}

export async function fetchHotFromApp(limit = 10, opts?: { bust?: boolean }): Promise<HotApiItem[]> {
  const base = process.env.SYNCPEDIA_APP_URL || SITE.appUrl;
  const url = `${base.replace(/\/$/, "")}/api/public/hot?limit=${limit}&images=1`;
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "syncpedia-web/1.0" },
      ...(opts?.bust
        ? { cache: "no-store" as RequestCache }
        : { next: { revalidate: 1800 } }),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { ok?: boolean; items?: HotApiItem[] };
    return Array.isArray(json.items) ? json.items : [];
  } catch {
    return [];
  }
}

export async function getDailyHotPosts(limit = 10): Promise<DailyHotPost[]> {
  // Prefer on-disk cache (written by daily cron), fall back to live app API.
  try {
    const { readHotDailyCache } = await import("./hot-daily-cache");
    const cached = await readHotDailyCache();
    if (cached.length) {
      return cached
        .filter((p) => p && p.slug && p.title && p.iso_date && !Number.isNaN(new Date(p.iso_date).getTime()))
        .slice(0, limit);
    }
  } catch {
    /* no cache yet */
  }
  try {
    const items = await fetchHotFromApp(limit);
    return items.map((item, i) => hotItemToDailyPost(item, i));
  } catch {
    return [];
  }
}
