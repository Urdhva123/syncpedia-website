import { BuyCourseButton } from "@/components/checkout/BuyCourseButton";
import type { Course } from "@/data/courses";
import { hasCurriculumPdf } from "@/data/curricula";
import { getCurriculumModules } from "@/data/curriculum-outlines";
import { MentorFace } from "@/components/site/MentorFace";
import { studentsUrl } from "@/lib/site";
import { CurriculumSyllabus, ViewCurriculumHeroButton } from "./CurriculumSyllabus";
import { CourseCard } from "./CoursesCatalog";
import { DetailLeadCtas } from "./DetailLeadCtas";
import { CourseInterestForm } from "./CourseInterestForm";
import Image from "next/image";
import Link from "next/link";
import { CourseViewContent } from "./CourseViewContent";

export function CourseDetailView({
  course,
  related,
}: {
  course: Course;
  related: Course[];
}) {
  const enrolledShort = String(course.enrolled || "").replace(/\s*Students?/i, "").trim();
  const waText = encodeURIComponent(
    `Hi Syncpedia, I want to enroll in ${course.title}. Please guide me.`,
  );

  const audience = [
    { title: "Beginners", text: `Starting ${course.title} from scratch and want a clear path.` },
    { title: "Students & grads", text: "Building a portfolio and interview-ready skills." },
    {
      title: "Working pros",
      text: `Upskilling into ${course.field.toLowerCase()} roles with practical projects.`,
    },
  ];

  const includes = [
    { icon: "▣", label: "Level", value: course.level },
    { icon: "☰", label: "Hours", value: course.lectures },
    { icon: "◷", label: "Duration", value: course.duration },
    { icon: "☺", label: "Enrolled", value: course.enrolled },
    { icon: "✦", label: "Certificate", value: "Yes, on completion" },
    { icon: "◎", label: "Access", value: "Lifetime after enroll" },
  ];
  const pdfReady = hasCurriculumPdf(course.slug);
  const modules = getCurriculumModules(course.slug);
  const showMentor = Boolean(course.author && course.authorId);

  return (
    <>
      <CourseViewContent slug={course.slug} title={course.title} />
      <section className="detail-hero">
        <div className="detail-hero-inner">
          <div className="detail-hero-copy">
            <p className="breadcrumb">
              Home / <Link href="/courses">Courses</Link> / <span>{course.title}</span>
            </p>
            <div className="detail-tags">
              <span className="detail-tag detail-tag-green">{course.field}</span>
              <span className="detail-tag detail-tag-blue">{course.topic}</span>
            </div>
            <p className="script-label">
              <Image className="label-star-img" src="/assets/doodle-star.png" alt="" width={22} height={22} />
              Course details
            </p>
            <h1>{course.title}</h1>
            <p className="lead">{course.blurb}</p>
            <ul className="detail-meta-chips">
              <li>
                <strong>{course.level}</strong>
                <span>Level</span>
              </li>
              <li>
                <strong>{course.lectures}</strong>
                <span>Hours</span>
              </li>
              <li>
                <strong>{course.duration}</strong>
                <span>Duration</span>
              </li>
              <li>
                <strong>{enrolledShort}</strong>
                <span>Students</span>
              </li>
            </ul>
            <div className="detail-hero-actions">
              <a className="button button-orange" href="#enroll">
                Enroll Now
              </a>
              <ViewCurriculumHeroButton slug={course.slug} title={course.title} hasPdf={pdfReady} />
            </div>
            {showMentor ? (
              <p className="detail-instructor">
                <MentorFace mentorId={course.authorId} size={48} variant="soft" alt="" />
                <span>
                  Taught by <strong>{course.author}</strong> · {course.authorRole}
                </span>
              </p>
            ) : null}
          </div>
          <div className="detail-hero-media">
            <span className="detail-media-glow" />
            <span className="detail-media-blob detail-media-blob-a" />
            <span className="detail-media-blob detail-media-blob-b" />
            <Image
              className="detail-media-doodle detail-media-star"
              src="/assets/doodle-star.png"
              alt=""
              width={40}
              height={40}
            />
            <Image
              className="detail-media-doodle detail-media-squiggle"
              src="/assets/doodle-squiggle.png"
              alt=""
              width={60}
              height={40}
            />
            <div className="detail-media-frame">
              <Image src={course.photo} alt={course.title} width={420} height={320} priority />
            </div>
            <div className="detail-media-badge">
              <strong>Certificate</strong>
              <span>Included on completion</span>
            </div>
          </div>
        </div>
      </section>

      <section className="detail-trust" aria-label="Course highlights">
        <div className="detail-trust-inner">
          <article>
            <span className="detail-trust-icon">◎</span>
            <div>
              <strong>Project-based learning</strong>
              <p>Build real work you can show in interviews.</p>
            </div>
          </article>
          <article>
            <span className="detail-trust-icon">◷</span>
            <div>
              <strong>Lifetime access</strong>
              <p>Revisit lessons anytime after you enroll.</p>
            </div>
          </article>
          <article>
            <span className="detail-trust-icon">✦</span>
            <div>
              <strong>Mentor support</strong>
              <p>Learn with guidance from industry experts.</p>
            </div>
          </article>
          <article>
            <span className="detail-trust-icon">▣</span>
            <div>
              <strong>Career-ready skills</strong>
              <p>Practical modules aligned to real roles.</p>
            </div>
          </article>
        </div>
      </section>

      <section className="section detail-layout" id="enroll">
        <div className="detail-content">
          <article className="detail-block">
            <p className="detail-kicker">Overview</p>
            <h2>What this course covers</h2>
            <p className="detail-overview">{course.overview}</p>
            <div className="detail-highlight">
              <strong>Outcome</strong>
              <p>
                Finish with practical skills and a portfolio-ready project in {course.title} you can
                use for jobs, freelancing, or your next role.
              </p>
            </div>
          </article>

          <article className="detail-block" id="learn">
            <p className="detail-kicker">Skills</p>
            <h2>What you&apos;ll learn</h2>
            <ul className="learn-grid">
              {course.learn.map((l) => (
                <li key={l}>
                  <span aria-hidden="true">✓</span>
                  <p>{l}</p>
                </li>
              ))}
            </ul>
          </article>

          <article className="detail-block">
            <p className="detail-kicker">Audience</p>
            <h2>Who this course is for</h2>
            <div className="audience-grid">
              {audience.map((a) => (
                <div key={a.title} className="audience-card">
                  <strong>{a.title}</strong>
                  <p>{a.text}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="detail-block">
            <p className="detail-kicker">Before you start</p>
            <h2>Prerequisites</h2>
            <ul className="prereq-list">
              <li>Basic computer and internet skills</li>
              <li>Curiosity and consistency to practise weekly</li>
              <li>Open to learners of every background</li>
            </ul>
          </article>

          <CurriculumSyllabus
            slug={course.slug}
            title={course.title}
            modules={modules}
            hasPdf={pdfReady}
          />

          <article className="detail-block detail-outcome-block">
            <div className="detail-outcome-card">
              <p className="detail-kicker">After the course</p>
              <h2>You&apos;ll walk away ready</h2>
              <p className="detail-outcome">
                By completing this course, you will have the practical skills and a portfolio project
                in {course.title} to confidently move forward in your career.
              </p>
              <ul className="outcome-points">
                <li>Job-ready {course.field.toLowerCase()} fundamentals</li>
                <li>A completed capstone you can showcase</li>
                <li>Certificate of completion from Syncpedia</li>
              </ul>
            </div>
          </article>

          {showMentor ? (
            <article className="detail-block">
              <p className="detail-kicker">Faculty</p>
              <h2>Your course mentor</h2>
              <div className="mentor-row mentor-row-one">
                <figure className="mentor-card mentor-card-icon">
                  <MentorFace mentorId={course.authorId} size={96} variant="soft" alt="" />
                  <figcaption>
                    <strong>{course.author}</strong>
                    <span>{course.authorRole}</span>
                  </figcaption>
                </figure>
              </div>
            </article>
          ) : null}
        </div>

        <aside className="detail-sidebar">
          <div className="detail-card">
            <div className="detail-card-thumb">
              <Image src={course.photo} alt={course.title} width={320} height={200} />
            </div>
            <p className="detail-price-note">Full access · certificate included</p>
            <BuyCourseButton slug={course.slug} title={course.title} />
            <CourseInterestForm
              page={`/courses/${course.slug}`}
              courseSlug={course.slug}
              courseTitle={course.title}
              formPrefix="course-interest"
            />
            <a className="button button-dark detail-side-secondary" href={studentsUrl("/dashboard")}>
              Student dashboard
            </a>
            <DetailLeadCtas
              contactHref={`/contact?intent=student&course=${encodeURIComponent(course.slug)}&from=${encodeURIComponent(`/courses/${course.slug}`)}`}
              whatsappHref={`https://wa.me/919032452123?text=${waText}`}
              page={`/courses/${course.slug}`}
              course={course.slug}
              formPrefix="course-detail"
            />
            <h3>This course includes</h3>
            <ul className="meta-list">
              {includes.map((item) => (
                <li key={item.label}>
                  <span>{item.icon}</span>
                  <em>{item.label}</em>
                  <b>{item.value}</b>
                </li>
              ))}
            </ul>
            <div className="detail-guarantee">
              <strong>Learn with confidence</strong>
              <p>Expert mentors, structured modules, and lifetime access after enrollment.</p>
            </div>
          </div>
        </aside>
      </section>

      <section className="section related-courses">
        <div className="section-heading reveal visible">
          <p className="script-label">Courses</p>
          <h2>Explore more courses</h2>
          <p>Every lesson is hands-on, screen-shared, and built for real operators.</p>
        </div>
        <div className="courses-grid related-grid">
          {related.map((c) => (
            <CourseCard key={c.slug} course={c} />
          ))}
        </div>
      </section>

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
        <Link className="button button-orange" href="/courses">
          Start Learning Free
        </Link>
      </section>
    </>
  );
}
