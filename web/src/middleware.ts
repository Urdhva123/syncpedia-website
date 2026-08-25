import { NextRequest, NextResponse } from "next/server";
import { adminPortalUrl, isLocalDevHost, studentsPortalUrl } from "@/lib/site";

/**
 * Host-aware routing + honeypot bait on the marketing host.
 *
 * Real portals: admin.syncpedia.in / students.syncpedia.in
 * On www: /admin and /students redirect to those real portals.
 * Scanner-only bait (wp-admin, phpmyadmin, /student, …) → fake desks.
 * Localhost keeps real /admin and /students for development.
 */

/** Scanner bait only — do NOT include /admin or /students (those are real). */
const ADMIN_BAIT = [
  "/administrator",
  "/wp-admin",
  "/wp-login.php",
  "/phpmyadmin",
  "/pma",
  "/backend",
  "/console",
  "/panel",
  "/cpanel",
  "/manage",
  "/management",
  "/admin.php",
  "/login.php",
  "/user/login",
];

const STUDENT_BAIT = [
  "/student",
  "/learner",
  "/learners",
  "/campus",
  "/my-account",
  "/signin",
  "/sign-in",
];

function matchesBait(pathname: string, list: string[]): boolean {
  const p = pathname.replace(/\/+$/, "") || "/";
  return list.some((b) => p === b || p.startsWith(`${b}/`));
}

function isMarketingHost(host: string): boolean {
  if (isLocalDevHost(host)) return false;
  if (
    host.startsWith("admin.") ||
    host.startsWith("students.") ||
    host.startsWith("partner.") ||
    host.startsWith("cyber.") ||
    host.startsWith("api.")
  ) {
    return false;
  }
  return true;
}

export function middleware(req: NextRequest) {
  const host = req.headers.get("host") || "";
  const { pathname } = req.nextUrl;

  if (pathname === "/course-details.html" || pathname === "/course-details") {
    const slug = req.nextUrl.searchParams.get("c");
    const url = req.nextUrl.clone();
    url.pathname = slug ? `/courses/${slug}` : "/courses";
    url.search = "";
    return NextResponse.redirect(url, 308);
  }
  if (pathname === "/mentor-details.html" || pathname === "/mentor-details") {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url, 308);
  }

  const rewritePath = (path: string) => {
    const url = req.nextUrl.clone();
    url.protocol = "http:";
    url.pathname = path;
    return NextResponse.rewrite(url);
  };

  const rewriteCyber = (path: string) => {
    const reqHeaders = new Headers(req.headers);
    reqHeaders.set("x-cyber-site", "1");
    const url = req.nextUrl.clone();
    url.protocol = "http:";
    url.pathname = path;
    return NextResponse.rewrite(url, { request: { headers: reqHeaders } });
  };

  if (host.startsWith("admin.")) {
    if (pathname === "/community" || pathname.startsWith("/community/")) {
      return NextResponse.next();
    }
    if (pathname === "/" || pathname === "") {
      return rewritePath("/admin/login");
    }
    if (
      !pathname.startsWith("/admin") &&
      !pathname.startsWith("/_next") &&
      !pathname.startsWith("/api") &&
      !pathname.startsWith("/assets") &&
      !pathname.startsWith("/curriculum-pdf") &&
      !pathname.startsWith("/pdf.worker") &&
      !pathname.startsWith("/honey")
    ) {
      return rewritePath(`/admin${pathname === "/" ? "/login" : pathname}`);
    }
  }

  if (host.startsWith("students.")) {
    if (pathname === "/" || pathname === "") {
      return rewritePath("/students/login");
    }
    if (
      !pathname.startsWith("/students") &&
      !pathname.startsWith("/_next") &&
      !pathname.startsWith("/api") &&
      !pathname.startsWith("/assets") &&
      !pathname.startsWith("/courses") &&
      !pathname.startsWith("/curriculum-pdf") &&
      !pathname.startsWith("/pdf.worker") &&
      !pathname.startsWith("/honey")
    ) {
      return rewritePath(`/students${pathname}`);
    }
  }

  if (host.startsWith("cyber.")) {
    if (pathname === "/" || pathname === "") {
      return rewriteCyber("/cyber");
    }
    if (
      !pathname.startsWith("/cyber") &&
      !pathname.startsWith("/_next") &&
      !pathname.startsWith("/api") &&
      !pathname.startsWith("/assets") &&
      pathname !== "/favicon.ico" &&
      pathname !== "/icon.png" &&
      pathname !== "/apple-icon.png"
    ) {
      return rewriteCyber(`/cyber${pathname}`);
    }
  }

  if (host.startsWith("partner.")) {
    // Partner site serves the cyber partnership page at the root URL.
    if (pathname === "/" || pathname === "" || pathname === "/partner") {
      return rewritePath("/partner/cyber");
    }
    // Old /cyber bookmark → clean root
    if (pathname === "/cyber" || pathname === "/cyber/") {
      const dest = req.nextUrl.clone();
      dest.pathname = "/";
      return NextResponse.redirect(dest, 308);
    }
    if (
      !pathname.startsWith("/partner") &&
      !pathname.startsWith("/_next") &&
      !pathname.startsWith("/api") &&
      !pathname.startsWith("/assets") &&
      pathname !== "/favicon.ico" &&
      pathname !== "/icon.png" &&
      pathname !== "/apple-icon.png"
    ) {
      return rewritePath(`/partner${pathname}`);
    }
  }

  if (isMarketingHost(host)) {
    if (pathname.startsWith("/honey/") || pathname === "/honey") {
      return NextResponse.next();
    }

    // Real portals — always send people to the live desks
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      const dest = adminPortalUrl(`${pathname}${req.nextUrl.search}`, host);
      return NextResponse.redirect(dest, 308);
    }
    if (pathname === "/students" || pathname.startsWith("/students/")) {
      const dest = studentsPortalUrl(`${pathname}${req.nextUrl.search}`, host);
      return NextResponse.redirect(dest, 308);
    }

    // Scanner bait → decoy desks
    if (matchesBait(pathname, ADMIN_BAIT)) {
      return rewritePath("/honey/admin");
    }
    if (matchesBait(pathname, STUDENT_BAIT)) {
      return rewritePath("/honey/student");
    }
  }

  if (isLocalDevHost(host)) {
    if (pathname === "/student" || pathname.startsWith("/student/")) {
      return rewritePath("/honey/student");
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
