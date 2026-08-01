import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** Keep decoy desks out of polite crawlers; bait paths stay reachable for scanners. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/honey/", "/api/honey/", "/admin/", "/students/", "/student/"],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
