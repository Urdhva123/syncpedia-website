"use client";

import Image from "next/image";
import { useId, useMemo, useState } from "react";
import { FAKE_REVIEWS } from "@/data/fakeReviews";

/** Real Syncpedia learner photos + names from site assets. */
const PHOTO_REVIEWS = [
  {
    name: "B. Karthikeya",
    role: "Full Stack Developer",
    src: "/assets/students/01-b-karthikeya-student.png",
    text: "Syncpedia transformed my learning journey. The courses are clear, interactive, and easy to follow. Projects felt like real work, not just theory.",
  },
  {
    name: "Bhanu",
    role: "QA Engineer",
    src: "/assets/students/02-bhanu-student.png",
    text: "The certificate helped me land a better role and advance my professional career. Mentors actually care and reply when you get stuck.",
  },
  {
    name: "C. Akash",
    role: "Data Analyst",
    src: "/assets/students/03-c-akash-student1.png",
    text: "Engaging lessons and real-world examples kept me motivated from the very first module. Labs made concepts stick.",
  },
  {
    name: "D. Avinash",
    role: "UI/UX Designer",
    src: "/assets/students/04-d-avinash-student1.png",
    text: "The quality and simplicity stand out most. It feels designed with learners in mind, not just packed with random videos.",
  },
  {
    name: "Deva Raju",
    role: "Cloud Engineer",
    src: "/assets/students/05-deva-raju-student.png",
    text: "I use what I learn here at work every week. That practical focus makes the difference compared to other platforms.",
  },
  {
    name: "Dileep",
    role: "Digital Marketer",
    src: "/assets/students/06-dileep-student.png",
    text: "The mentors reply fast and actually care. My testing and campaign skills improved a lot within two months.",
  },
  {
    name: "Narendra",
    role: "Syncpedia learner",
    src: "/assets/students/07-gangavarapu-narendra-student.png",
    text: "Clear structure, helpful mentors, and enough practice to feel ready for interviews. Glad I joined Syncpedia.",
  },
  {
    name: "Gopi",
    role: "Syncpedia learner",
    src: "/assets/students/08-gopi-student.png",
    text: "Hands-on sessions helped me understand concepts faster. Support from the team kept me consistent.",
  },
  {
    name: "Gowtham",
    role: "Syncpedia learner",
    src: "/assets/students/09-gowtham-student.png",
    text: "Great learning environment. The courses are practical and the mentors explain things patiently.",
  },
  {
    name: "Jeevan Siva Kumar",
    role: "Syncpedia learner",
    src: "/assets/students/10-jeevan-siva-kumar-student.png",
    text: "I liked the project-first approach. It pushed me to build, not just watch. Highly recommend Syncpedia.",
  },
  {
    name: "Kethan Reddy",
    role: "Syncpedia learner",
    src: "/assets/students/11-kethan-reddy-student.png",
    text: "Solid content and a supportive community. I felt guided from basics to applying skills on real tasks.",
  },
  {
    name: "Druthi",
    role: "Syncpedia learner",
    src: "/assets/students/12-kunnuru-druthi-lady-student.png",
    text: "Classes are engaging and mentors are approachable. I gained confidence to take the next step in my career.",
  },
  {
    name: "Lokesh",
    role: "Syncpedia learner",
    src: "/assets/students/13-lokesh-student.png",
    text: "Well-paced training with useful assignments. Syncpedia made complex topics easier to grasp.",
  },
  {
    name: "M. Akash",
    role: "Syncpedia learner",
    src: "/assets/students/14-m-akash-student.png",
    text: "Practical labs and clear explanations. I appreciated how mentors connect lessons to real job work.",
  },
  {
    name: "M. Akshay",
    role: "Syncpedia learner",
    src: "/assets/students/15-m-akshay-student.png",
    text: "Good training covering fundamentals to advanced topics. The team stayed available whenever I needed help.",
  },
  {
    name: "Shivani",
    role: "Syncpedia learner",
    src: "/assets/students/16-m-shivani-lady-student.png",
    text: "Friendly mentors and structured learning. I enjoyed every module and could see my progress week by week.",
  },
  {
    name: "Mallika",
    role: "Syncpedia learner",
    src: "/assets/students/17-mallika-lady-student1.png",
    text: "Syncpedia helped me build skills with clarity. The projects and feedback loop made learning feel real.",
  },
  {
    name: "Rohith Sai",
    role: "Syncpedia learner",
    src: "/assets/students/18-mannepalli-rohith-sai-students.png",
    text: "Very great experience. Training was well phased and mentors made sure I never felt stuck alone.",
  },
  {
    name: "Pavan Kumar",
    role: "Syncpedia learner",
    src: "/assets/students/20-pavan-kumar-students.png",
    text: "Clear plans, no fluff. I improved faster because practice and mentor support came together.",
  },
  {
    name: "Sai Kiran",
    role: "Syncpedia learner",
    src: "/assets/students/24-sai-kiran-student.png",
    text: "Excellent learning path. Concepts are explained simply and reinforced with useful assignments.",
  },
  {
    name: "Sk. Irfan",
    role: "Syncpedia learner",
    src: "/assets/students/27-sk-irfan-student.png",
    text: "Supportive mentors and practical sessions. Syncpedia gave me the confidence to apply for better roles.",
  },
  {
    name: "Viritha",
    role: "Syncpedia learner",
    src: "/assets/students/29-viritha-lady-student.png",
    text: "I loved the interactive style. Mentors care about progress and the community keeps you motivated.",
  },
  {
    name: "Viswesh",
    role: "Syncpedia learner",
    src: "/assets/students/30-viswesh-student.png",
    text: "Strong practical focus. What I learned here is something I can use at work and in interviews.",
  },
  {
    name: "Vinutha",
    role: "Syncpedia learner",
    src: "/assets/students/31-y-vinutha-lady-student1.png",
    text: "Smooth learning experience from day one. Courses are organized and mentors explain patiently.",
  },
] as const;

