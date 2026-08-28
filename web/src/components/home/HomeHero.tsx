"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { applyForJobUrl } from "@/lib/site";
import { useHomePointerMotion } from "@/components/home/useHomePointerMotion";
import "@/styles/home-motion.css";

export function HomeHero() {
  const rootRef = useRef<HTMLElement>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useHomePointerMotion(rootRef, !reduced);

  return (
    <section className="hero cream-section hero-pro hero-live" ref={rootRef}>
      <div className="hero-copy reveal visible">
        <p className="script-label">
          <Image
            className="label-star-img"
            src="/assets/doodle-star.png"
            alt=""
            width={22}
            height={22}
          />
          We&apos;ve just released a new feature
        </p>
        <h1>
          Syncpedia helps you{" "}
          <span className="hex-mark">learn skills that get you hired</span>
        </h1>
        <p className="lead text-02">
          Practical learning, real mentors, and career support built so students can grow fast and{" "}
          <span className="hex-mark">land roles that matter</span>.
        </p>
        <div className="button-row">
          <a className="button button-orange" href={applyForJobUrl()}>
            <Image
              className="button-icon-img"
              src="/assets/hero/icon-course.png"
              alt=""
              width={22}
              height={22}
            />{" "}
            Apply for Job
          </a>
          <Link className="button button-dark" href="/contact?from=%2F">
            Contact Us
          </Link>
        </div>
      </div>

      <div className="hero-art reveal visible" aria-label="Syncpedia mentors and learners">
        <span className="hero-person hero-main">
          <Image
            src="/assets/hero/person-orange-tablet.png"
            alt="Syncpedia mentor with tablet"
            fill
            sizes="(max-width: 760px) 52vw, 300px"
            priority
          />
        </span>
        <span className="hero-person hero-blue">
          <Image
            src="/assets/hero/person-blue.png"
            alt="Syncpedia learner"
            fill
            sizes="(max-width: 760px) 42vw, 250px"
          />
        </span>
        <span className="hero-person hero-green">
          <Image
            src="/assets/hero/person-green.png"
            alt="Syncpedia instructor"
            fill
            sizes="(max-width: 760px) 48vw, 280px"
          />
        </span>

        <div className="hero-proof hero-proof-stat">
          <span className="hero-proof-icon" aria-hidden="true">
            ▣
          </span>
          <span>
            <strong>10k+</strong>
            <small>Assisted students</small>
          </span>
        </div>
        <div className="hero-proof hero-proof-stars" aria-label="5 star rating">
          ★★★★★
        </div>

        <span className="hero-deco hero-deco-smile" aria-hidden="true">
          <Image src="/assets/hero/doodle-smile.png" alt="" width={56} height={28} />
        </span>
        <span className="hero-deco hero-deco-spark" aria-hidden="true">
          <Image src="/assets/hero/doodle-spark.png" alt="" width={64} height={44} />
        </span>
        <span className="hero-deco hero-deco-badge" aria-hidden="true">
          <Image src="/assets/hero/badge-chart.png" alt="" width={40} height={37} />
        </span>
      </div>
    </section>
  );
}
