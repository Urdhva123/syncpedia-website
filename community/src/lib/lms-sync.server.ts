/**
 * Sync public LMS Classes catalogue into Syncpedia `courses`.
 * Catalogue: https://lmsclasses.com/api/public/courses
 * Recordings: GET https://lmsclasses.com/api/external/recordings
 *   Authorization: Bearer $LMS_API_KEY
 *
 * Console GCS URLs (`storage.cloud.google.com`) are rewritten to the public
 * object host (`storage.googleapis.com`) so in-app playback gets real MP4s.
 * Courses with no recordings keep the public YouTube starters.
 */

export type LmsPublicCourse = {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: string | number;
  duration: string | null;
  thumbnailUrl: string | null;
  level: string | null;
  language: string | null;
  totalHours: number | null;
  totalLectures: number | null;
  recordingsCount: number | null;
  certificate: boolean;
  demoVideoUrl: string | null;
};

type ClassLinkRow = { title: string; url: string };

/** Same public YouTube starters as the main student roadmap (`taxonomy-content.ts`). */
const YT = {
  html: ["HTML & CSS crash course", "mU6anWqZJcc"],
  js: ["JavaScript fundamentals", "W6NZfCO5SIk"],
  git: ["Git & GitHub for beginners", "RGOj5yH7evk"],
  react: ["React in one video", "bMknfKXIFA8"],
  node: ["Node.js crash course", "fBNz5xF-Kx4"],
  sql: ["SQL for beginners", "HXV3zeQKqGY"],
  python: ["Python for beginners", "rfscVS0vtbw"],
  ml: ["Machine learning basics", "GwIo3gNZIjE"],
  figma: ["Figma UI design basics", "FTFaQWZBqQ8"],
  docker: ["Docker tutorial", "fqMOX6JJhGo"],
  aws: ["AWS cloud essentials", "ulprqHHWlng"],
  cyber: ["Cyber security intro", "inWWhr5tnEA"],
  seo: ["SEO & digital marketing basics", "xsVTqzrgm1o"],
  android: ["Android Kotlin starter", "F9UC9DY-vIU"],
  ba: ["Business analysis basics", "QY8dJh1y-8g"],
  system: ["System design primer", "UzLMhqg3_Wc"],
  dsa: ["DSA interview warm-up", "8hly31xKli0"],
  powerbi: ["Power BI for beginners", "AGrl-H87pRU"],
} as const;

function youtubeLinksForSlug(slug: string, communitySlug?: string): ClassLinkRow[] {
  const bySlug: Record<string, (keyof typeof YT)[]> = {
    "artificial-intelligence": ["python", "ml"],
    "artificial-intelligence-and-machine-learning": ["python", "ml"],
    "machine-learning": ["python", "ml"],
    devops: ["git", "docker", "aws"],
    "data-analysis": ["sql", "python", "powerbi"],
    "da-ds": ["dsa", "python"],
    "front-end-developer": ["html", "js", "react"],
    "business-analysis": ["ba", "sql"],
    "software-testing": ["git", "js"],
    "digital-marketing-canva": ["seo", "figma"],
    "digital-marketing": ["seo", "figma"],
    "cloud-computing": ["aws", "docker"],
    "android-app-development": ["android", "git"],
    "programming-in-python": ["python", "sql"],
    "cyber-security": ["cyber", "git"],
    uiux: ["figma", "html"],
    java: ["js", "dsa"],
    "full-stack-web-development": ["html", "js", "react", "node"],
    iot: ["python", "system"],
    "embedded-system": ["python", "system"],
    robotics: ["python", "system"],
    vlsi: ["dsa", "system"],
    finance: ["ba", "sql"],
    "stock-marketing": ["ba", "seo"],
    "human-resource-management": ["ba"],
    psychology: ["ba"],
    autocad: ["figma", "system"],
    "medical-coding": ["ba"],
    "operation-supply-chain-management": ["ba", "sql"],
    nanotechnology: ["python", "system"],
    hev: ["system", "aws"],
  };
  const keys =
    bySlug[slug] ||
    (communitySlug === "ai"
      ? (["python", "ml"] as (keyof typeof YT)[])
      : communitySlug === "programming"
        ? (["html", "js"] as (keyof typeof YT)[])
        : communitySlug === "marketing"
          ? (["seo", "figma"] as (keyof typeof YT)[])
          : communitySlug === "cybersec"
            ? (["cyber", "git"] as (keyof typeof YT)[])
            : communitySlug === "data"
              ? (["sql", "python"] as (keyof typeof YT)[])
              : communitySlug === "cloud"
                ? (["aws", "docker"] as (keyof typeof YT)[])
                : communitySlug === "uiux"
                  ? (["figma", "html"] as (keyof typeof YT)[])
                  : (["python", "git"] as (keyof typeof YT)[]));
  return keys.map((k) => {
    const [title, id] = YT[k];
    return { title, url: `https://www.youtube.com/watch?v=${id}` };
  });
}

