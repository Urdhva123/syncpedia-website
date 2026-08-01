import Image from "next/image";
import { applyForJobUrl } from "@/lib/site";

export function CommunityCta() {
  return (
    <section className="course-cta angled-yellow community-cta-pro" id="about-cta">
      <div className="cta-portrait reveal visible">
        <span className="cta-blob" aria-hidden="true" />
        <Image
          className="community-portrait"
          src="/assets/community-portrait-keer.png"
          alt="Syncpedia mentor inviting you to join"
          width={480}
          height={580}
          priority={false}
        />
        <div className="student-badge">
          <span className="student-badge-icon" aria-hidden="true">
            ▣
          </span>
          <span>
            <strong>10k+</strong>
            <small>Learners supported</small>
          </span>
        </div>
        <div className="star-badge" aria-label="5 star rating">
          <span>★★★★★</span>
        </div>
      </div>
      <div className="cta-copy reveal visible">
        <p className="script-label dark-script">Our community</p>
        <h2>
          Launch your next
          <br />
          chapter with us
        </h2>
        <p>
          You do not need a perfect plan or years of experience. Bring your curiosity and we will
          help you build momentum.
        </p>
        <p>Learn with skilled professionals and a supportive global community.</p>
        <a className="button button-dark" href={applyForJobUrl()}>
          Apply for Job
        </a>
      </div>
    </section>
  );
}
