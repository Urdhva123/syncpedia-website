/**
 * Browser/server client for Syncpedia Apps API.
 * Secrets never live here - only public base URL.
 * In the browser, prefer same-origin `/api` (Next rewrite) to avoid CORS during local Next.
 */

export function appsApiBase(): string {
  // Browser: always same-origin `/api` (Next rewrite or Nginx → Apps API).
  // Avoids CORS and broken absolute URLs baked into the client bundle.
  if (typeof window !== "undefined") {
    return "";
  }
  return (
    process.env.APPS_API_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_APPS_API_URL ||
    "http://127.0.0.1:8790"
  );
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

const SAFE = "Something went wrong. Please try again shortly.";

export async function apiGet<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${appsApiBase()}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.headers || {}),
      },
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      return { ok: false, status: res.status, error: SAFE };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0, error: SAFE };
  }
}

export async function apiPost<T>(
  path: string,
  body: Record<string, unknown>,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${appsApiBase()}${path}`, {
      method: "POST",
      ...init,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init?.headers || {}),
      },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      return { ok: false, status: res.status, error: SAFE };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0, error: SAFE };
  }
}
