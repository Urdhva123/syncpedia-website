/** Turn raw fetch/nginx/HTML failures into short user-facing copy. */
export function friendlyErrorMessage(err: unknown, fallback = "Something went wrong. Try again."): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : fallback;
  const msg = String(raw ?? "").trim();
  if (!msg) return fallback;

  const lower = msg.toLowerCase();
  if (
    lower.includes("502") ||
    lower.includes("bad gateway") ||
    lower.includes("503") ||
    lower.includes("504") ||
    lower.includes("<html") ||
    lower.includes("<!doctype")
  ) {
    return "Server is restarting — wait a few seconds and try again.";
  }
  if (lower.includes("failed to fetch") || lower.includes("networkerror") || lower.includes("load failed")) {
    return "Network error — check your connection and try again.";
  }
  if (msg.length > 180 || msg.includes("<") || msg.includes("{")) {
    return fallback;
  }
  return msg;
}
