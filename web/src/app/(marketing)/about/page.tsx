import Image from "next/image";
import { AboutJourney } from "@/components/about/AboutJourney";
import { AboutValues } from "@/components/about/AboutValues";
import { ScrollFillTitle } from "@/components/about/ScrollFillTitle";
import { CommunityCta } from "@/components/home/CommunityCta";
import { FinalCta } from "@/components/home/FinalCta";
import { HowItWorks } from "@/components/home/HowItWorks";
import { INDIAN_ORG_BRANDS } from "@/components/home/orgBrands";
import { StudentReels } from "@/components/home/StudentReels";
import { TeachersSection } from "@/components/home/TeachersSection";
import type { Metadata } from "next";

const HERO_WORDS = [
  "Empowering",
  "educators.",
  "inspiring",
  "Learners.",
  "Everywhere.",
  "Build,",
  "launch,",
  "and",
  "grow",
  "your",
  "online",
  "learning",
  "platform",
  "today,",
  "effortlessly.",
] as const;

export const metadata: Metadata = {
  title: "About Us",
  description:
    "About Syncpedia: empowering educators and learners worldwide. Our journey, values, mentors, and learner success stories.",
};

export default function AboutPage() {
  const loop = [...INDIAN_ORG_BRANDS, ...INDIAN_ORG_BRANDS];

  return (
    <main id="top" className="about-page">
      <section className="about-hero cream-section" id="about-hero">
        <div className="about-hero-stage">
          <div className="about-hero-person left reveal visible">
            <Image
              className="about-hero-photo"
              src="/assets/hero/about-person-green.png"
              alt="Syncpedia mentor pointing and teaching"
              width={360}
              height={480}
              priority
            />
            <Image
              className="about-hero-squiggle"
              src="/assets/doodle-squiggle.png"
              alt=""
              width={80}
              height={48}
            />
          </div>
          <div className="about-hero-copy">
            <p className="script-label">
              <Image className="label-star-img" src="/assets/doodle-star.png" alt="" width={22} height={22} />{" "}
              We&apos;ve just released a new feature
            </p>
            <ScrollFillTitle
              words={HERO_WORDS}
              aria-label="Empowering educators. Inspiring learners. Everywhere. Build, launch, and grow your online learning platform today, effortlessly."
            />
          </div>
          <div className="about-hero-person right reveal visible">
            <Image
              className="about-hero-photo"
              src="/assets/hero/about-person-blue.png"
              alt="Syncpedia educator with learner badge"
              width={360}
              height={480}
              priority
            />
            <Image
              className="about-hero-arrow"
              src="/assets/hero/doodle-arrow-dark.png"
              alt=""
              width={80}
              height={80}
            />
          </div>
        </div>
      </section>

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

      <section className="section about-intro" id="about">
        <div className="about-intro-copy reveal visible">
          <p className="script-label">About Us</p>
          <h2 className="about-intro-title">
            We help educators effortlessly create, launch, and grow online courses worldwide.
          </h2>
        </div>
        <div className="about-stats reveal visible">
          <article className="about-stat orange">
            <strong>36+</strong>
            <span>
              Career Courses
              <br />
              Available Today
            </span>
          </article>
          <article className="about-stat blue wide">
            <strong>10,000+</strong>
            <span>
              Learners Supported
              <br />
              Since Launch
            </span>
          </article>
          <article className="about-stat green">
            <strong>5+</strong>
            <span>
              Countries Reached
              <br />
              Across Our Community
            </span>
          </article>
        </div>
      </section>

      <CommunityCta />

      <AboutJourney />

      <AboutValues />

      <StudentReels />
      <HowItWorks />
      <TeachersSection />
      <FinalCta />
    </main>
  );
}
