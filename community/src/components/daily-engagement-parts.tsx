import { Link } from "@tanstack/react-router";
import { Award, Calendar, Check, ChevronRight, GraduationCap, MessageCircleQuestion, Target, Trophy } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import type { MissionStatus } from "@/lib/engagement.functions";

export const MISSION_ICONS: Record<string, LucideIcon> = {
  quiz: Trophy,
  ask: MessageCircleQuestion,
  event: Calendar,
  certify: GraduationCap,
};

export const MISSION_LABELS: Record<string, string> = {
  quiz: "Complete a quiz",
  ask: "Ask a question",
  event: "Join an event",
  certify: "Explore a certification",
};

export function SpotlightCard({
  to,
  params,
  label,
  title,
  coins,
  icon: Icon,
}: {
  to: string;
  params: Record<string, string>;
  label: string;
  title: string;
  coins: number;
  icon: LucideIcon;
}) {
  return (
    <Link
      to={to}
      params={params}
      className="group flex items-start gap-4 rounded-2xl border border-hairline bg-surface p-4 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.45)] transition-transform active:scale-[0.99]"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-orange/20 bg-orange/10 text-orange">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">{label}</p>
        <p className="mt-1 text-[16px] font-semibold leading-snug tracking-tight text-foreground">{title}</p>
        {coins > 0 ? (
          <p className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-ink-muted">
            Up to
            <span className="inline-flex items-center gap-0.5 font-semibold text-foreground">
              {coins}
              <img src={goldCoin} alt="" className="h-3.5 w-3.5" />
            </span>
          </p>
        ) : null}
      </div>
      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform group-active:translate-x-0.5" />
    </Link>
  );
}

export function MissionRow({ mission }: { mission: MissionStatus }) {
  const Icon = MISSION_ICONS[mission.id] ?? Target;
  const label = MISSION_LABELS[mission.id] ?? mission.label;
  const href = mission.id === "certify" ? "/courses" : mission.href;

  const inner = (
    <>
      <span
        className={
          "grid h-10 w-10 shrink-0 place-items-center rounded-full border " +
          (mission.done
            ? "border-lime/25 bg-lime/10 text-lime"
            : "border-hairline bg-background text-ink-muted")
        }
      >
        {mission.done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <Icon className="h-4 w-4" strokeWidth={1.75} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={mission.done ? "text-[14px] text-ink-muted line-through" : "text-[14px] font-medium text-foreground"}>
          {label}
        </p>
        <p className="mt-0.5 text-[12px] text-ink-muted">
          {mission.done ? "Completed" : `+${mission.reward} coins on completion`}
        </p>
      </div>
      {!mission.done ? (
        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-lime/10 px-2 py-0.5 text-[12px] font-bold text-lime">
          +{mission.reward}
          <img src={goldCoin} alt="" className="h-3.5 w-3.5" />
        </span>
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted opacity-0" />
      )}
    </>
  );

  const className =
    "flex items-center gap-3 rounded-2xl border border-hairline bg-surface px-4 py-3.5 shadow-[0_8px_18px_-14px_rgba(0,0,0,0.45)] " +
    (mission.done ? "opacity-75" : "active:scale-[0.99]");

  if (href && !mission.done) {
    if (mission.id === "certify") {
      return (
        <Link to="/courses" search={{ tab: "certifications" }} className={className}>
          {inner}
        </Link>
      );
    }
    return (
      <Link to={href} className={className}>
        {inner}
      </Link>
    );
  }

  return <div className={className}>{inner}</div>;
}

export function AchievementsLink({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <Link
      to="/profile"
      className="social-card flex items-center justify-between px-4 py-3.5 active:scale-[0.99]"
    >
      <span className="inline-flex items-center gap-2 text-[13px] text-foreground">
        <Award className="h-4 w-4 text-orange" strokeWidth={1.75} />
        {count} achievement{count === 1 ? "" : "s"} unlocked
      </span>
      <span className="inline-flex items-center gap-0.5 text-[12px] font-bold text-orange">
        Profile
        <ChevronRight className="h-3.5 w-3.5" />
      </span>
    </Link>
  );
}
