import Image from "next/image";
import { INDIAN_ORG_BRANDS } from "./orgBrands";

export function PartnersMarquee() {
  const loop = [...INDIAN_ORG_BRANDS, ...INDIAN_ORG_BRANDS];
  return (
    <section className="partner-wrap cream-section" aria-label="Leading organizations">
      <div className="partner-card reveal visible">
        <p>Learning alongside teams at leading organizations</p>
        <div className="marquee">
          <div className="marquee-track partner-track">
            {loop.map((b, i) => (
              <span key={`${b.name}-${i}`} className="partner-logo" title={b.name}>
                <Image
                  src={b.logo}
                  alt={b.name}
                  width={152}
                  height={68}
                  className="partner-logo-img"
                />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
