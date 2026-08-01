"use client";

/**
 * Invisible Turnstile for Next forms.
 * Soft-disables when site key missing (API also skips verification).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { appsApiBase } from "@/lib/api";

type TurnstileApi = {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string;
      size: string;
      callback: (token: string) => void;
      "error-callback"?: () => void;
      "expired-callback"?: () => void;
    },
  ) => string;
  execute: (id: string, opts?: { action?: string }) => void;
  reset: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

async function loadScript(): Promise<void> {
  if (window.turnstile) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src^="https://challenges.cloudflare.com/turnstile"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("turnstile")));
      if (window.turnstile) resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("turnstile"));
    document.head.appendChild(s);
  });
}

export function useTurnstileToken() {
  const [siteKey, setSiteKey] = useState("");
  const [ready, setReady] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);
  const pending = useRef<{
    resolve: (t: string) => void;
    reject: (e: Error) => void;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${appsApiBase()}/api/turnstile/config`);
        const data = (await res.json().catch(() => ({}))) as {
          siteKey?: string;
          enabled?: boolean;
        };
        if (cancelled) return;
        const key = data.siteKey || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
        setSiteKey(key);
        if (!key || data.enabled === false) {
          setReady(true);
          return;
        }
        await loadScript();
        if (cancelled || !hostRef.current || !window.turnstile) {
          setReady(true);
          return;
        }
        widgetId.current = window.turnstile.render(hostRef.current, {
          sitekey: key,
          size: "invisible",
          callback: (token) => {
            pending.current?.resolve(token);
            pending.current = null;
          },
          "error-callback": () => {
            pending.current?.reject(new Error("turnstile"));
            pending.current = null;
          },
          "expired-callback": () => {
            if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
          },
        });
        setReady(true);
      } catch {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const getToken = useCallback(async (action: string): Promise<string | null> => {
    if (!siteKey || !widgetId.current || !window.turnstile) return null;
    return new Promise((resolve, reject) => {
      pending.current = {
        resolve: (t) => resolve(t),
        reject,
      };
      try {
        window.turnstile!.execute(widgetId.current!, { action });
      } catch (err) {
        pending.current = null;
        reject(err instanceof Error ? err : new Error("turnstile"));
      }
    });
  }, [siteKey]);

  const Host = (
    <div
      ref={hostRef}
      id="syncpedia-turnstile-host"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
      aria-hidden="true"
    />
  );

  return { Host, getToken, ready, enabled: Boolean(siteKey) };
}
