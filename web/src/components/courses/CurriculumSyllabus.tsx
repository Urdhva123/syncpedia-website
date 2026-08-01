"use client";

import { OpenCurriculumButton } from "./CurriculumPdfViewer";
import type { CurriculumModule } from "@/data/curriculum-outlines";

export function CurriculumSyllabus({
  slug,
  title,
  modules,
  hasPdf,
}: {
  slug: string;
  title: string;
  modules: CurriculumModule[];
  hasPdf: boolean;
}) {
  const count = modules.length;

  return (
    <article className="detail-block" id="curriculum">
      <p className="detail-kicker">Syllabus</p>
      <h2>Curriculum overview</h2>
      <p className="detail-section-lead">
        {count} modules · week-by-week topics · labs · certificate on completion
      </p>

      <div className="curriculum">
        {modules.map((m, i) => {
          const index = m.week || String(i + 1).padStart(2, "0");
          return (
            <details key={`${m.title}-${i}`} open={i === 0}>
              <summary>
                <span className="curriculum-index">{index}</span>
                <span className="curriculum-title">
                  Week {Number(index)}: {m.title}
                </span>
              </summary>
              <div className="curriculum-body">
                <p>{m.body}</p>
                {m.topics?.length ? (
                  <div className="curriculum-topics">
                    <p className="curriculum-topics-label">Topics covered</p>
                    <ul>
                      {m.topics.map((topic) => (
                        <li key={topic}>{topic}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {m.lab ? (
                  <p className="curriculum-lab">
                    <strong>Lab:</strong> {m.lab}
                  </p>
                ) : null}
              </div>
            </details>
          );
        })}
      </div>

      {hasPdf ? (
        <div className="curriculum-pdf-actions">
          <p className="curriculum-pdf-cta">
            Open the full Syncpedia curriculum booklet in a popup — view only, no download.
          </p>
          <OpenCurriculumButton
            slug={slug}
            title={title}
            className="button button-dark"
            label="View full curriculum PDF"
          />
        </div>
      ) : null}
    </article>
  );
}

export function ViewCurriculumHeroButton({
  slug,
  title,
  hasPdf,
}: {
  slug: string;
  title: string;
  hasPdf: boolean;
}) {
  if (hasPdf) {
    return (
      <OpenCurriculumButton
        slug={slug}
        title={title}
        className="button button-dark"
        label="View Curriculum"
      />
    );
  }
  return (
    <a className="button button-dark" href="#curriculum">
      View Curriculum
    </a>
  );
}
