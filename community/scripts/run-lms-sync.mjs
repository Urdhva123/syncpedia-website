import { readFileSync } from "fs";
import { neon } from "@neondatabase/serverless";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);

const sql = neon(env.DATABASE_URL);

const LMS_VIDEO_FOLDER = {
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

function communitySlugFor(course) {
  const t = `${course.title} ${course.slug}`.toLowerCase();
  if (/market|canva|seo|social/.test(t)) return "marketing";
  if (/ai|machine learning|prompt|llm/.test(t)) return "ai";
  if (/cyber|security/.test(t)) return "cybersec";
  if (/uiux|design|figma/.test(t)) return "uiux";
  if (/data|analytics|analysis/.test(t)) return "data";
  if (/cloud|devops|aws|azure/.test(t)) return "cloud";
  if (/python|java|stack|front|program|android|embed|iot|vlsi/.test(t)) return "programming";
  return "startup";
}

function courseRowId(lmsId) {
  return `lms_${lmsId.replace(/-/g, "").slice(0, 40)}`;
}

async function headOk(url) {
  try {
    const res = await fetch(url, { method: "HEAD", redirect: "manual" });
    return res.status === 200;
  } catch {
    return false;
  }
}

async function listFolderVideos(folder) {
  const out = [];
  for (let i = 1; i <= 12; i++) {
    const url = `https://lmsclasses.com/videos/${folder}/video${i}.mp4`;
    if (!(await headOk(url))) break;
    out.push(url);
  }
  return out;
}

const catalogue = await (await fetch("https://lmsclasses.com/api/public/courses")).json();
console.log("catalogue", catalogue.length);

let synced = 0;
let withVideos = 0;

for (const c of catalogue) {
  if (!c?.id || !c.title) continue;
  const id = courseRowId(c.id);
  const folder = LMS_VIDEO_FOLDER[c.slug] || c.slug.replace(/-/g, "");
  const links = [];
  if (c.demoVideoUrl) links.push({ title: "Demo", url: c.demoVideoUrl });
  if (folder) {
    const videos = await listFolderVideos(folder);
    videos.forEach((url, i) => links.push({ title: `Class ${i + 1}`, url }));
  }
  if (links.length) withVideos += 1;

  const price = Math.max(0, Math.floor(Number(c.price) || 0));
  const coins = price > 0 ? 80 : 40;
  const image = (c.thumbnailUrl || "").trim().slice(0, 800);
  const desc = (c.description || "").slice(0, 4000);
  const duration = (c.duration || "").slice(0, 80);
  const level = (c.level || "Beginner").slice(0, 40);
  const language = (c.language || "English").slice(0, 40);
  const lectures = links.length || 0;
  const hours = duration || "";
  const subtitle = c.certificate ? "Professional Certification" : "LMS Classes program";
  const community = communitySlugFor(c);
  const classJson = JSON.stringify(links);
  const videoUrl = links[0]?.url || "";
  const externalUrl = `https://lmsclasses.com/courses/${c.slug}`;

  try {
    await sql`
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
    synced += 1;
    console.log("ok", synced, c.title, links.length);
  } catch (e) {
    console.error("FAIL", c.title, e.message || e);
  }
}

console.log(JSON.stringify({ synced, withVideos }));
const counts = await sql`SELECT count(*)::int AS n, count(*) FILTER (WHERE id LIKE 'lms_%')::int AS lms FROM courses`;
console.log(counts[0]);
