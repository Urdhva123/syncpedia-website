import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Syncpedia Admin",
  robots: { index: false, follow: false },
};

export default function AdminDashboardPage() {
  return <AdminDashboardClient />;
}
