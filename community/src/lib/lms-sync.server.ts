/**
 * Sync public LMS Classes catalogue into Syncpedia `courses`.
 * Catalogue: https://lmsclasses.com/api/public/courses
 * Lesson MP4s: public CDN paths under /videos/{folder}/videoN.mp4
 *
 * Note: `lms_live_*` tokens are session cookies that only redirect to login —
 * they are not course content IDs.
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
  certificate: boolean;
  demoVideoUrl: string | null;
};

/** Known public video folders (slug → CDN folder). */
const LMS_VIDEO_FOLDER: Record<string, string> = {
  devops: "devops",
  "data-analysis": "dataanalysis",
  "business-analysis": "businessanalysis",
  "software-testing": "softwaretesting",
  "digital-marketing-canva": "canva",
  "digital-marketing": "canva",
  "cloud-computing": "cloudcomputing",
  autocad: "autocad",
  "cyber-security": "cybersecurity",
  "medical-coding": "medicalcoding",
  "full-stack-web-development": "fullstackweb",
  "embedded-system": "embeddedsystem",
  hev: "hev",
};

const MAX_VIDEOS = 12;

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

async function headOk(url: string): Promise<boolean> {
  try {
    const ctrl = typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
      ? { signal: AbortSignal.timeout(8000) }
      : {};
    const res = await fetch(url, { method: "HEAD", redirect: "manual", ...ctrl });
    return res.status === 200;
  } catch {
    return false;
  }
}

async function listFolderVideos(folder: string): Promise<string[]> {
  const out: string[] = [];
  for (let i = 1; i <= MAX_VIDEOS; i++) {
    const url = `https://lmsclasses.com/videos/${folder}/video${i}.mp4`;
    if (!(await headOk(url))) break;
    out.push(url);
  }
  return out;
}

async function resolveClassLinks(course: LmsPublicCourse): Promise<{ title: string; url: string }[]> {
  const links: { title: string; url: string }[] = [];
  if (course.demoVideoUrl?.trim()) {
    links.push({ title: "Demo", url: course.demoVideoUrl.trim() });
  }

  const folder =
    LMS_VIDEO_FOLDER[course.slug] ||
    course.slug.replace(/-/g, "") ||
    course.slug.split("-")[0] ||
    "";

  if (folder) {
    const videos = await listFolderVideos(folder);
    for (let i = 0; i < videos.length; i++) {
      links.push({ title: `Class ${i + 1}`, url: videos[i]! });
    }
  }

  // Dedupe by URL
  const seen = new Set<string>();
  return links.filter((l) => {
    if (seen.has(l.url)) return false;
    seen.add(l.url);
    return true;
  });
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
    let synced = 0;
    let withVideos = 0;

    for (const c of catalogue) {
      if (!c?.id || !c.title) continue;
      const id = courseRowId(c.id);
      const classLinks = includeVideos ? await resolveClassLinks(c) : [];
      if (classLinks.length) withVideos += 1;
      const price = Math.max(0, Math.floor(Number(c.price) || 0));
      const coins = price > 0 ? 80 : 40;
      const image = (c.thumbnailUrl || "").trim().slice(0, 800);
      const desc = (c.description || "").slice(0, 4000);
      const duration = (c.duration || "").slice(0, 80);
      const level = (c.level || "Beginner").slice(0, 40);
      const language = (c.language || "English").slice(0, 40);
      const lectures = classLinks.length || Math.max(0, Math.floor(Number(c.totalLectures) || 0));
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
            lectures_count = EXCLUDED.lectures_count,
            hours_label = EXCLUDED.hours_label,
            language = EXCLUDED.language,
            level = EXCLUDED.level,
            projects_label = EXCLUDED.projects_label,
            video_url = EXCLUDED.video_url,
            class_links = EXCLUDED.class_links,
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