const PREVIEW_LEN = 90;
const FAKE_PAGE = 40;
const PHOTO_RATINGS = [5, 4.5, 4, 5, 4.5, 4, 3.5, 5, 4.5, 4, 5, 4.5, 4, 3.5, 5, 4.5, 4, 5, 4.5, 4, 3.5, 5, 4.5, 4] as const;

function Stars({ rating }: { rating: number }) {
  const uid = useId().replace(/:/g, "");
  return (
    <div className="review-stars" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.min(1, Math.max(0, rating - i));
        if (fill >= 1) {
          return (
            <svg key={i} className="review-star is-full" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 1.8l2.4 4.9 5.4.8-3.9 3.8.9 5.4L10 14.2l-4.8 2.5.9-5.4L2.2 7.5l5.4-.8L10 1.8z" />
            </svg>
          );
        }
        if (fill >= 0.5) {
          const gid = `rh-${uid}-${i}`;
          return (
            <svg key={i} className="review-star is-half" viewBox="0 0 20 20" aria-hidden="true">
              <defs>
                <linearGradient id={gid}>
                  <stop offset="50%" stopColor="currentColor" />
                  <stop offset="50%" stopColor="transparent" />
                </linearGradient>
              </defs>
              <path
                className="review-star-empty"
                d="M10 1.8l2.4 4.9 5.4.8-3.9 3.8.9 5.4L10 14.2l-4.8 2.5.9-5.4L2.2 7.5l5.4-.8L10 1.8z"
              />
              <path
                fill={`url(#${gid})`}
                d="M10 1.8l2.4 4.9 5.4.8-3.9 3.8.9 5.4L10 14.2l-4.8 2.5.9-5.4L2.2 7.5l5.4-.8L10 1.8z"
              />
            </svg>
          );
        }
        return (
          <svg key={i} className="review-star is-empty" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 1.8l2.4 4.9 5.4.8-3.9 3.8.9 5.4L10 14.2l-4.8 2.5.9-5.4L2.2 7.5l5.4-.8L10 1.8z" />
          </svg>
        );
      })}
    </div>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function ReviewCard({
  name,
  role,
  src,
  text,
  rating,
}: {
  name: string;
  role: string;
  src?: string;
  text: string;
  rating: number;
}) {
  const [open, setOpen] = useState(false);
  const needsMore = text.length > PREVIEW_LEN;
  const shown = open || !needsMore ? text : `${text.slice(0, PREVIEW_LEN).trimEnd()}…`;

  return (
    <article className="review-card">
      <header className="review-card-head">
        {src ? (
          <span className="review-card-avatar">
            <Image
              src={src}
              alt={name}
              width={36}
              height={36}
              unoptimized
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/assets/syncpedia-logo.png";
              }}
            />
          </span>
        ) : (
          <span className="review-card-avatar review-card-avatar--initials" aria-hidden="true">
            {initials(name)}
          </span>
        )}
        <div>
          <h3>{name}</h3>
          <p>{role}</p>
        </div>
      </header>
      <Stars rating={rating} />
      <p className="review-card-text">
        {shown}
        {needsMore ? (
          <>
            {" "}
            <button type="button" className="review-show-more" onClick={() => setOpen((v) => !v)}>
              {open ? "Show less" : "Show more"}
            </button>
          </>
        ) : null}
      </p>
    </article>
  );
}

export function ReviewCardsSection() {
  const [visibleFake, setVisibleFake] = useState(FAKE_PAGE);
  const fakeSlice = useMemo(() => FAKE_REVIEWS.slice(0, visibleFake), [visibleFake]);
  const hasMore = visibleFake < FAKE_REVIEWS.length;

  return (
    <section className="review-cards-section" aria-label="Written learner reviews">
      <div className="section-heading centered">
        <p className="script-label">Learner reviews</p>
        <h2>What our learners say</h2>
        <p>Real Syncpedia students sharing how courses, mentors, and projects helped them grow.</p>
      </div>

      <div className="review-cards-grid">
        {PHOTO_REVIEWS.map((r, i) => (
          <ReviewCard key={r.src} {...r} rating={PHOTO_RATINGS[i % PHOTO_RATINGS.length]!} />
        ))}
        {fakeSlice.map((r) => (
          <ReviewCard key={r.id} name={r.name} role={r.role} text={r.text} rating={r.rating} />
        ))}
      </div>

      {hasMore ? (
        <div className="review-cards-load">
          <button
            type="button"
            className="button button-dark"
            onClick={() => setVisibleFake((n) => Math.min(n + FAKE_PAGE, FAKE_REVIEWS.length))}
          >
            Load more reviews ({Math.min(visibleFake, FAKE_REVIEWS.length)} / {FAKE_REVIEWS.length})
          </button>
        </div>
      ) : null}
    </section>
  );
}
