/** Force https for media URLs served on the HTTPS app (avoids mixed-content warnings). */
export function ensureHttpsUrl(url: string | null | undefined): string {
  const u = (url ?? "").trim();
  if (!u) return "";
  if (u.startsWith("http://")) return `https://${u.slice(7)}`;
  return u;
}

export function ensureHttpsUrlOrNull(url: string | null | undefined): string | null {
  const u = ensureHttpsUrl(url);
  return u || null;
}
