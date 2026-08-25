export const SITE = {
  name: "Syncpedia",
  url: "https://www.syncpedia.in",
  studentsUrl: "https://students.syncpedia.in",
  adminUrl: "https://admin.syncpedia.in",
  apiUrl: "https://api.syncpedia.in",
  appUrl: "https://app.syncpedia.in",
  partnerUrl: "https://partner.syncpedia.in",
  cyberUrl: "https://cyber.syncpedia.in",
} as const;

function hostnameOnly(host?: string | null) {
  return (host || "").split(":")[0].toLowerCase();
}

export function isLocalDevHost(host?: string | null) {
  const h = hostnameOnly(host);
  return !h || h === "localhost" || h === "127.0.0.1" || h.endsWith(".local");
}

function withPrefix(path: string, prefix: "/students" | "/admin", defaultLeaf: string) {
  let p = path.startsWith("/") ? path : `/${path}`;
  const hashIdx = p.indexOf("#");
  const hash = hashIdx >= 0 ? p.slice(hashIdx) : "";
  if (hashIdx >= 0) p = p.slice(0, hashIdx);
  const qIdx = p.indexOf("?");
  const query = qIdx >= 0 ? p.slice(qIdx) : "";
  if (qIdx >= 0) p = p.slice(0, qIdx);

  if (!p.startsWith(prefix)) {
    const leaf = p === "/" ? `/${defaultLeaf}` : p;
    p = `${prefix}${leaf}`;
  }
  return { appPath: `${p}${query}${hash}`, pathname: p, query, hash };
}

/**
 * Student portal URL.
 * Local: /students/login (same origin).
 * Live: https://students.syncpedia.in/login
 */
export function studentsPortalUrl(path = "/login", host?: string | null) {
  const { appPath, pathname, query, hash } = withPrefix(path, "/students", "login");
  if (isLocalDevHost(host)) return appPath;
  const sub = pathname.replace(/^\/students/, "") || "/";
  return `${SITE.studentsUrl}${sub}${query}${hash}`;
}

/**
 * Admin portal URL.
 * Local: /admin/login
 * Live: https://admin.syncpedia.in/login
 */
export function adminPortalUrl(path = "/login", host?: string | null) {
  const { appPath, pathname, query, hash } = withPrefix(path, "/admin", "login");
  if (isLocalDevHost(host)) return appPath;
  const sub = pathname.replace(/^\/admin/, "") || "/";
  return `${SITE.adminUrl}${sub}${query}${hash}`;
}

/** Prefer browser host when available; otherwise production hosts in built app. */
export function studentsUrl(path = "/login") {
  const host =
    typeof window !== "undefined"
      ? window.location.hostname
      : process.env.NODE_ENV === "development"
        ? "localhost"
        : "www.syncpedia.in";
  return studentsPortalUrl(path, host);
}

export function adminUrl(path = "/login") {
  const host =
    typeof window !== "undefined"
      ? window.location.hostname
      : process.env.NODE_ENV === "development"
        ? "localhost"
        : "www.syncpedia.in";
  return adminPortalUrl(path, host);
}

/** Community app URL (always absolute — separate host from marketing site). */
export function appUrl(path = "/") {
  const raw = path.startsWith("/") ? path : `/${path}`;
  return `${SITE.appUrl}${raw}`;
}

/** Public internship board on the community app. */
export function appInternshipsUrl() {
  return appUrl("/courses?tab=internship");
}

/**
 * Home / header "Apply for Job" CTA.
 * Lands on student signup; after Google sign-in → student portal dashboard.
 */
export function applyForJobUrl() {
  return studentsUrl("/signup?next=/students/dashboard");
}

/** Navigate to a portal URL (handles cross-subdomain absolute links). */
export function goPortal(url: string) {
  if (typeof window === "undefined") return;
  if (/^https?:\/\//i.test(url)) {
    window.location.assign(url);
    return;
  }
  window.location.assign(url);
}
