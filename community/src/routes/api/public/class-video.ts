import { createFileRoute } from "@tanstack/react-router";

const ALLOWED_HOSTS = new Set([
  "lmsclasses.com",
  "syncpedia.in",
  "app.syncpedia.in",
  "hostinger.com",
  // Public sample / demo MP4 hosts
  "commondatastorage.googleapis.com",
  "storage.googleapis.com",
  "w3schools.com",
  "www.w3schools.com",
]);

const ALLOWED_SUFFIXES = [
  ".syncpedia.in",
  ".lmsclasses.com",
  ".hostinger.com",
  ".w3schools.com",
  ".archive.org",
];

function isAllowedVideoUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    const hostOk =
      ALLOWED_HOSTS.has(host) ||
      ALLOWED_HOSTS.has(`www.${host}`) ||
      ALLOWED_SUFFIXES.some((s) => host === s.slice(1) || host.endsWith(s));
    if (!hostOk) return null;
    if (!/\.(mp4|webm|ogg)(\?|#|$)/i.test(u.pathname + u.search)) return null;
    return u;
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/api/public/class-video")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const src = new URL(request.url).searchParams.get("src");
        if (!src) return new Response("Missing src", { status: 400 });

        const target = isAllowedVideoUrl(src);
        if (!target) return new Response("URL not allowed", { status: 403 });

        const range = request.headers.get("range");
        const upstream = await fetch(target.toString(), {
          redirect: "follow",
          headers: {
            ...(range ? { Range: range } : {}),
            // Prefer a normal browser UA — some CDNs block custom bots
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            Accept: "video/mp4,video/*,*/*;q=0.8",
          },
        });

        if (!upstream.ok && upstream.status !== 206) {
          return new Response("Upstream error", { status: upstream.status });
        }

        const headers = new Headers();
        const pass = ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"];
        for (const key of pass) {
          const val = upstream.headers.get(key);
          if (val) headers.set(key, val);
        }
        headers.set("cache-control", "public, max-age=3600");

        return new Response(upstream.body, {
          status: upstream.status,
          headers,
        });
      },
    },
  },
});
