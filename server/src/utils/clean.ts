/** Strip HTML/control chars before storing or forwarding to payment providers. */
export function clean(str: unknown, max = 200): string {
  return String(str || "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .trim()
    .slice(0, max);
}

/** Safer field for names/titles — no tags, no angle brackets, no CRLF. */
export function cleanPlain(str: unknown, max = 200): string {
  return clean(str, max)
    .replace(/<[^>]*>/g, "")
    .replace(/[<>`]/g, "")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, max);
}

export function cleanEmail(str: unknown): string {
  return clean(str, 120).toLowerCase();
}

export function cleanSlug(str: unknown): string {
  const s = clean(str, 120).toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{1,118}$/.test(s)) return "";
  return s;
}
