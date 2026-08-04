/** Share current page / post URL — Web Share API with clipboard fallback. */
export async function shareUrl(opts: {
  title: string;
  url?: string;
  text?: string;
}): Promise<"shared" | "copied" | "failed"> {
  if (typeof window === "undefined") return "failed";
  const url = opts.url ?? window.location.href;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({ title: opts.title, text: opts.text, url });
      return "shared";
    }
  } catch (e) {
    // User cancel — treat as ok-ish
    if (e instanceof DOMException && e.name === "AbortError") return "failed";
  }
  try {
    await navigator.clipboard?.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}

export function postSharePath(postId: string): string {
  if (typeof window === "undefined") return `/p/${postId}`;
  return `${window.location.origin}/p/${postId}`;
}

/** Public profile URL others can open to Follow you. */
export function profileSharePath(uniqueId: string): string {
  const id = uniqueId.trim();
  if (typeof window === "undefined") return `/u/${encodeURIComponent(id)}`;
  return `${window.location.origin}/u/${encodeURIComponent(id)}`;
}
