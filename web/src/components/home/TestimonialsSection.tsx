"use client";

import Image from "next/image";
import { useRef } from "react";

const QUOTES = [
  {
    name: "B.Karthikeya",
    role: "Full Stack Developer",
    src: "/assets/students/01-b-karthikeya-student.png",
    text: "Syncpedia transformed my learning journey. The courses are clear, interactive, and easy to follow.",
  },
  {
    name: "Bhanu",
    role: "QA Engineer",
    src: "/assets/students/02-bhanu-student.png",
    text: "The certificate helped me land a better role and advance my professional career.",
  },
  {
    name: "C.Akash",
    role: "Data Analyst",
    src: "/assets/students/03-c-akash-student1.png",
    text: "Engaging lessons and real-world examples kept me motivated from the very first module.",
  },
  {
    name: "D.Avinash",
    role: "UI/UX Designer",
    src: "/assets/students/04-d-avinash-student1.png",
    text: "The quality and simplicity stand out most. It feels designed with learners in mind.",
  },
  {
    name: "Deva Raju",
    role: "Cloud Engineer",
    src: "/assets/students/05-deva-raju-student.png",
    text: "I use what I learn here at work every week. That practical focus makes the difference.",
  },
  {
    name: "Dileep",
    role: "Digital Marketer",
    src: "/assets/students/06-dileep-student.png",
    text: "The mentors reply fast and actually care. My testing skills doubled within two months.",
  },
] as const;

export function TestimonialsSection() {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(360, el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <section className="testimonials angled-yellow">
      <div className="section-heading wide">
        <div>
          <p className="script-label dark-script">Success stories</p>
          <h2>What our learners say</h2>
          <p>Real growth, told by the people making it happen.</p>
        </div>
        <div className="slider-buttons">
          <button type="button" className="slider-prev" aria-label="Previous testimonials" onClick={() => scrollBy(-1)}>
            ‹
          </button>
          <button type="button" className="slider-next" aria-label="Next testimonials" onClick={() => scrollBy(1)}>
            ›
          </button>
        </div>
      </div>
      <div className="testimonial-slider" id="testimonial-track" ref={trackRef}>
        {QUOTES.map((q) => (
          <article key={q.name} className="quote-card">
            <header>
              <span className="avatar-photo">
                <Image src={q.src} alt={q.name} width={56} height={56} />
              </span>
              <p>
                <b>{q.name}</b>
                <small>{q.role}</small>
              </p>
            </header>
            <blockquote>“{q.text}”</blockquote>
            <footer>
              ♥ <i>●</i>
            </footer>
          </article>
        ))}
      </div>
    </section>
  );
}
