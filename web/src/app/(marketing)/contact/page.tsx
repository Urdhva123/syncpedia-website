import Image from "next/image";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactLeadForm } from "@/components/contact/ContactLeadForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Syncpedia: questions, support, and live chat.",
};

export default function ContactPage() {
  return (
    <main id="top" className="contact-page">
      <section className="contact-hero cream-section">
        <div className="contact-hero-inner reveal visible">
          <p className="script-label">
            <Image className="label-star-img" src="/assets/doodle-star.png" alt="" width={22} height={22} />
            Connect With Us
          </p>
          <h1>
            <Image className="hero-spark" src="/assets/doodle-squiggle.png" alt="" width={48} height={32} />
            Have questions? Reach out today now
            <Image className="hero-arrow" src="/assets/doodle-arrow-curve.png" alt="" width={48} height={32} />
          </h1>
          <p className="lead">
            Call, email, or WhatsApp the Syncpedia team. We are here to help with admissions,
            careers, and partnerships.
          </p>
        </div>
        <div className="contact-hero-edge" aria-hidden="true" />
      </section>

      <section className="section contact-form-section">
        <Suspense fallback={<div className="contact-form reveal visible">Loading form…</div>}>
          <ContactLeadForm />
        </Suspense>
        <div className="contact-photo reveal visible">
          <div className="contact-photo-shape">
            <Image
              src="/assets/contact-person.png"
              alt="Syncpedia team member ready to help"
              width={480}
              height={560}
            />
          </div>
        </div>
      </section>

      <section className="section contact-channels">
        <div className="channel-grid">
          <a className="channel-card orange-channel reveal visible" href="tel:9032452123">
            <span className="channel-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6.5 3.8h2.6l1.3 3.4-1.6 1.1a11.5 11.5 0 0 0 5.9 5.9l1.1-1.6 3.4 1.3v2.6c0 .8-.7 1.5-1.5 1.5A14.2 14.2 0 0 1 3.5 5.3c0-.8.7-1.5 1.5-1.5Z" />
              </svg>
            </span>
            <p>Phone Number</p>
            <strong>9032452123</strong>
          </a>
          <a className="channel-card blue-channel reveal visible" href="mailto:hr@syncpedia.in">
            <span className="channel-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </span>
            <p>Email Address</p>
            <strong>hr@syncpedia.in</strong>
          </a>
          <a
            className="channel-card green-channel reveal visible"
            href="https://wa.me/919032452123"
            target="_blank"
            rel="noopener"
          >
            <span className="channel-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a10 10 0 0 0-8.7 14.9L2 22l5.3-1.4A10 10 0 1 0 12 2Zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3A8 8 0 1 1 12 20Z" />
              </svg>
            </span>
            <p>WhatsApp</p>
            <strong>Chat with admissions</strong>
          </a>
        </div>
      </section>
    </main>
  );
}
