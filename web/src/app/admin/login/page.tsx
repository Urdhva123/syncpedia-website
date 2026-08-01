import type { Metadata } from "next";
import { AdminLoginClient } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return <AdminLoginClient />;
}
