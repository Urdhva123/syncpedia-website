/** CyberSync path helpers — cyber.syncpedia.in serves /cyber at root. */

export function cyberBaseFromHost(host?: string | null): string {
  const h = String(host || "")
    .split(",")[0]
    .trim()
    .split(":")[0]
    .toLowerCase();
  if (h.startsWith("cyber.")) return "";
  return "/cyber";
}

/** Prefer forwarded / cyber markers from edge, then host. */
export function cyberBaseFromHeaders(h: { get(name: string): string | null }): string {
  if (h.get("x-cyber-site") === "1") return "";
  return cyberBaseFromHost(h.get("x-forwarded-host") || h.get("host"));
}

export function cyberHref(path: string, base = "/cyber"): string {
  const leaf = path.startsWith("/") ? path : `/${path}`;
  if (!base) {
    if (leaf === "/cyber" || leaf === "/cyber/") return "/";
    return leaf.replace(/^\/cyber/, "") || "/";
  }
  if (leaf === "/" || leaf === "") return base;
  if (leaf.startsWith(base)) return leaf;
  return `${base}${leaf}`;
}

export const CYBER_SITE = {
  name: "CyberSync",
  parent: "Syncpedia",
  url: "https://cyber.syncpedia.in",
  region: "Telangana + Andhra Pradesh",
} as const;
