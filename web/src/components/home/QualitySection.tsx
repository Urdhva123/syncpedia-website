"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { studentsUrl } from "@/lib/site";

const ITEMS = [
  {
    title: "Undeniable quality in every course",
    body: "Expertly crafted lessons, practical projects, and standards designed to help you make visible progress.",
  },
  {
    title: "Certificate awarded",
    body: "Show what you have learned with shareable, verified certificates for completed learning paths.",
  },
  {
    title: "Made by professionals",
    body: "Learn current methods from people who apply these skills in their work every day.",
  },
  {
    title: "400+ hours of classes",
    body: "Go from quick introductions to deep, structured programs across fast-growing fields.",
  },
] as const;

export function QualitySection() {
  const [open, setOpen] = useState(0);

  return (
    <section className="section quality-section quality-section-pro">
      <div className="quality-copy reveal visible">
        <p className="script-label">Why choose us</p>
        <h2>
          Undeniable quality
          <br />
          in every course.
        </h2>
        <div className="accordion">
          {ITEMS.map((item, i) => (
            <article key={item.title} className={`accordion-item${open === i ? " active" : ""}`}>
              <button type="button" onClick={() => setOpen(i)}>
                {item.title}
              </button>
              <div>
                <p>{item.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="quality-art reveal visible">
        <span className="quality-blob" aria-hidden="true" />
        <Image
          className="quality-portrait"
          src="/assets/quality-portrait.png"
          alt="Syncpedia mentor recording a live class"
          width={520}
          height={600}
        />
        <div className="live-card">
          <span className="live-avatar">
            <Image
              src="/assets/students/12-kunnuru-druthi-lady-student.png"
              alt=""
              width={40}
              height={40}
            />
          </span>
          <span>
            <strong>User Experience Class</strong>
            <small>Today at 12:00 PM</small>
          </span>
          <Link className="live-card-join" href={studentsUrl("/signup")}>
            Join Now
          </Link>
        </div>
      </div>
    </section>
  );
}