function communitySlugFor(course: LmsPublicCourse): string {
  const t = `${course.title} ${course.slug}`.toLowerCase();
  if (/market|canva|seo|social/.test(t)) return "marketing";
  if (/ai|machine learning|prompt|llm/.test(t)) return "ai";
  if (/cyber|security/.test(t)) return "cybersec";
  if (/uiux|design|figma/.test(t)) return "uiux";
  if (/data|analytics|analysis/.test(t)) return "data";
  if (/cloud|devops|aws|azure/.test(t)) return "cloud";
  if (/python|java|stack|front|program|android|embed|iot|vlsi/.test(t)) return "programming";
  if (/finance|stock|hr|human|psycho|medical/.test(t)) return "startup";
  return "startup";
}

function courseRowId(lmsId: string) {
  return `lms_${lmsId.replace(/-/g, "").slice(0, 40)}`;
}

function uuidFromCourseRowId(id: string): string | null {
  const hex = id.startsWith("lms_") ? id.slice(4) : "";
  if (!/^[0-9a-f]{32}$/i.test(hex)) return null;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`.toLowerCase();
}

function rewriteGcsUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    if (u.hostname === "storage.cloud.google.com") u.hostname = "storage.googleapis.com";
    return u.toString();
  } catch {
    return raw.trim();
  }
}

function isYoutubeUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be";
  } catch {
    return false;
  }
}

type LmsRecording = {
  id?: string;
  title?: string;
  videoUrl?: string;
  sortOrder?: number;
};

type LmsRecordingsCourse = {
  courseId?: string;
  courseTitle?: string;
  recordings?: LmsRecording[];
};

function linksFromRecordings(recs: LmsRecording[] | undefined): ClassLinkRow[] {
  const rows = [...(recs || [])].sort(
    (a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0),
  );
  const links: ClassLinkRow[] = [];
  const seen = new Set<string>();
  for (const rec of rows) {
    const url = rewriteGcsUrl(rec.videoUrl || "");
    if (!url || !/^https:\/\//i.test(url) || seen.has(url)) continue;
    if (!/\.(mp4|webm|ogg)(\?|#|$)/i.test(url) && !url.includes("/videos/")) continue;
    seen.add(url);
    const title = (rec.title || "").trim() || `Class ${links.length + 1}`;
    links.push({ title: title.slice(0, 120), url: url.slice(0, 500) });
  }
  return links;
}

let recordingsCache: { at: number; byCourseId: Map<string, ClassLinkRow[]> } | null = null;
let recordingsInFlight: Promise<Map<string, ClassLinkRow[]>> | null = null;

async function fetchLmsRecordingsMap(opts?: { force?: boolean }): Promise<Map<string, ClassLinkRow[]>> {
  if (!opts?.force && recordingsCache && Date.now() - recordingsCache.at < 15 * 60_000) {
    return recordingsCache.byCourseId;
  }
  if (!opts?.force && recordingsInFlight) return recordingsInFlight;

  const run = (async () => {
    const { getEnv } = await import("./env.server");
    const key = getEnv("LMS_API_KEY");
    const map = new Map<string, ClassLinkRow[]>();
    if (!key) return map;

    const ctrl =
      typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
        ? { signal: AbortSignal.timeout(20_000) }
        : {};
    const res = await fetch("https://lmsclasses.com/api/external/recordings", {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
      },
      ...ctrl,
    });
    if (!res.ok) {
      console.error("lms recordings HTTP", res.status);
      return map;
    }
    const data = (await res.json()) as { courses?: LmsRecordingsCourse[] };
    for (const course of data.courses || []) {
      const id = (course.courseId || "").trim().toLowerCase();
      if (!id) continue;
      const links = linksFromRecordings(course.recordings);
      if (links.length) map.set(id, links);
    }
    recordingsCache = { at: Date.now(), byCourseId: map };
    return map;
  })();

  recordingsInFlight = run.finally(() => {
    recordingsInFlight = null;
  });
  return recordingsInFlight;
}

function dedupeLinks(links: ClassLinkRow[]): ClassLinkRow[] {
  const seen = new Set<string>();
  return links.filter((l) => {
    if (seen.has(l.url)) return false;
    seen.add(l.url);
    return true;
  });
}

async function resolveClassLinks(
  course: LmsPublicCourse,
  recordings?: Map<string, ClassLinkRow[]>,
): Promise<ClassLinkRow[]> {
  const recs = recordings?.get(course.id.toLowerCase()) || [];
  if (recs.length) return recs;
  return dedupeLinks(youtubeLinksForSlug(course.slug, communitySlugFor(course)));
}

export function slugFromCourseUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.replace(/^www\./, "") === "lmsclasses.com") {
      const m = u.pathname.match(/\/courses\/([^/]+)/);
      if (m?.[1]) return decodeURIComponent(m[1]);
    }
  } catch {
    /* ignore */
  }
  return "";
}

export async function ensureCourseClassLinks<
  T extends {
    id: string;
    url: string;
    community_slug: string;
    class_links: string;
    video_url: string;
    lectures_count: number;
  },
>(s: ReturnType<typeof import("./db.server").sql>, course: T): Promise<T> {
  if (!course.id.startsWith("lms_")) return course;
  const { parseClassLinks } = await import("./certification-meta");
  const existing = parseClassLinks(course);
  const hasMp4 = existing.some((l) => /\.(mp4|webm|ogg)(\?|#|$)/i.test(l.url) && !isYoutubeUrl(l.url));
  if (hasMp4) return course;

  const uuid = uuidFromCourseRowId(course.id);
  let recs: ClassLinkRow[] = [];
  if (uuid) {
    try {
      recs = (await fetchLmsRecordingsMap()).get(uuid) || [];
    } catch (e) {
      console.error("lms recordings hydrate:", e);
    }
  }

  const slug = slugFromCourseUrl(course.url);
  const links = recs.length ? recs : existing.length ? [] : youtubeLinksForSlug(slug, course.community_slug);
  if (!links.length) return course;

  const classJson = JSON.stringify(links);
  const videoUrl = links[0]?.url || "";
  const lectures = links.length;
  await s`
    UPDATE courses
    SET class_links = ${classJson},
        video_url = ${videoUrl},
        lectures_count = ${lectures}
    WHERE id = ${course.id}
  `;
  return {
    ...course,
    class_links: classJson,
    video_url: videoUrl,
    lectures_count: lectures,
  };
}

export async function fetchLmsPublicCourse(slug: string): Promise<LmsPublicCourse | null> {
  const ctrl =
    typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
      ? { signal: AbortSignal.timeout(12_000) }
      : {};
  const res = await fetch(`https://lmsclasses.com/api/public/courses/${encodeURIComponent(slug)}`, ctrl);
  if (!res.ok) return null;
  const data = (await res.json()) as LmsPublicCourse;
  if (!data?.id || !data.slug) return null;
  return data;
}

