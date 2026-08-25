import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PartnerApplyForm } from "@/components/partner/PartnerApplyForm";

export const metadata: Metadata = {
  title: "Apply For Program | College Partnership | Syncpedia",
  description:
    "Faculty and college leaders: apply for Syncpedia’s AI Cybersecurity Research Partnership. Share your organization and professional details to schedule a campus program.",
};

export default function PartnerApplyPage() {
  return (
    <>
      <header className="p-nav">
        <div className="p-wrap p-nav-inner">
          <Link className="p-brand" href="/">
            <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={158} height={42} priority />
          </Link>
          <Link className="p-btn p-btn--outline p-btn--sm" href="/">
            Back to overview
          </Link>
        </div>
      </header>

      <main className="p-apply-page">
        <section className="p-apply-hero">
          <div className="p-wrap">
            <p className="p-kicker">College partnership application</p>
            <h1 className="p-h1">Apply For Program</h1>
            <p className="p-lead">
              For faculty, TPOs, principals, and college coordinators. Tell us about you and your
              organization. We&apos;ll follow up with the campus visit, scholarship rules, and
              training roadmap.
            </p>
          </div>
        </section>

        <section className="p-section">
          <div className="p-wrap p-apply-shell">
            <PartnerApplyForm />
          </div>
        </section>
      </main>
    </>
  );
}
