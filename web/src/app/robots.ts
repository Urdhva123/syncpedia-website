import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** Keep decoy desks out of polite crawlers; real /admin /students redirect to portals. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/honey/", "/api/honey/", "/administrator", "/wp-admin", "/phpmyadmin"],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
