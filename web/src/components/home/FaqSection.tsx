"use client";

import { useState } from "react";

const FAQ = [
  {
    q: "How do I create my free Syncpedia account?",
    a: "Getting started is simple. Choose “Start Learning Free,” add your details, select your interests, and your personal learning dashboard will be ready immediately.",
  },
  {
    q: "Do I need technical skills to use the platform?",
    a: "No. Courses start from beginner-friendly foundations and guide you step by step with practical examples.",
  },
  {
    q: "Can I learn at my own pace?",
    a: "Yes. Lessons are available on demand, and you can revisit modules whenever you need a refresher.",
  },
  {
    q: "Are certificates awarded after completion?",
    a: "Yes. Completing a pathway unlocks a shareable certificate you can add to your resume and LinkedIn.",
  },
  {
    q: "What payment methods are supported?",
    a: "We support major cards and UPI through our secure payment partner. You’ll see available options at checkout.",
  },
  {
    q: "How can I reach support?",
    a: "Email hr@syncpedia.in or use the contact form. Our team responds during business hours.",
  },
] as const;

export function FaqSection() {
  const [active, setActive] = useState(0);
  const current = FAQ[active]!;

  return (
    <section className="section faq-section">
      <div className="section-heading reveal visible">
        <p className="script-label">Quick answers</p>
        <h2>FAQ Made Simple?</h2>
        <p>Every lesson is hands-on, mentor-led, and built for real careers.</p>
      </div>
      <div className="faq-grid">
        <div className="faq-questions reveal visible" role="tablist">
          {FAQ.map((item, i) => (
            <button
              key={item.q}
              type="button"
              className={`faq-question${active === i ? " active" : ""}`}
              role="tab"
              aria-selected={active === i}
              onClick={() => setActive(i)}
            >
              {item.q}
            </button>
          ))}
        </div>
        <div className="faq-answer reveal visible" aria-live="polite">
          <h3>{current.q}</h3>
          <p>{current.a}</p>
        </div>
      </div>
    </section>
  );
}
