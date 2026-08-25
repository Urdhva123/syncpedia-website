import { Link } from "@tanstack/react-router";
import { LogOut, Play } from "lucide-react";
import quizzesPoster from "@/assets/quizzes-hooded-ring.png";
import gigsPoster from "@/assets/earn-poster-gigs.png";
import dailyPoster from "@/assets/earn-poster-daily.png";
import { useScramble } from "@/lib/use-scramble";

export type EarnPosterVariant = "quizzes" | "gigs" | "daily";

const POSTERS: Record<
  EarnPosterVariant,
  { image: string; kicker: string; quote: string; position: string }
> = {
  quizzes: {
    image: quizzesPoster,
    kicker: "Keep building",
    quote: "The grind looks lonely before it looks legendary.",
    position: "50% 28%",
  },
  gigs: {
    image: gigsPoster,
    kicker: "Discipline",
    quote: "Choosing between what you want now and what you want most.",
    position: "50% 42%",
  },
  daily: {
    image: dailyPoster,
    kicker: "Current mission",
    quote: "Become unstoppable.",
    position: "48% 38%",
  },
};

export function EarnGoldPoster({
  variant = "quizzes",
  ctaTo = "/daily",
  ctaLabel = "Enter the arena",
}: {
  variant?: EarnPosterVariant;
  ctaTo?: "/daily" | "/coins" | "/quizzes";
  ctaLabel?: string;
}) {
  const copy = POSTERS[variant];
  const exiting = /exit|leave/i.test(ctaLabel);
  const { shown } = useScramble(ctaLabel.toUpperCase(), 1000);

  return (
    <div className={`earn-gold-poster earn-gold-poster--${variant} mb-5 overflow-hidden rounded-[1.25rem]`}>
      <img
        src={copy.image}
        alt=""
        className="earn-gold-poster-img"
        style={{ objectPosition: copy.position }}
      />
      <div className="earn-gold-poster-fade" />
      <div className="relative z-[2] flex h-full min-h-[340px] flex-col justify-end p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--arena-gold)]">
          {copy.kicker}
        </p>
        <p className="mt-2 max-w-[17rem] text-[20px] font-bold leading-snug tracking-tight text-white">
          {copy.quote}
        </p>
        <Link
          to={ctaTo}
          className="earn-gold-ghost mt-4 inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-white"
        >
          {exiting ? (
            <LogOut className="h-3 w-3" strokeWidth={2.4} />
          ) : (
            <Play className="h-3 w-3 fill-current" />
          )}
          <span className="inline-grid">
            <span className="invisible col-start-1 row-start-1 whitespace-nowrap">{ctaLabel}</span>
            <span className="col-start-1 row-start-1 whitespace-nowrap" aria-hidden>
              {shown}
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}
