import Image from "next/image";
import Link from "next/link";
import { MAJOR_PROGRAMS } from "@/data/major-programs";

/** Home special-programs banner — Cyber Security & Ethical Hacking. */
export function MajorProgramsSection() {
  const program = MAJOR_PROGRAMS[0];
  if (!program) return null;

  const pageHref = `/courses/${program.slug}`;
  const foundation = program.curricula.find((c) => c.id === "foundation") || program.curricula[0];
  const fromPrice = foundation?.salePrice || program.salePrice;

  return (
    <section className="section major-program-section major-program-section--banner" id="major-programs">
      <div className="major-home-banner">
        <div className="major-home-banner-copy">
          <div className="detail-tags">
            <span className="detail-tag detail-tag-green">SPECIAL PROGRAMS</span>
            <span className="detail-tag detail-tag-blue">HYBRID</span>
            <span className="major-hurry-pill">{program.hurryLabel}</span>
          </div>
          <p className="script-label">
            <Image className="label-star-img" src="/assets/doodle-star.png" alt="" width={22} height={22} />
            Syncpedia special programs
          </p>
          <h2>Cyber Security &amp; Ethical Hacking</h2>
          <p>
            Think like an attacker. Defend like a pro. Two hybrid paths — Foundation Level
            Cybersecurity Program and CEHP — taught by {program.instructor.name}.
          </p>
          <div className="major-price-row" aria-label="From price">
            <span className="major-price-sale">from {fromPrice}</span>
            <span className="major-price-list">MRP from ₹49,999</span>
          </div>
          <p className="major-home-banner-mentor">
            Taught by <strong>{program.instructor.name}</strong> · {program.instructor.company}
          </p>
          <div className="major-home-banner-actions">
            <Link className="button button-orange" href={pageHref}>
              Enroll · from {fromPrice}
            </Link>
            <Link className="button button-dark" href={`${pageHref}#programs`}>
              Compare both programs
            </Link>
          </div>
        </div>

        <div className="major-home-banner-media">
          <div className="major-home-banner-frame">
            <Image
              src="/assets/major-program-cyber-ethical-art.png"
              alt="Cyber Security & Ethical Hacking — Syncpedia special programs"
              width={1024}
              height={1024}
              priority
            />
          </div>
        </div>
      </div>
    </section>
  );
}
