import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentLoginClient } from "@/components/students/StudentLoginClient";

export const metadata: Metadata = {
  title: "Student Sign Up",
  robots: { index: false, follow: false },
};

export default function StudentSignupPage() {
  return (
    <Suspense
      fallback={
        <div className="auth-page">
          <main className="auth-shell">
            <p>Loading…</p>
          </main>
        </div>
      }
    >
      <StudentLoginClient mode="signup" />
    </Suspense>
  );
}
