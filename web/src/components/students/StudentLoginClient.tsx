"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { SITE, applyForJobUrl, studentsUrl } from "@/lib/site";
import { readStudentSession, writeStudentSession } from "@/lib/session";

function resolveStudentNext(raw: string | null): string {
  if (!raw) return "/students/dashboard";
  if (raw.startsWith("/")) {
    if (raw.startsWith("/students")) return raw;
    return `/students${raw === "/" ? "/dashboard" : raw}`;
  }
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    const allowed =
      host.startsWith("students.") ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.endsWith(".syncpedia.in");
    if (!allowed) return "/students/dashboard";
    const path = u.pathname.startsWith("/students")
      ? u.pathname
      : `/students${u.pathname === "/" ? "/dashboard" : u.pathname}`;
    return `${path}${u.search}${u.hash}`;
  } catch {
    return "/students/dashboard";
  }
}

export function StudentLoginClient({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const isSignup = mode === "signup";
  const nextRaw = params.get("next");
  const loginHref = nextRaw
    ? studentsUrl(`/login?next=${encodeURIComponent(nextRaw)}`)
    : studentsUrl("/login");

  useEffect(() => {
    if (readStudentSession()) {
      router.replace(resolveStudentNext(params.get("next")));
    }
  }, [params, router]);

  return (
    <div className={`auth-page auth-page--mocco${isSignup ? " auth-page--signup" : ""}`}>
      <header className="auth-header">
        <Link className="brand auth-brand" href={SITE.url} aria-label="Syncpedia website">
          <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={168} height={44} priority />
        </Link>
        <Link className="auth-close" href={SITE.url} aria-label="Close">
          ×
        </Link>
      </header>

      <main className="auth-shell auth-shell--roomy">
        <section className="auth-visual" aria-hidden="true">
          <div className="auth-photo auth-photo--clean">
            <Image
              src="/assets/auth-team-clean.jpg"
              alt=""
              width={654}
              height={737}
              priority
            />
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-form-wrap auth-form-wrap--roomy">
            <h1>{isSignup ? "Create account" : "Welcome Back"}</h1>
            <p className="auth-sub">
              {isSignup ? (
                <>
                  Already on Syncpedia?{" "}
                  <a href={loginHref}>
                    <strong>Log in</strong>
                  </a>
                </>
              ) : (
                <>
                  New to Syncpedia?{" "}
                  <a href={applyForJobUrl()}>
                    <strong>Apply for Job</strong>
                  </a>
                </>
              )}
            </p>

            <p className="auth-or">Or continue with</p>

            <div className="auth-social auth-social--google-only">
              <GoogleSignInButton
                configPath="/api/students/auth-config"
                authPath="/api/students/google"
                turnstileAction="student_google"
                buttonWidth={400}
                onSuccess={(data) => {
                  writeStudentSession({
                    name: String(data.name || String(data.email).split("@")[0]),
                    email: String(data.email),
                    phone: "",
                    token: String(data.token),
                    picture: String(data.picture || ""),
                    studentId: String(data.studentId || ""),
                    role: "student",
                    provider: "google",
                    createdAt: new Date().toISOString(),
                  });
                  router.replace(resolveStudentNext(params.get("next")));
                }}
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
