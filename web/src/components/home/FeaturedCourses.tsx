import Image from "next/image";
import Link from "next/link";
import { listCatalogCourses } from "@/data/courses";

const FEATURED = (() => {
  const catalog = listCatalogCourses();
  const major = catalog.find((c) => c.isMajor);
  const rest = catalog.filter((c) => !c.isMajor);
  return (major ? [major, ...rest] : rest).slice(0, 4);
})();

export function FeaturedCourses() {
  return (
    <section className="section courses-section angled cream-section" id="courses">
      <div className="section-heading wide reveal visible">
        <div>
          <p className="script-label">Best courses</p>
          <h2>Featured courses</h2>
          <p>Hands-on learning built for ambitious, real-world people.</p>
        </div>
      </div>
      <div className="card-slider" id="courses-track">
        {FEATURED.map((c) => (
          <article key={c.slug} className={`course-card ${c.accent}`}>
            <Link className="course-card-hit" href={`/courses/${c.slug}`} aria-label={c.title}>
              <div className="course-top">
                <span className="tag green">{c.field}</span>
                <span className="tag blue">{c.topic}</span>
              </div>
              <div className="course-visual">
                <Image src={c.photo} alt="" width={220} height={160} />
              </div>
              <div className="course-body">
                {c.author ? <span className="author">By: {c.author}</span> : null}
                <h3>{c.title}</h3>
                <p>{c.blurb}</p>
                <span className="course-more">Learn More →</span>
              </div>
            </Link>
          </article>
        ))}
      </div>
      <div className="courses-view-all reveal visible">
        <Link className="button button-dark" href="/courses">
          View All Courses →
        </Link>
      </div>
    </section>
  );
}
