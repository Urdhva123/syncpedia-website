"use client";

import Link from "next/link";
import { trackLeadClick } from "@/lib/lead-attribution";

/** Admissions CTAs that record which page the lead started from. */
export function DetailLeadCtas({
  contactHref,
  whatsappHref,
  page,
  course,
  formPrefix,
}: {
  contactHref: string;
  whatsappHref: string;
  page: string;
  course: string;
  formPrefix: string;
}) {
  return (
    <>
      <Link className="button button-dark detail-side-secondary" href={contactHref}>
        Talk to admissions
      </Link>
      <a
        className="button button-dark detail-side-secondary"
        href={whatsappHref}
        target="_blank"
        rel="noopener"
        onClick={() =>
          void trackLeadClick("whatsapp", `${formPrefix}-whatsapp`, {
            page,
            fromPage: page,
            course,
          })
        }
      >
        WhatsApp Admissions
      </a>
    </>
  );
}
