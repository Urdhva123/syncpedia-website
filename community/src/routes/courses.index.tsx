import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Clock, MapPin, Briefcase, GraduationCap, ChevronRight, Layers } from "lucide-react";
import { PriceCoinBadges } from "@/components/price-coin-badges";
import { MobileShell, MobileHeader } from "@/components/mobile-shell";
import { SocialEmptyState, SocialPillTabs } from "@/components/social-ui";
import { CyberSyncCohortPanel } from "@/components/cybersync-cohort-panel";
import { listCourses, listInternshipPostings } from "@/lib/communities.functions";
import { pageHead } from "@/lib/seo";

type LearnTab = "certifications" | "cohorts" | "internship";

export const Route = createFileRoute("/courses/")({
  head: () =>
    pageHead({
      title: "Certifications & Jobs",
      description: "Community certifications and job openings on Syncpedia.",
      path: "/courses",
    }),
  validateSearch: (s: Record<string, unknown>) => ({
    tab:
      s.tab === "internship"
        ? ("internship" as const)
        : s.tab === "cohorts"
          ? ("cohorts" as const)
          : ("certifications" as const),
  }),
  component: LearnPage,
});

function LearnPage() {
  const { tab } = Route.useSearch();
  const navigate = useNavigate();
  const setTab = (t: LearnTab) => navigate({ to: "/courses", search: { tab: t }, replace: true });

  const listC = useServerFn(listCourses);
  const listI = useServerFn(listInternshipPostings);
  const coursesQ = useQuery({ queryKey: ["public", "courses"], queryFn: () => listC() });
  const internshipsQ = useQuery({
    queryKey: ["public", "internship-postings"],
    queryFn: () => listI(),
  });
  const courses = coursesQ.data ?? [];
  const internships = internshipsQ.data ?? [];

  return (
    <MobileShell>
      <MobileHeader
        title={
          tab === "certifications" ? "Certifications" : tab === "cohorts" ? "Cohorts" : "Jobs"
        }
        subtitle={
          tab === "certifications"
            ? "Industry programs inside your communities"
            : tab === "cohorts"
              ? "CyberSync register · exam · scholarships"
              : "Open roles from Syncpedia Admin Jobs"
        }
      />

      <div className="px-5 pt-4">
        <SocialPillTabs
          options={[
            {
              id: "certifications" as const,
              label: "Certifications",
              icon: <GraduationCap strokeWidth={1.75} className="h-[14px] w-[14px]" />,
            },
            {
              id: "cohorts" as const,
              label: "Cohorts",
              icon: <Layers strokeWidth={1.75} className="h-[14px] w-[14px]" />,
            },
            {
              id: "internship" as const,
              label: "Jobs",
              icon: <Briefcase strokeWidth={1.75} className="h-[14px] w-[14px]" />,
            },
          ]}
          value={tab}
          onChange={setTab}
          className="text-[11.5px]"
        />
      </div>

      {tab === "certifications" ? (
        <section className="mt-4 px-5 pb-6">
          {courses.length === 0 ? (
            <SocialEmptyState
              icon={<GraduationCap strokeWidth={1.75} className="h-6 w-6" />}
              title={coursesQ.isLoading ? "Loading…" : "No certifications yet"}
              body={
                coursesQ.isLoading
                  ? "Fetching programs for you."
                  : "Real programs will show up here once they’re published."
              }
            />
          ) : null}
          {courses.map((c) => (
            <Link
              key={c.id}
              to="/courses/$id"
              params={{ id: c.id }}
              className="mb-3 block w-full overflow-hidden rounded-[24px] border border-[rgba(70,90,140,0.14)] bg-[#fbfcfe] text-left shadow-[0_12px_32px_rgba(55,70,110,0.12)] active:scale-[0.99] transition-transform touch-manipulation"
            >
              {c.image_url ? (
                <img
                  src={c.image_url}
                  alt=""
                  className="h-36 w-full object-cover bg-surface"
                  draggable={false}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <div className="flex h-36 items-center justify-center bg-gradient-to-br from-[#eef2ff] via-[#fce7f3] to-[#eef5ff] text-primary">
                  <GraduationCap strokeWidth={1.5} className="h-12 w-12 opacity-90" />
                </div>
              )}
              <div className="p-4">
                <div className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  Certification · c/{c.community_slug}
                </div>
                <h3 className="mt-1.5 text-[17px] font-semibold tracking-tight text-foreground">
                  {c.title}
                </h3>
                <p className="mt-0.5 text-[12px] text-orange">
                  {c.subtitle || "Professional Certification"}
                </p>
                {c.description ? (
                  <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-muted">
                    {c.description}
                  </p>
                ) : null}
                <div className="mt-3 flex items-center justify-between">
                  <PriceCoinBadges kind="course" amount={c.price} coins={c.coins} />
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-orange">
                    Open course
                    <ChevronRight strokeWidth={2} className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      ) : tab === "cohorts" ? (
        <div className="mt-2">
          <CyberSyncCohortPanel />
        </div>
      ) : (
        <section className="mt-4 px-5 pb-6">
          {internships.length === 0 ? (
            <SocialEmptyState
              icon={<Briefcase strokeWidth={1.75} className="h-6 w-6" />}
              title={internshipsQ.isLoading ? "Loading…" : "No jobs yet"}
              body={
                internshipsQ.isLoading
                  ? "Fetching open roles."
                  : "When Admin publishes jobs, they will show here with covers."
              }
            />
          ) : null}
          {internships.map((i) => (
            <Link
              key={i.id}
              to="/internships/$id"
              params={{ id: i.id }}
              className="mb-3 block w-full overflow-hidden rounded-[24px] border border-[rgba(70,90,140,0.14)] bg-[#fbfcfe] text-left shadow-[0_12px_32px_rgba(55,70,110,0.12)] active:scale-[0.99] transition-transform touch-manipulation"
            >
              {i.image_url ? (
                <img src={i.image_url} alt="" className="h-32 w-full object-cover" draggable={false} />
              ) : (
                <div className="flex h-28 items-center justify-center bg-muted text-orange">
                  <Briefcase strokeWidth={1.5} className="h-10 w-10 opacity-90" />
                </div>
              )}
              <div className="p-4">
                <div className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  {i.community_slug ? `c/${i.community_slug} · ` : ""}
                  {i.mode}
                </div>
                <h3 className="mt-1.5 text-[17px] font-semibold tracking-tight text-foreground">
                  {i.role}
                </h3>
                <p className="text-[13px] text-ink-muted">{i.company}</p>

                <div className="mt-3">
                  <PriceCoinBadges kind="internship" amount={i.stipend} coins={i.coins} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-ink-muted">
                  {i.location ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin strokeWidth={1.75} className="h-[14px] w-[14px]" />
                      {i.location}
                    </span>
                  ) : null}
                  {i.duration ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock strokeWidth={1.75} className="h-[14px] w-[14px]" />
                      {i.duration}
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 flex justify-end">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-orange px-4 py-2 text-[12px] font-semibold text-white">
                    View role
                    <ArrowUpRight strokeWidth={2} className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}
    </MobileShell>
  );
}
