import type { MetadataRoute } from "next";
import { BLOGS } from "@/data/blogs";
import { getDailyHotPosts } from "@/lib/hot-news";
import { SITE } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/blogs",
    "/courses",
    "/jobs",
    "/about",
    "/contact",
    "/mentor-apply",
  ].map((path) => ({
    url: `${SITE.url}${path || "/"}`,
    lastModified: now,
    changeFrequency: path === "/blogs" ? "daily" : "weekly",
    priority: path === "" ? 1 : path === "/blogs" ? 0.9 : 0.7,
  }));

  const blogRoutes: MetadataRoute.Sitemap = BLOGS.map((b) => ({
    url: `${SITE.url}/blogs/${b.slug}`,
    lastModified: new Date(b.iso_date),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  let dailyRoutes: MetadataRoute.Sitemap = [];
  try {
    const daily = await getDailyHotPosts(10);
    dailyRoutes = daily.map((b) => ({
      url: `${SITE.url}/blogs/trending/${b.slug}`,
      lastModified: new Date(b.iso_date),
      changeFrequency: "daily" as const,
      priority: 0.85,
    }));
  } catch {
    dailyRoutes = [];
  }

  return [...staticRoutes, ...dailyRoutes, ...blogRoutes];
}
