import { applyForJobUrl } from "@/lib/site";

export function FinalCta() {
  return (
    <section className="final-cta section" id="cta">
      <p className="script-label">Get In Touch</p>
      <h2>
        Join 10,000+ motivated learners
        <br />
        building practical skills with Syncpedia.
      </h2>
      <p>
        Learn new skills, grow your knowledge, and achieve your goals effortlessly every single
        day, anywhere, anytime.
      </p>
      <a className="button button-orange" href={applyForJobUrl()}>
        <span className="button-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
            <path d="M3 9.5 12 5l9 4.5-9 4.5L3 9.5Z" fill="currentColor" />
            <path
              d="M6.5 12.2v4.1c0 .4.6 1.5 5.5 1.5s5.5-1.1 5.5-1.5v-4.1"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M20.2 10.4v5.2"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </span>
        Apply for Job
      </a>
    </section>
  );
}
