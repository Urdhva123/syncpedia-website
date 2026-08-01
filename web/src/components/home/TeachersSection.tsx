import Image from "next/image";
import { FEATURED_MENTOR_IDS, MENTORS_BY_ID } from "@/data/mentors";

export function TeachersSection() {
  const teachers = FEATURED_MENTOR_IDS.map((id) => MENTORS_BY_ID[id]).filter(Boolean);

  return (
    <section className="section teachers-section" id="teachers">
      <div className="section-heading centered reveal visible">
        <p className="script-label">Some of our best teachers</p>
        <h2>Most Popular Teachers</h2>
        <p>Learn with practitioners who care about your progress.</p>
      </div>
      <div className="teacher-grid">
        {teachers.map((t) => (
          <article key={t!.id} className="teacher reveal visible">
            <div className="teacher-image">
              <Image
                src={t!.photo}
                alt={t!.name}
                width={360}
                height={460}
                sizes="(max-width: 760px) 280px, 320px"
                priority={false}
              />
            </div>
            <h3>{t!.name}</h3>
            <p>{t!.role}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
