import type { Metadata } from "next";
import { StudentDashboardClient } from "@/components/students/StudentDashboardClient";

export const metadata: Metadata = {
  title: "Student Dashboard",
  robots: { index: false, follow: false },
};

export default function StudentDashboardPage() {
  return <StudentDashboardClient />;
}
