import "@/styles/home-faq.css";

const FAQ = [
  {
    q: "How do I create my free Syncpedia account?",
    a: "Getting started is simple. Choose “Start Learning Free,” add your details, select your interests, and your personal learning dashboard will be ready immediately.",
    icon: "account",
  },
  {
    q: "Do I need technical skills to use the platform?",
    a: "No. Courses start from beginner-friendly foundations and guide you step by step with practical examples.",
    icon: "skills",
  },
  {
    q: "Can I learn at my own pace?",
    a: "Yes. Lessons are available on demand, and you can revisit modules whenever you need a refresher.",
    icon: "pace",
  },
  {
    q: "Are certificates awarded after completion?",
    a: "Yes. Completing a pathway unlocks a shareable certificate you can add to your resume and LinkedIn.",
    icon: "cert",
  },
  {
    q: "What payment methods are supported?",
    a: "We support major cards and UPI through our secure payment partner. You’ll see available options at checkout.",
    icon: "pay",
  },
  {
    q: "How can I reach support?",
    a: "Email hr@syncpedia.in or use the contact form. Our team responds during business hours.",
    icon: "support",
  },
] as const;

function FaqIcon({ name }: { name: (typeof FAQ)[number]["icon"] }) {
  const common = { viewBox: "0 0 24 24", fill: "none" as const };
  if (name === "account") {
    return (
      <svg {...common}>
        <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="2" />
        <path d="M5.5 19c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M18.5 8.5v4M16.5 10.5h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "skills") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
        <path d="M12 4v2.5M12 17.5V20M4 12h2.5M17.5 12H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "pace") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
        <path d="M12 8v4.2l2.8 1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "cert") {
    return (
      <svg {...common}>
        <rect x="5" y="4" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
        <path d="M9 15v5l3-1.6L15 20v-5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "pay") {
    return (
      <svg {...common}>
        <rect x="3.5" y="6.5" width="17" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
        <path d="M3.5 10h17" stroke="currentColor" strokeWidth="2" />
        <path d="M7 14.5h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M5 16.5V10a7 7 0 0 1 14 0v6.5" stroke="currentColor" strokeWidth="2" />
      <path d="M5 16.5h3V21H5v-4.5ZM16 16.5h3V21h-3v-4.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function FaqSection() {
  return (
    <section className="section faq-section faq-pro">
      <div className="section-heading reveal visible">
        <p className="script-label">Quick answers</p>
        <h2>FAQ Made Simple?</h2>
        <p>Every lesson is hands-on, mentor-led, and built for real careers.</p>
      </div>
      <div className="faq-cards">
        {FAQ.map((item) => (
          <article key={item.q} className="faq-card">
            <header>
              <span className="faq-card-icon" aria-hidden="true">
                <FaqIcon name={item.icon} />
              </span>
              <h3>{item.q}</h3>
            </header>
            <p>{item.a}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
