/**
 * Meta Pixel (browser) for app.syncpedia.in
 * Pixel ID is public; pairs with server CAPI via shared event_id.
 */
import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";

export const META_PIXEL_ID = "2321403888602996";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

function ensurePixel() {
  if (typeof window === "undefined") return;
  if (typeof window.fbq === "function") return;

  const f = window as Window & { fbq?: (...args: unknown[]) => void; _fbq?: unknown };
  // Meta base snippet
  const n: any = (f.fbq = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod.apply(n, args);
    else n.queue.push(args);
  });
  if (!f._fbq) f._fbq = n;
  n.push = n;
  n.loaded = true;
  n.version = "2.0";
  n.queue = [] as unknown[];
  const t = document.createElement("script");
  t.async = true;
  t.src = "https://connect.facebook.net/en_US/fbevents.js";
  const s = document.getElementsByTagName("script")[0];
  s?.parentNode?.insertBefore(t, s);

  window.fbq?.("init", META_PIXEL_ID);
  window.fbq?.("track", "PageView");
}

export function newMetaEventId(): string {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* ignore */
  }
  return `sp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function trackMetaPixel(
  eventName: string,
  params: Record<string, unknown> = {},
  eventId?: string,
) {
  if (typeof window === "undefined") return;
  ensurePixel();
  const id = eventId || newMetaEventId();
  try {
    window.fbq?.("track", eventName, params, { eventID: id });
  } catch {
    /* ignore */
  }
  return id;
}

/** Mount once in root — PageView + ViewContent on route changes. */
export function MetaPixelRoot() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const first = useRef(true);

  useEffect(() => {
    ensurePixel();
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ensurePixel();
    // SPA navigations: treat as ViewContent (education catalog pages)
    trackMetaPixel("ViewContent", {
      content_name: pathname,
      content_category: "app",
    });
  }, [pathname]);

  return (
    <noscript>
      <img
        height="1"
        width="1"
        style={{ display: "none" }}
        src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
        alt=""
      />
    </noscript>
  );
}
