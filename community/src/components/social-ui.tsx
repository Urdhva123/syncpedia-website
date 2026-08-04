import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { UserAvatar } from "@/lib/identity";

export function SocialMesh({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={"social-mesh relative " + (className ?? "")}>{children}</div>;
}

export function SocialCard({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "section" | "li";
}) {
  return <Tag className={"social-card " + (className ?? "")}>{children}</Tag>;
}

export function SocialSectionLabel({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
        {children}
      </span>
      {action}
    </div>
  );
}

export function SocialEmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <SocialCard className="px-6 py-10 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-orange/25 bg-orange/10 text-orange">
        {icon}
      </div>
      <p className="mt-4 text-[15px] font-bold tracking-tight text-foreground">{title}</p>
      <p className="mx-auto mt-1.5 max-w-[260px] text-[13px] leading-relaxed text-ink-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </SocialCard>
  );
}

export function SocialPillTabs<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { id: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  const idx = options.findIndex((o) => o.id === value);
  return (
    <div className={"relative grid rounded-full border border-hairline bg-surface p-1 " + (className ?? "")} style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      <span
        className="pointer-events-none absolute inset-y-1 left-1 rounded-full bg-orange shadow-[0_4px_16px_rgba(255,102,42,0.35)] transition-transform duration-300 ease-out"
        style={{
          width: `calc(${100 / options.length}% - 4px)`,
          transform: `translateX(${idx * 100}%)`,
        }}
      />
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={
              "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-[12.5px] font-medium transition-colors " +
              (active ? "font-semibold text-white" : "text-ink-muted")
            }
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function SocialInboxRow({
  uniqueId,
  preview,
  time,
  unread,
  threadId,
  onClick,
}: {
  uniqueId: string;
  preview: string;
  time: string;
  unread?: boolean;
  /** @deprecated Prefer onClick inline chat — separate /messages/$id route is unreliable with cached chunks. */
  threadId?: string;
  onClick?: () => void;
}) {
  const className =
    "social-inbox-row flex w-full items-center gap-3 px-4 py-3.5 text-left active:scale-[0.99]";
  const body = (
    <>
      <div className="relative shrink-0">
        <UserAvatar uniqueId={uniqueId} className="h-11 w-11 ring-2 ring-background" lite />
        <span className="social-online-dot absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background bg-success" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[14px] font-semibold text-foreground">{uniqueId}</span>
          {unread ? <span className="h-2 w-2 shrink-0 rounded-full bg-orange" /> : null}
        </div>
        <p className="mt-0.5 truncate text-[12.5px] text-ink-muted">{preview}</p>
      </div>
      <span className="shrink-0 text-[11px] font-medium text-ink-muted">{time}</span>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {body}
      </button>
    );
  }

  if (threadId) {
    const href = `/messages/${encodeURIComponent(threadId)}`;
    return (
      <a href={href} className={className}>
        {body}
      </a>
    );
  }

  return (
    <div className={className}>{body}</div>
  );
}

export function SocialFollowRequestRow({
  uniqueId,
  onAccept,
  onDecline,
  busy,
}: {
  uniqueId: string;
  onAccept: () => void;
  onDecline: () => void;
  busy?: boolean;
}) {
  return (
    <SocialCard className="flex items-center justify-between gap-3 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar uniqueId={uniqueId} className="h-10 w-10" lite />
        <div className="min-w-0">
          <Link
            to="/u/$id"
            params={{ id: uniqueId }}
            className="truncate text-[14px] font-semibold text-foreground"
          >
            {uniqueId}
          </Link>
          <p className="text-[11.5px] text-ink-muted">Wants to connect</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAccept();
          }}
          className="rounded-full bg-gradient-to-r from-[#3b5bdb] via-[#4f7cff] to-[#7c8cff] px-3.5 py-1.5 text-[12px] font-semibold text-white active:scale-95 disabled:opacity-50"
        >
          {busy ? "…" : "Accept"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDecline();
          }}
          className="rounded-full bg-surface px-3 py-1.5 text-[12px] font-medium text-ink-muted active:scale-95 disabled:opacity-50"
        >
          Later
        </button>
      </div>
    </SocialCard>
  );
}

