"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { appsApiBase } from "@/lib/api";

export type StudentReel = {
  id?: string;
  name?: string;
  handle?: string;
  url: string;
  thumbnail?: string;
  active?: boolean;
};

const FALLBACK_REELS: StudentReel[] = [
  {
    url: "https://www.instagram.com/reel/DapR_elzI1Z/",
    thumbnail: "/assets/reels/DapR_elzI1Z.jpg",
  },
  {
    url: "https://www.instagram.com/reel/Da11EDuzwwV/",
    thumbnail: "/assets/reels/Da11EDuzwwV.jpg",
  },
  {
    url: "https://www.instagram.com/reel/DbJWAYXzwrY/",
    thumbnail: "/assets/reels/DbJWAYXzwrY.jpg",
  },
  {
    url: "https://www.instagram.com/reel/DbJVjFuTaNK/",
    thumbnail: "/assets/reels/DbJVjFuTaNK.jpg",
  },
  {
    url: "https://www.instagram.com/reel/DbI9FerTdES/",
    thumbnail: "/assets/reels/DbI9FerTdES.jpg",
  },
  {
    url: "https://www.instagram.com/reel/Da4rfmNTLS0/",
    thumbnail: "/assets/reels/Da4rfmNTLS0.jpg",
  },
  {
    url: "https://www.instagram.com/reel/Da2LO5mTRat/",
    thumbnail: "/assets/reels/Da2LO5mTRat.jpg",
  },
  {
    url: "https://www.instagram.com/reel/Da2LfTKzHiQ/",
    thumbnail: "/assets/reels/Da2LfTKzHiQ.jpg",
  },
  {
    url: "https://www.instagram.com/reel/Da2dTftBEjz/",
    thumbnail: "/assets/reels/Da2dTftBEjz.jpg",
  },
];

function shortcode(url: string) {
  const m = String(url || "").match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  return m ? m[1] : "";
}

function withUrls(list: StudentReel[] | null | undefined) {
  return (list || []).filter((item) => item && String(item.url || "").includes("instagram.com"));
}

function resolveThumb(item: StudentReel) {
  const code = shortcode(item.url);
  if (item.thumbnail) {
    return item.thumbnail.startsWith("http") || item.thumbnail.startsWith("/")
      ? item.thumbnail
      : `/${item.thumbnail}`;
  }
  if (code) return `/assets/reels/${code}.jpg`;
  return "/assets/syncpedia-logo.png";
}

type ActiveReel = { code: string; url: string; thumb: string };

export function StudentReels() {
  const [reels, setReels] = useState<StudentReel[]>(FALLBACK_REELS);
  const [active, setActive] = useState<ActiveReel | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${appsApiBase()}/api/reels`);
        if (!res.ok) return;
        const data = (await res.json()) as { reels?: StudentReel[] };
        const fromApi = withUrls(data.reels).filter((r) => r.active !== false);
        if (!cancelled && fromApi.length) setReels(fromApi);
      } catch {
        /* keep local fallbacks */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    const scrollY = window.scrollY;
    document.documentElement.classList.add("reel-modal-open");
    document.body.classList.add("reel-modal-open");
    document.body.style.top = `-${scrollY}px`;
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("reel-modal-open");
      document.body.classList.remove("reel-modal-open");
      document.body.style.top = "";
      window.scrollTo(0, scrollY);
      document.removeEventListener("keydown", onKey);
    };
  }, [active]);

  const cards = [...reels, ...reels];

  const modal =
    active && mounted
      ? createPortal(
          <div className="reel-modal" role="presentation">
            <button
              type="button"
              className="reel-modal-backdrop"
              aria-label="Close video"
              onClick={() => setActive(null)}
            />
            <section className="reel-modal-dialog" role="dialog" aria-modal="true" aria-label="Student review video">
              <button
                className="reel-modal-close"
                type="button"
                aria-label="Close video"
                onClick={() => setActive(null)}
              >
                ×
              </button>
              <div className="reel-modal-video">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="reel-modal-poster" src={active.thumb} alt="" decoding="async" />
                <iframe
                  src={`https://www.instagram.com/reel/${encodeURIComponent(active.code)}/embed/`}
                  title="Instagram student review"
                  loading="eager"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <a className="reel-modal-instagram" href={active.url} target="_blank" rel="noopener noreferrer">
                Open on Instagram
              </a>
            </section>
          </div>,
          document.body,
        )
      : null;

  return (
    <section className="section reels-section" id="student-reels" aria-label="Student Instagram reviews">
      <div className="section-heading centered">
        <p className="script-label">Student reviews</p>
        <h2>What our students say</h2>
        <p>Real Syncpedia students on Instagram. See the cover, then tap to play the reel here.</p>
      </div>
      <div className="reels-marquee">
        <div className={`reels-track${active ? " is-paused" : ""}`} data-ready="1">
          {cards.map((item, index) => {
            const code = shortcode(item.url);
            const thumb = resolveThumb(item);
            const label = `Student review ${(index % reels.length) + 1}`;
            return (
              <article className="reel-card" key={`${item.url}-${index}`}>
                <button
                  className="reel-watch"
                  type="button"
                  aria-label={`Play ${label} on this website`}
                  onClick={() => {
                    if (!code) {
                      window.open(item.url, "_blank", "noopener,noreferrer");
                      return;
                    }
                    setActive({ code, url: item.url, thumb });
                  }}
                >
                  <span className="reel-polaroid">
                    <span className="reel-frame">
                      <Image
                        src={thumb}
                        alt={`${label} thumbnail`}
                        width={200}
                        height={356}
                        unoptimized
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "/assets/syncpedia-logo.png";
                        }}
                      />
                      <span className="reel-play" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <path d="M8 5.5v13l11-6.5L8 5.5Z" />
                        </svg>
                      </span>
                      <span className="reel-ig" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <rect x="3" y="3" width="18" height="18" rx="5" />
                          <circle cx="12" cy="12" r="4.2" />
                          <circle cx="17.4" cy="6.6" r="1.1" />
                        </svg>
                      </span>
                    </span>
                    <span className="reel-react" aria-hidden="true">
                      <i>♥</i>
                      <b>•</b>
                    </span>
                  </span>
                </button>
              </article>
            );
          })}
        </div>
      </div>
      {modal}
    </section>
  );
}
