import Image from "next/image";
import { INDIAN_ORG_BRANDS } from "./orgBrands";

const MAJOR_ORGS = INDIAN_ORG_BRANDS.filter((b) =>
  ["TCS", "Wipro", "HCLTech", "Tech Mahindra"].includes(b.name),
);

/** Org strip shown under the Cybersecurity major program banner. */
export function MajorProgramOrgs() {
  return (
    <section className="major-orgs" aria-label="Leading organizations">
      <div className="major-orgs-inner">
        <p className="major-orgs-label">Learning alongside teams at leading organizations</p>
        <ul className="major-orgs-list">
          {MAJOR_ORGS.map((org) => (
            <li key={org.name}>
              <Image
                src={org.logo}
                alt={org.name}
                width={120}
                height={40}
                className="major-orgs-logo"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
