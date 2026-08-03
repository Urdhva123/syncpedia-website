import { createFileRoute } from "@tanstack/react-router";
import { loadHotFeed } from "@/lib/hot.functions";

/**
 * Public Hot feed for the marketing site (daily blogs / SEO sync).
 * GET /api/public/hot?limit=10
 */
export const Route = createFileRoute("/api/public/hot")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const limitRaw = Number(url.searchParams.get("limit") || "10");
        const limit = Math.min(30, Math.max(1, Number.isFinite(limitRaw) ? limitRaw : 10));
        const imagedOnly = url.searchParams.get("images") !== "0";

        try {
          let items = await loadHotFeed(Math.max(limit * 3, 40));
          if (imagedOnly) {
            items = items.filter((i) => Boolean(i.imageUrl || i.thumbnail));
          }
          items = items.slice(0, limit);

          return Response.json(
            {
              ok: true,
              updatedAt: new Date().toISOString(),
              count: items.length,
              items: items.map((i) => ({
                id: i.id,
                title: i.title,
                url: i.url,
                source: i.source,
                bucket: i.bucket,
                imageUrl: i.imageUrl || i.thumbnail || null,
                summary: i.summary || null,
                pinned: Boolean(i.pinned),
                createdAt: i.createdAt,
              })),
            },
            {
              headers: {
                "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
                "Access-Control-Allow-Origin": "*",
              },
            },
          );
        } catch (e) {
          return Response.json(
            {
              ok: false,
              error: e instanceof Error ? e.message : "unavailable",
              items: [],
            },
            { status: 500 },
          );
        }
      },
    },
  },
});