export async function fetchLmsPublicCourses(): Promise<LmsPublicCourse[]> {
  const ctrl =
    typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
      ? { signal: AbortSignal.timeout(15_000) }
      : {};
  const res = await fetch("https://lmsclasses.com/api/public/courses", ctrl);
  if (!res.ok) throw new Error(`LMS catalogue HTTP ${res.status}`);
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data)) return [];
  return data as LmsPublicCourse[];
}

export type LmsSyncResult = {
  synced: number;
  withVideos: number;
  skipped: number;
};

let lastSyncAt = 0;
let syncInFlight: Promise<LmsSyncResult> | null = null;

export function lmsSyncStale(maxAgeMs = 6 * 60 * 60_000) {
  return Date.now() - lastSyncAt > maxAgeMs;
}

export async function syncLmsCoursesToDb(
  s: ReturnType<typeof import("./db.server").sql>,
  opts?: { force?: boolean; videos?: boolean },
): Promise<LmsSyncResult> {
  if (!opts?.force && syncInFlight) return syncInFlight;
  if (!opts?.force && !lmsSyncStale()) {
    return { synced: 0, withVideos: 0, skipped: 1 };
  }

  const includeVideos = opts?.videos !== false;

  const run = (async (): Promise<LmsSyncResult> => {
    const catalogue = await fetchLmsPublicCourses();
    const recordings = includeVideos
      ? await fetchLmsRecordingsMap({ force: !!opts?.force })
      : new Map<string, ClassLinkRow[]>();
    let synced = 0;
    let withVideos = 0;

    for (const c of catalogue) {
      if (!c?.id || !c.title) continue;
      const id = courseRowId(c.id);
      const classLinks = includeVideos ? await resolveClassLinks(c, recordings) : [];
      if (recordings.get(c.id.toLowerCase())?.length) withVideos += 1;
      const { APP_COURSE_PRICE_INR, CERTIFICATION_COIN_REWARD } = await import("./app-course-price");
      const price = APP_COURSE_PRICE_INR;
      const coins = CERTIFICATION_COIN_REWARD;
      const image = (c.thumbnailUrl || "").trim().slice(0, 800);
      const desc = (c.description || "").slice(0, 4000);
      const duration = (c.duration || "").slice(0, 80);
      const level = (c.level || "Beginner").slice(0, 40);
      const language = (c.language || "English").slice(0, 40);
      const lectures =
        classLinks.length ||
        Math.max(0, Math.floor(Number(c.recordingsCount || c.totalLectures) || 0));
      const hours =
        c.totalHours != null
          ? `${c.totalHours}+ Hours`
          : duration
            ? duration
            : "";
      const subtitle = c.certificate
        ? "Professional Certification"
        : "LMS Classes program";
      const community = communitySlugFor(c);
      const classJson = JSON.stringify(classLinks);
      const videoUrl = classLinks[0]?.url || "";
      const externalUrl = `https://lmsclasses.com/courses/${c.slug}`;

      if (includeVideos) {
        await s`
          INSERT INTO courses (
            id, community_slug, title, description, url, price, coins, image_url,
            category, program_duration, subtitle, lectures_count, hours_label,
            language, level, projects_label, video_url, class_links
          ) VALUES (
            ${id}, ${community}, ${c.title.slice(0, 200)}, ${desc}, ${externalUrl},
            ${price}, ${coins}, ${image},
            ${"LMS"}, ${duration}, ${subtitle}, ${lectures}, ${hours},
            ${language}, ${level}, ${c.certificate ? "Certificate included" : ""},
            ${videoUrl}, ${classJson}
          )
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            description = EXCLUDED.description,
            url = EXCLUDED.url,
            price = EXCLUDED.price,
            coins = EXCLUDED.coins,
            image_url = EXCLUDED.image_url,
            category = EXCLUDED.category,
            program_duration = EXCLUDED.program_duration,
            subtitle = EXCLUDED.subtitle,
            lectures_count = CASE
              WHEN EXCLUDED.class_links LIKE '%storage.googleapis.com%'
                OR EXCLUDED.class_links LIKE '%lmsclasses.com/videos/%'
              THEN EXCLUDED.lectures_count
              WHEN courses.class_links LIKE '%storage.googleapis.com%'
                OR courses.class_links LIKE '%lmsclasses.com/videos/%'
              THEN courses.lectures_count
              ELSE EXCLUDED.lectures_count
            END,
            hours_label = EXCLUDED.hours_label,
            language = EXCLUDED.language,
            level = EXCLUDED.level,
            projects_label = EXCLUDED.projects_label,
            video_url = CASE
              WHEN EXCLUDED.video_url LIKE '%storage.googleapis.com%'
                OR EXCLUDED.video_url LIKE '%lmsclasses.com/videos/%'
              THEN EXCLUDED.video_url
              WHEN courses.video_url LIKE '%storage.googleapis.com%'
                OR courses.video_url LIKE '%lmsclasses.com/videos/%'
              THEN courses.video_url
              WHEN EXCLUDED.video_url <> '' THEN EXCLUDED.video_url
              ELSE courses.video_url
            END,
            class_links = CASE
              WHEN EXCLUDED.class_links LIKE '%storage.googleapis.com%'
                OR EXCLUDED.class_links LIKE '%lmsclasses.com/videos/%'
              THEN EXCLUDED.class_links
              WHEN courses.class_links LIKE '%storage.googleapis.com%'
                OR courses.class_links LIKE '%lmsclasses.com/videos/%'
              THEN courses.class_links
              WHEN length(EXCLUDED.class_links) > 4 AND EXCLUDED.class_links <> '[]'
              THEN EXCLUDED.class_links
              ELSE courses.class_links
            END,
            community_slug = EXCLUDED.community_slug
        `;
      } else {
        await s`
          INSERT INTO courses (
            id, community_slug, title, description, url, price, coins, image_url,
            category, program_duration, subtitle, lectures_count, hours_label,
            language, level, projects_label, video_url, class_links
          ) VALUES (
            ${id}, ${community}, ${c.title.slice(0, 200)}, ${desc}, ${externalUrl},
            ${price}, ${coins}, ${image},
            ${"LMS"}, ${duration}, ${subtitle}, ${lectures}, ${hours},
            ${language}, ${level}, ${c.certificate ? "Certificate included" : ""},
            ${""}, ${"[]"}
          )
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            description = EXCLUDED.description,
            url = EXCLUDED.url,
            price = EXCLUDED.price,
            coins = EXCLUDED.coins,
            image_url = EXCLUDED.image_url,
            category = EXCLUDED.category,
            program_duration = EXCLUDED.program_duration,
            subtitle = EXCLUDED.subtitle,
            lectures_count = CASE
              WHEN EXCLUDED.lectures_count > 0 THEN EXCLUDED.lectures_count
              ELSE courses.lectures_count
            END,
            hours_label = EXCLUDED.hours_label,
            language = EXCLUDED.language,
            level = EXCLUDED.level,
            projects_label = EXCLUDED.projects_label,
            community_slug = EXCLUDED.community_slug
        `;
      }
      synced += 1;
    }

    lastSyncAt = Date.now();
    return { synced, withVideos, skipped: 0 };
  })();

  syncInFlight = run.finally(() => {
    syncInFlight = null;
  });
  return syncInFlight;
}
