import raw from "./blogs.json";
import { SITE } from "@/lib/site";

export type BlogPost = {
  id: number;
  slug: string;
  title: string;
  topic: string;
  color: string;
  source: string;
  publisher: string;
  date: string;
  iso_date: string;
  summary: string;
  read_minutes: number;
  body: string;
};

export const BLOGS = raw as BlogPost[];

export const BLOGS_BY_SLUG = Object.fromEntries(BLOGS.map((b) => [b.slug, b])) as Record<
  string,
  BlogPost
>;

export function getBlog(slug: string): BlogPost | undefined {
  return BLOGS_BY_SLUG[slug];
}

export function blogImage(slug: string): string {
  return `/assets/news/${slug}.svg`;
}

export function blogAbsoluteUrl(slug: string): string {
  return `${SITE.url}/blogs/${slug}`;
}

export function blogAbsoluteImage(slug: string): string {
  return `${SITE.url}${blogImage(slug)}`;
}

/** Newest first — used for Live / Trending rails. */
export function blogsByDateDesc(limit?: number): BlogPost[] {
  const sorted = [...BLOGS].sort(
    (a, b) => new Date(b.iso_date).getTime() - new Date(a.iso_date).getTime(),
  );
  return typeof limit === "number" ? sorted.slice(0, limit) : sorted;
}

export function relatedBlogs(post: BlogPost, limit = 4): BlogPost[] {
  const sameTopic = BLOGS.filter((b) => b.slug !== post.slug && b.topic === post.topic);
  const others = BLOGS.filter((b) => b.slug !== post.slug && b.topic !== post.topic);
  return [...sameTopic, ...others].slice(0, limit);
}

/** Rewrite legacy HTML hrefs inside blog bodies for the Next app. */
export function rewriteBlogHtml(html: string): string {
  return html
    .replace(/href="\.\.\/blogs\.html"/g, 'href="/blogs"')
    .replace(/href="\.\.\/courses\.html"/g, 'href="/courses"')
    .replace(/href="blogs\.html"/g, 'href="/blogs"')
    .replace(/href="courses\.html"/g, 'href="/courses"')
    .replace(/href="blogs\/([^"]+)\.html"/g, 'href="/blogs/$1"')
    .replace(/href="\.\.\/jobs\.html"/g, 'href="/jobs"')
    .replace(/href="jobs\.html"/g, 'href="/jobs"')
    .replace(/href="\.\.\/mentor-apply\.html"/g, 'href="/mentor-apply"')
    .replace(/href="mentor-apply\.html"/g, 'href="/mentor-apply"');
}
