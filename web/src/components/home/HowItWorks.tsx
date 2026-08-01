"use client";

import { useEffect, useRef } from "react";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stack = stackRef.current;
    if (!section || !stack) return;

    const rows = [...stack.querySelectorAll<HTMLElement>(".step-row")];
    if (!rows.length) return;

    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileMq = window.matchMedia("(max-width: 760px)");

    let current = 0;
    let target = 0;
    let active = -1;
    let raf = 0;
    let running = true;

    const readTarget = () => {
      if (reduceMq.matches || mobileMq.matches) return 1;
      const rect = section.getBoundingClientRect();
      const total = Math.max(section.offsetHeight - window.innerHeight, 1);
      const raw = clamp(-rect.top / total, 0, 1);
      // Finish all 3 steps across most of the (now shorter) sticky scroll.
      return clamp(raw / 0.88, 0, 1);
    };

    const syncActive = (progress: number) => {
      if (mobileMq.matches || reduceMq.matches) {
        rows.forEach((row) => {
          row.classList.add("is-active");
          row.classList.remove("is-passed");
        });
        stack.style.setProperty("--steps-progress", "1");
        return;
      }

      // Equal scroll slices: 0→1/3 step1, 1/3→2/3 step2, 2/3→1 step3.
      // Panels stay stacked in the same spot; only active visibility swaps.
      const next = clamp(
        Math.min(rows.length - 1, Math.floor(progress * rows.length + 1e-6)),
        0,
        rows.length - 1,
      );
      if (next !== active) {
        active = next;
        rows.forEach((row, index) => {
          row.classList.toggle("is-active", index === active);
          row.classList.toggle("is-passed", index < active);
        });
        stack.style.setProperty("--steps-active", String(active));
      }
    };

    const tick = () => {
      if (!running) return;
      target = readTarget();
      const ease = reduceMq.matches || mobileMq.matches ? 1 : 0.14;
      current += (target - current) * ease;
      if (Math.abs(target - current) < 0.0008) current = target;
      if (!mobileMq.matches) {
        stack.style.setProperty("--steps-progress", current.toFixed(4));
      }
      syncActive(current);
      raf = requestAnimationFrame(tick);
    };

    const onResize = () => {
      target = readTarget();
      active = -1;
      syncActive(current);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", onResize, { passive: true });
    mobileMq.addEventListener("change", onResize);
    reduceMq.addEventListener("change", onResize);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      mobileMq.removeEventListener("change", onResize);
      reduceMq.removeEventListener("change", onResize);
    };
  }, []);

  return (
    <section className="section how-section" id="how" ref={sectionRef}>
      <div className="how-pin">
        <div className="section-heading centered how-heading reveal visible">
          <p className="script-label">How it works</p>
          <h2>
            Learn from trusted experts
            <br />
            at your own pace.
          </h2>
          <p>Everything you need to turn curiosity into real-world capability.</p>
        </div>

        <div
          className="steps-stack"
          ref={stackRef}
          style={{ ["--steps-progress" as string]: 0 }}
        >
          <div className="steps-progress" aria-hidden="true">
            <div className="steps-progress-track">
              <div className="steps-progress-fill" />
            </div>
          </div>
          <div className="steps-panels">
            <article className="step-row is-active" data-step="0">
              <div className="step-copy">
                <p className="script-label">Step 01</p>
                <h3>
                  Sign up &amp; explore
                  <br />
                  amazing possibilities
                </h3>
                <p>
                  Create your free account in seconds and explore guided learning paths across
                  technology, design, business, and more.
                </p>
              </div>
              <div className="speech-frame orange-frame">
                <div className="mock-card login-card">
                  <h3>Welcome to Syncpedia!</h3>
                  <label>
                    Name
                    <input type="text" defaultValue="Your name" readOnly />
                  </label>
                  <label>
                    Password
                    <input type="password" defaultValue="password" readOnly />
                  </label>
                  <button type="button">Apply for Job</button>
                </div>
              </div>
            </article>

            <article className="step-row" data-step="1">
              <div className="step-copy">
                <p className="script-label">Step 02</p>
                <h3>
                  Choose your course
                  <br />
                  with confidence
                </h3>
                <p>
                  Browse by category, skill level, or career goal. Clear outcomes and honest
                  previews help you choose the right next step.
                </p>
              </div>
              <div className="speech-frame green-frame">
                <div className="mock-card course-picker">
                  <h3>
                    Find the perfect
                    <br />
                    course for your goals.
                  </h3>
                  <div className="select-title">
                    Course categories <span>⌃</span>
                  </div>
                  <div>Product Design Fundamentals</div>
                  <div className="selected">AI for Creative Professionals</div>
                  <div>Modern Front-End Development</div>
                  <div>Digital Marketing Strategy</div>
                  <span className="tooltip">Choose this course</span>
                </div>
              </div>
            </article>

            <article className="step-row" data-step="2">
              <div className="step-copy">
                <p className="script-label">Step 03</p>
                <h3>
                  Learn anywhere,
                  <br />
                  grow together
                </h3>
                <p>
                  Watch focused lessons, complete practical exercises, and join live sessions on
                  any device, whenever your schedule allows.
                </p>
              </div>
              <div className="speech-frame blue-frame">
                <div className="mock-card class-card">
                  <h3>Practical Artificial Intelligence</h3>
                  <div className="class-meta">
                    <span>▣ Monday, 28 July</span>
                    <span>♟ Priya Sharma</span>
                    <span>◷ 02:00 - 03:30 PM</span>
                    <span>◉ Live room</span>
                  </div>
                  <hr />
                  <p>Students</p>
                  <div className="students">
                    <span>AM</span>
                    <span>LC</span>
                    <span>SK</span>
                    <small>+25 people joined this class</small>
                  </div>
                  <button type="button">Join the Class</button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
