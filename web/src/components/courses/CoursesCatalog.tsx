"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { listCatalogCourses, courseFields, type Course } from "@/data/courses";

function CourseCard({ course }: { course: Course }) {
  return (
    <article className={`course-card ${course.accent} reveal visible`} data-field={course.field}>
      <Link className="course-card-hit" href={`/courses/${course.slug}`} aria-label={course.title}>
        <div className="course-top">
          <span className="tag green">{course.field}</span>
          <span className="tag blue">{course.topic}</span>
        </div>
        <div className="course-visual">
          <Image src={course.photo} alt="" width={280} height={200} />
          <Image className="visual-sticker" src="/assets/doodle-star.png" alt="" width={28} height={28} />
        </div>
        <div className="course-body">
          {course.author ? <span className="author">By: {course.author}</span> : null}
          <h3>{course.title}</h3>
          <p>{course.blurb}</p>
          <span className="course-more">Learn More →</span>
        </div>
      </Link>
    </article>
  );
}

export function CoursesCatalog() {
  const fields = useMemo(() => ["All", ...courseFields()], []);
  const [field, setField] = useState("All");
  const catalog = useMemo(() => listCatalogCourses(), []);
  const visible = field === "All" ? catalog : catalog.filter((c) => c.field === field);

  return (
    <section className="section courses-catalog" id="catalog">
      <div className="section-heading centered reveal visible">
        <p className="script-label">Explore all courses</p>
        <h2>Pick a path and start learning today</h2>
        <p>Browse every Syncpedia course. Filter by field, then open any course for the full curriculum.</p>
      </div>
      <div className="course-filters" role="tablist" aria-label="Filter courses by field">
        {fields.map((f) => (
          <button
            key={f}
            type="button"
            className={`course-filter${field === f ? " is-active" : ""}`}
            data-field={f}
            onClick={() => setField(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="courses-grid">
        {visible.map((c) => (
          <CourseCard key={c.slug} course={c} />
        ))}
      </div>
    </section>
  );
}

export { CourseCard };
