import {
  Award,
  BookOpen,
  Briefcase,
  Clock,
  Globe,
  GraduationCap,
  Layers,
} from "lucide-react";
import { useState } from "react";
import type { DbCourse, CourseEnrollment } from "@/lib/communities.functions";
import { certificationMeta } from "@/lib/certification-meta";

type Props = {
  course: DbCourse;
  enrollment?: CourseEnrollment | null;
  isFree: boolean;
  isConfirmed: boolean;
  isPending: boolean;
  onPreviewPlay?: () => void;
};

export function CertificationDetailView({
  course,
  enrollment,
  isFree,
  isConfirmed,
  isPending,
  onPreviewPlay,
}: Props) {
  const meta = certificationMeta(course);
  const hasStats =
    meta.lectures != null ||
    !!meta.hours ||
    !!meta.language ||
    !!meta.level ||
    !!meta.projects;

  return (
    <div className="pb-36">
      <section className="relative overflow-hidden bg-background px-5 pb-8 pt-2 text-foreground">
        <div
          className="pointer-events-none absolute inset-0 opacity-80"
          aria-hidden
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 30%, rgba(255,102,42,0.12) 0%, transparent 45%), radial-gradient(circle at 80% 70%, rgba(226,240,184,0.45) 0%, transparent 40%)",
          }}
        />

        <p className="relative mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-orange">
          Certification · {meta.category}
        </p>

        {meta.programDuration ? (
          <span className="relative mt-4 inline-block rounded-lg border border-orange/35 bg-orange/5 px-3 py-1.5 text-[11px] font-medium text-orange">
            {meta.programDuration}
          </span>
        ) : null}

        <h1 className="relative mt-5 font-serif text-[32px] leading-[1.08] tracking-tight text-foreground">{course.title}</h1>
        <p className="relative mt-2 font-serif text-[22px] italic leading-tight text-orange">{meta.subtitle}</p>

        <p className="relative mt-4 text-[14px] leading-relaxed text-ink-muted">
          {course.description || "Complete this certification program and unlock all class videos."}
        </p>

        <div className="relative mt-6 grid grid-cols-2 gap-3">
          {meta.projects ? (
            <FeaturePill icon={Briefcase} title={meta.projects} sub="Hands-on work" />
          ) : null}
          <FeaturePill icon={Award} title="Certificate" sub="On completion" />
        </div>

        <p className="relative mt-5 text-[13px] font-medium text-ink-muted">
          {isConfirmed
            ? "You're enrolled — open the course to start learning"
            : isFree
              ? `Free program — enroll to access all classes · +${course.coins} coins`
              : `₹${course.price.toLocaleString("en-IN")} — pay to unlock all classes · +${course.coins} coins`}
        </p>
      </section>

      <section className="relative z-10 -mt-5 px-5">
        <div className="overflow-hidden rounded-[20px] border border-hairline bg-surface shadow-[0_20px_50px_-20px_rgba(30,30,30,0.14)]">
          {meta.previewUrl || isConfirmed ? (
            isConfirmed ? (
              <button
                type="button"
                onClick={onPreviewPlay}
                className="relative block w-full overflow-hidden"
                aria-label="Course preview"
              >
                <CoursePoster src={meta.previewUrl} />
                <span className="absolute inset-0 grid place-items-center bg-black/25">
                  <span className="rounded-full bg-surface/95 px-4 py-2 text-[13px] font-semibold text-foreground">
                    Enrolled · tap Open course below
                  </span>
                </span>
              </button>
            ) : meta.previewUrl ? (
              <div className="relative block w-full overflow-hidden">
                <CoursePoster src={meta.previewUrl} />
                <span className="absolute inset-0 grid place-items-center bg-black/50 px-6 text-center">
                  <span className="rounded-full bg-surface/95 px-4 py-2 text-[13px] font-semibold text-foreground">
                    Enroll to unlock classes
                  </span>
                </span>
              </div>
            ) : null
          ) : null}

          {hasStats ? (
            <ul className="divide-y divide-hairline px-4 py-1">
              {meta.lectures != null ? (
                <StatRow icon={BookOpen} label="Total lectures" value={String(meta.lectures)} />
              ) : null}
              {meta.hours ? <StatRow icon={Clock} label="Program length" value={meta.hours} /> : null}
              {meta.language ? <StatRow icon={Globe} label="Language" value={meta.language} /> : null}
              <StatRow icon={Award} label="Certificate" value="Included" highlight="green" />
              {meta.level ? <StatRow icon={Layers} label="Level" value={meta.level} /> : null}
              {meta.projects ? (
                <StatRow icon={Briefcase} label="Projects" value={meta.projects} highlight="orange" />
              ) : null}
            </ul>
          ) : null}
        </div>
      </section>

      {isPending && enrollment ? (
        <section className="mx-5 mt-6 rounded-[20px] border border-orange/30 bg-orange/5 p-4">
          <p className="text-[14px] font-semibold">Payment pending</p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Pay ₹{enrollment.price_snapshot.toLocaleString("en-IN")} with Razorpay to unlock all class links.
          </p>
        </section>
      ) : null}
    </div>
  );
}

function CoursePoster({ src }: { src: string }) {
  const [broken, setBroken] = useState(!src);
  if (broken) {
    return (
      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-[#eef2ff] via-[#fce7f3] to-[#eef5ff] text-primary">
        <GraduationCap strokeWidth={1.5} className="h-12 w-12 opacity-90" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt=""
      className="h-44 w-full bg-surface object-cover"
      onError={() => setBroken(true)}
    />
  );
}

function FeaturePill({
  icon: Icon,
  title,
  sub,
}: {
  icon: typeof Briefcase;
  title: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl border border-hairline bg-surface p-3 text-center shadow-[0_8px_20px_rgba(30,30,30,0.04)]">
      <Icon className="mx-auto h-5 w-5 text-orange" strokeWidth={1.5} />
      <p className="mt-2 text-[11px] font-semibold leading-tight text-foreground">{title}</p>
      <p className="mt-0.5 text-[10px] text-ink-muted">{sub}</p>
    </div>
  );
}

function StatRow({
  icon: Icon,
  label,
  value,
  highlight,
}: {
  icon: typeof BookOpen;
  label: string;
  value: string;
  highlight?: "green" | "orange";
}) {
  const valueCls =
    highlight === "green"
      ? "text-forest font-semibold"
      : highlight === "orange"
        ? "text-orange font-semibold"
        : "text-foreground font-medium";
  return (
    <li className="flex items-center gap-3 py-3">
      <Icon className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
      <span className="flex-1 text-[13px] text-ink-muted">{label}</span>
      <span className={`text-[13px] ${valueCls}`}>{value}</span>
    </li>
  );
}
