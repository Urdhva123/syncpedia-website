import { NextRequest, NextResponse } from "next/server";
import { isLocalDevHost } from "@/lib/site";

/**
 * Host-aware routing + honeypot bait on the marketing host.
 *
 * Real portals stay on admin.syncpedia.in / students.syncpedia.in.
 * On www (and apex), common scanner paths rewrite to fake desks with 10k decoy rows.
 * Localhost keeps real /admin and /students for development.
 */

const ADMIN_BAIT = [
  "/admin",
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
  "/admin/login",
  "/admin/dashboard",
  "/admin/index",
  "/admin/home",
];

const STUDENT_BAIT = [
  "/student",
  "/students",
  "/student/login",
  "/students/login",
  "/student/dashboard",
  "/students/dashboard",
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
  if (host.startsWith("admin.") || host.startsWith("students.") || host.startsWith("api.")) {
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

  if (isMarketingHost(host)) {
    if (pathname.startsWith("/honey/") || pathname === "/honey") {
      return NextResponse.next();
    }
    if (matchesBait(pathname, ADMIN_BAIT) || pathname.startsWith("/admin")) {
      return rewritePath("/honey/admin");
    }
    if (matchesBait(pathname, STUDENT_BAIT) || pathname.startsWith("/students") || pathname.startsWith("/student")) {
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
