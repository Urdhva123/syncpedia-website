import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    // Keep Turbopack rooted on the Next app, not the monorepo parent.
    root: webRoot,
  },
  images: {
    remotePatterns: [],
    unoptimized: false,
    qualities: [75, 90, 92],
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/about.html", destination: "/about", permanent: true },
      { source: "/contact.html", destination: "/contact", permanent: true },
      { source: "/courses.html", destination: "/courses", permanent: true },
      {
        source: "/courses/cybersecurity",
        destination: "/courses/cybersecurity-ethical-hacking-pro#track-foundation",
        permanent: false,
      },
      {
        source: "/courses/cehp",
        destination: "/courses/cybersecurity-ethical-hacking-pro#track-cehp",
        permanent: false,
      },
      { source: "/blogs.html", destination: "/blogs", permanent: true },
      { source: "/mentors.html", destination: "/", permanent: true },
      { source: "/mentors", destination: "/", permanent: true },
      { source: "/mentors/:id", destination: "/", permanent: true },
      { source: "/terms.html", destination: "/terms", permanent: true },
      { source: "/privacy.html", destination: "/privacy", permanent: true },
      { source: "/refunds.html", destination: "/refunds", permanent: true },
      { source: "/payments.html", destination: "/payments", permanent: true },
      { source: "/course-policy.html", destination: "/course-policy", permanent: true },
      { source: "/license.html", destination: "/license", permanent: true },
      { source: "/stories.html", destination: "/blogs", permanent: true },
      { source: "/login.html", destination: "/students/login", permanent: true },
      { source: "/signup.html", destination: "/students/signup", permanent: true },
      { source: "/dashboard.html", destination: "/students/dashboard", permanent: true },
      { source: "/job-apply.html", destination: "/students/job-apply", permanent: true },
      { source: "/students/index.html", destination: "/students/login", permanent: true },
      { source: "/students/login.html", destination: "/students/login", permanent: true },
      { source: "/students/signup.html", destination: "/students/signup", permanent: true },
      { source: "/students/dashboard.html", destination: "/students/dashboard", permanent: true },
      { source: "/students/job-apply.html", destination: "/students/job-apply", permanent: true },
      { source: "/admin/index.html", destination: "/admin/login", permanent: true },
      { source: "/admin/dashboard.html", destination: "/admin/dashboard", permanent: true },
      { source: "/blogs/:slug.html", destination: "/blogs/:slug", permanent: true },
    ];
  },
  async rewrites() {
    const api =
      process.env.APPS_API_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_APPS_API_URL ||
      "http://127.0.0.1:8790";
    return [
      {
        source: "/api/:path*",
        destination: `${api}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
