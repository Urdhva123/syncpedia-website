import { createFileRoute, Outlet } from "@tanstack/react-router";

/** Layout — child routes: /quizzes/$id/ (detail), /quizzes/$id/leaderboard */
export const Route = createFileRoute("/quizzes/$id")({
  component: () => <Outlet />,
});