export function SocialProfileHero({
  avatar,
  name,
  meta,
  badge,
  actions,
  footer,
}: {
  avatar: ReactNode;
  name: ReactNode;
  meta: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <SocialCard className="overflow-hidden p-0">
      <div className="social-profile-banner px-5 pb-5 pt-5">
        <div className="flex items-start gap-4">
          {avatar}
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="truncate text-[18px] font-semibold tracking-tight text-foreground">{name}</div>
              {badge}
            </div>
            <div className="mt-1 text-[12px] text-ink-muted">{meta}</div>
          </div>
        </div>
        {actions ? <div className="mt-5 flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      {footer ? (
        <div className="border-t border-hairline/80 bg-surface/30 px-5 py-3 text-[12px] leading-relaxed text-ink-muted">
          {footer}
        </div>
      ) : null}
    </SocialCard>
  );
}

export function SocialCommunityCard({
  slug,
  name,
  members,
  online,
  icon,
  verified,
}: {
  slug: string;
  name: string;
  members: string;
  online: number;
  icon: ReactNode;
  verified?: boolean;
}) {
  return (
    <Link
      to="/c/$slug"
      params={{ slug }}
      className="social-community-card group flex items-center gap-3.5 p-4 active:scale-[0.99]"
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 truncate text-[15px] font-semibold tracking-tight text-foreground">
          {name}
          {verified ? (
            <span className="rounded-full bg-forest/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-forest">
              Pro
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-muted">
          <span>{members} members</span>
          <span className="flex items-center gap-1">
            <span className="social-online-dot h-1.5 w-1.5 rounded-full bg-success" />
            {String(online)} online
          </span>
        </span>
      </span>
      <ChevronRight
        strokeWidth={1.75}
        className="h-4 w-4 shrink-0 text-ink-muted/50 transition group-hover:translate-x-0.5 group-hover:text-ink-muted"
      />
    </Link>
  );
}

export function SocialCircleStrip({
  title,
  subtitle,
  to,
  avatars,
  className,
  embedded,
}: {
  title: string;
  subtitle: string;
  to: "/messages" | "/communities";
  avatars: string[];
  className?: string;
  /** Inside home-feed-chrome — flat edges, no outer card chrome */
  embedded?: boolean;
}) {
  return (
    <Link
      to={to}
      className={
        (embedded
          ? "home-circle-row flex w-full items-center gap-3 active:bg-surface/[0.04] "
          : "social-circle-strip flex w-full items-center gap-3 px-4 py-3.5 active:scale-[0.99] ") +
        (className ?? "")
      }
    >
      <div className="flex -space-x-2 shrink-0">
        {avatars.slice(0, 4).map((id) => (
          <UserAvatar key={id} uniqueId={id} className="h-9 w-9 ring-2 ring-background" lite />
        ))}
        {avatars.length === 0 ? (
          <span className="grid h-9 w-9 place-items-center rounded-full bg-orange/15 text-[11px] font-bold text-orange ring-2 ring-background">
            +
          </span>
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-foreground">{title}</p>
        <p className="truncate text-[12px] text-ink-muted">{subtitle}</p>
      </div>
      <ChevronRight strokeWidth={1.75} className="h-4 w-4 shrink-0 text-ink-muted" />
    </Link>
  );
}

export function SocialPrimaryButton({
  children,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={
        "inline-flex items-center justify-center gap-1.5 rounded-full bg-orange px-4 py-2 text-[13px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,102,42,0.45)] transition active:scale-95 disabled:opacity-50 " +
        (className ?? "")
      }
    >
      {children}
    </button>
  );
}

export function SocialForestButton({
  children,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={
        "inline-flex items-center justify-center gap-1.5 rounded-full bg-orange px-4 py-2 text-[13px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,102,42,0.45)] transition active:scale-95 disabled:opacity-50 " +
        (className ?? "")
      }
    >
      {children}
    </button>
  );
}
