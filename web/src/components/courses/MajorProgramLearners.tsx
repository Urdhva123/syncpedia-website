"use client";

import Image from "next/image";

const LEARNERS = [
  { name: "B. Karthikeya", role: "Syncpedia learner", src: "/assets/students/01-b-karthikeya-student.png" },
  { name: "Bhanu", role: "Syncpedia learner", src: "/assets/students/02-bhanu-student.png" },
  { name: "C. Akash", role: "Syncpedia learner", src: "/assets/students/03-c-akash-student1.png" },
  { name: "D. Avinash", role: "Syncpedia learner", src: "/assets/students/04-d-avinash-student1.png" },
  { name: "Deva Raju", role: "Syncpedia learner", src: "/assets/students/05-deva-raju-student.png" },
  { name: "Dileep", role: "Syncpedia learner", src: "/assets/students/06-dileep-student.png" },
  { name: "Narendra", role: "Syncpedia learner", src: "/assets/students/07-gangavarapu-narendra-student.png" },
  { name: "Gopi", role: "Syncpedia learner", src: "/assets/students/08-gopi-student.png" },
  { name: "Gowtham", role: "Syncpedia learner", src: "/assets/students/09-gowtham-student.png" },
  { name: "Druthi", role: "Syncpedia learner", src: "/assets/students/12-kunnuru-druthi-lady-student.png" },
  { name: "Shivani", role: "Syncpedia learner", src: "/assets/students/16-m-shivani-lady-student.png" },
  { name: "Mallika", role: "Syncpedia learner", src: "/assets/students/17-mallika-lady-student1.png" },
  { name: "Viritha", role: "Syncpedia learner", src: "/assets/students/29-viritha-lady-student.png" },
  { name: "Vinutha", role: "Syncpedia learner", src: "/assets/students/31-y-vinutha-lady-student1.png" },
  { name: "Suhitha", role: "Syncpedia learner", src: "/assets/students/38-suhitha-lady-student.png" },
  { name: "Viswesh", role: "Syncpedia learner", src: "/assets/students/30-viswesh-student.png" },
] as const;

const QUOTES = [
  {
    name: "Bhanu",
    text: "The certificate helped me land a better role. Mentors actually care.",
    src: "/assets/students/02-bhanu-student.png",
  },
  {
    name: "C. Akash",
    text: "Real labs and clear teaching — I stayed motivated from week one.",
    src: "/assets/students/03-c-akash-student1.png",
  },
  {
    name: "Deva Raju",
    text: "I use what I learn at work every week. That practical focus is why I trust Syncpedia.",
    src: "/assets/students/05-deva-raju-student.png",
  },
] as const;

/** Compact face stack for hero CTAs — instant social proof. */
export function MajorProgramFaceStack({ enrolledLabel = "220+ learners" }: { enrolledLabel?: string }) {
  const faces = LEARNERS.slice(0, 6);
  return (
    <div className="major-face-stack" aria-label={`${enrolledLabel} already learning with Syncpedia`}>
      <div className="major-face-stack-photos">
        {faces.map((s, i) => (
          <span key={s.src} className="major-face-stack-photo" style={{ zIndex: faces.length - i }}>
            <Image src={s.src} alt="" width={44} height={44} />
          </span>
        ))}
      </div>
      <p>
        <strong>{enrolledLabel}</strong>
        <span>already on Syncpedia paths — join a room that shows up for you</span>
      </p>
    </div>
  );
}

/** Animated learner strip for the Cybersecurity & Ethical Hacking program page. */
export function MajorProgramLearners() {
  const rail = [...LEARNERS, ...LEARNERS];

  return (
    <section className="major-learners" aria-label="Syncpedia learners">
      <div className="major-learners-inner">
        <div className="major-learners-head">
          <p className="script-label">Real Syncpedia learners</p>
          <h2>Faces you can trust before you enroll</h2>
          <p>
            These are real students from our community. When you join Foundation Level Cybersecurity
            Program or CEHP, you
            learn beside people who already chose Syncpedia for skills that stick.
          </p>
        </div>

        <div className="major-learners-rail-wrap" aria-hidden="true">
          <div className="major-learners-rail">
            {rail.map((s, i) => (
              <figure
                key={`${s.src}-${i}`}
                className={`major-learners-shot major-learners-shot--${(i % 4) + 1}`}
              >
                <Image src={s.src} alt="" width={160} height={160} />
                <figcaption>{s.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div className="major-learners-quotes">
          {QUOTES.map((q, i) => (
            <blockquote key={q.name} className={`major-learners-quote major-learners-quote--${i + 1}`}>
              <span className="major-learners-quote-face">
                <Image src={q.src} alt="" width={48} height={48} />
              </span>
              <div>
                <p>“{q.text}”</p>
                <cite>{q.name}</cite>
              </div>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
