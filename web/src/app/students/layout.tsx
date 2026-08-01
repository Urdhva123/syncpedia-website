import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Student Login",
  robots: { index: false, follow: false },
};

export default function StudentsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
