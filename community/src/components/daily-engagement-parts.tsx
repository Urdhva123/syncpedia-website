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

const cardClass =
  "flex items-center gap-3 rounded-2xl border border-[rgba(70,90,140,0.16)] bg-[#fbfcfe] px-4 py-3.5 shadow-[0_10px_24px_rgba(55,70,110,0.10)]";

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
      className="group flex items-start gap-4 rounded-2xl border border-[rgba(70,90,140,0.16)] bg-[#fbfcfe] p-4 shadow-[0_10px_24px_rgba(55,70,110,0.10)] transition-transform active:scale-[0.99]"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#5b6ceb]/25 bg-[#5b6ceb]/12 text-[#5b6ceb]">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5b6678]">{label}</p>
        <p className="mt-1 text-[16px] font-bold leading-snug tracking-tight text-[#243447]">{title}</p>
        {coins > 0 ? (
          <p className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[#5b6678]">
            Up to
            <span className="inline-flex items-center gap-0.5 font-bold text-[#243447]">
              {coins}
              <img src={goldCoin} alt="" className="h-3.5 w-3.5" />
            </span>
          </p>
        ) : null}
      </div>
      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#5b6678] transition-transform group-active:translate-x-0.5" />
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
            ? "border-[#3d9b8f]/35 bg-[#3d9b8f]/12 text-[#2f7a6e]"
            : "border-[rgba(70,90,140,0.18)] bg-[#e8eef4] text-[#5b6678]")
        }
      >
        {mission.done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <Icon className="h-4 w-4" strokeWidth={1.75} />}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={
            mission.done
              ? "text-[14px] font-medium text-[#5b6678] line-through"
              : "text-[14px] font-semibold text-[#243447]"
          }
        >
          {label}
        </p>
        <p className="mt-0.5 text-[12px] font-medium text-[#5b6678]">
          {mission.done ? "Completed" : `+${mission.reward} coins on completion`}
        </p>
      </div>
      {!mission.done ? (
        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#d4a017]/15 px-2.5 py-1 text-[12px] font-bold text-[#8a6a10]">
          +{mission.reward}
          <img src={goldCoin} alt="" className="h-3.5 w-3.5" />
        </span>
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-[#5b6678] opacity-0" />
      )}
    </>
  );

  const className = cardClass + (mission.done ? " opacity-80" : " active:scale-[0.99]");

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
      className="flex items-center justify-between rounded-2xl border border-[rgba(70,90,140,0.16)] bg-[#fbfcfe] px-4 py-3.5 shadow-[0_10px_24px_rgba(55,70,110,0.10)] active:scale-[0.99]"
    >
      <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#243447]">
        <Award className="h-4 w-4 text-[#5b6ceb]" strokeWidth={1.75} />
        {count} achievement{count === 1 ? "" : "s"} unlocked
      </span>
      <span className="inline-flex items-center gap-0.5 text-[12px] font-bold text-[#5b6ceb]">
        Profile
        <ChevronRight className="h-3.5 w-3.5" />
      </span>
    </Link>
  );
}
