import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/gigs")({
  beforeLoad: ({ location }) => {
    // Parent of /gigs/$id — only redirect the bare /gigs index, never detail pages.
    const path = (location.pathname.split("?")[0] ?? "").replace(/\/+$/, "") || "/";
    if (path === "/gigs") {
      throw redirect({ to: "/quizzes", search: { tab: "gigs" } });
    }
  },
});
