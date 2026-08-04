import { Link, useRouterState } from "@tanstack/react-router";
import { Plus, Rows3, Rows2 } from "lucide-react";
import { useEffect, useLayoutEffect, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import {
  HomeIcon,
  UserGroupIcon,
  WalletIcon,
  BriefcaseIcon,
} from "@heroicons/react/24/solid";
import { useDensity } from "@/lib/density";
import { useT } from "@/lib/i18n/provider";
import { useEarningsEnabled } from "@/lib/use-feature-flags";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

/** Mobile: app column · Laptop/PC: full application width */
export const SHELL_WIDTH =
  "app-shell-width mx-auto w-full max-w-7xl max-md:max-w-[430px]";

const IMMERSIVE_ROUTE_IDS = new Set([
  "/events/$id",
  "/courses/$id",
  "/internships/$id",
  "/gigs/$id",
  "/quizzes/$id",
]);

/** Hide bottom tab bar on detail pages, admin, and other full-screen views. */
export function isAskRoute(pathname: string): boolean {
  const path = (pathname.split("?")[0]?.split("#")[0] ?? pathname).replace(/\/+$/, "") || "/";
  return path === "/ask";
}

export function isImmersiveRoute(pathname: string): boolean {
  const path = (pathname.split("?")[0]?.split("#")[0] ?? pathname).replace(/\/+$/, "") || "/";
  if (path.startsWith("/admin")) return true;
  if (/^\/messages\/[^/]+/.test(path)) return true;
  return (
    /^\/events\/[^/]+/.test(path) ||
    /^\/courses\/[^/]+/.test(path) ||
    /^\/internships\/[^/]+/.test(path) ||
    /^\/gigs\/[^/]+/.test(path) ||
    /^\/quizzes\/[^/]+/.test(path)
  );
}

/** Earn / quiz / gig arena routes — medium-dark chrome including bottom nav. */
export function isArenaRoute(pathname: string): boolean {
  const path = (pathname.split("?")[0]?.split("#")[0] ?? pathname).replace(/\/+$/, "") || "/";
  return (
    path === "/quizzes" ||
    path.startsWith("/quizzes/") ||
    path === "/gigs" ||
    path.startsWith("/gigs/") ||
    path === "/coins" ||
    path.startsWith("/coins/") ||
    path === "/daily" ||
    path.startsWith("/daily/") ||
    path === "/leaderboard" ||
    path.startsWith("/leaderboard/")
  );
}

export function useHideBottomNav(immersive?: boolean): boolean {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const routerHide = useRouterState({
    select: (s) => {
      if (s.matches.some((m) => IMMERSIVE_ROUTE_IDS.has(m.routeId))) return true;
      return isImmersiveRoute(s.location.pathname);
    },
  });
  // Router pathname only — never window.location via useSyncExternalStore
  // (server "" vs client "/…" snapshots caused React #418).
  if (immersive === true) return true;
  if (immersive === false) return false;
  return routerHide || isImmersiveRoute(pathname);
}

/** Sync immersive + arena state to <html> for CSS (tab bar theme / hide). */
export function ImmersiveHtmlSync() {
  const hide = useHideBottomNav();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const arena = isArenaRoute(pathname);
  useLayoutEffect(() => {
    document.documentElement.dataset.immersive = hide ? "true" : "false";
    document.documentElement.dataset.arena = arena ? "true" : "false";
  }, [hide, arena]);
  useEffect(() => {
    document.documentElement.dataset.immersive = hide ? "true" : "false";
    document.documentElement.dataset.arena = arena ? "true" : "false";
  }, [hide, arena]);
  return null;
}

/**
 * Global chrome — render once in __root.tsx (not inside each page).
 * Client-only so SSR never injects the tab bar into detail-page HTML.
 */
export function AppMobileChrome() {
  // MUST stay false on server AND first client paint — otherwise tab bar
  // hydrates in and throws React #418 (SSR null vs client nav).
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const hideNav = useHideBottomNav();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (!mounted || hideNav || isAskRoute(pathname)) return null;
  return <BottomTabs />;
}

export function MobileShell({
  children,
  immersive,
  className,
}: {
  children: ReactNode;
  immersive?: boolean;
  className?: string;
}) {
  const hideNav = useHideBottomNav(immersive);
  const { density } = useDensity();
  const isArena = className?.includes("quiz-arena");
  return (
    <div
      data-density={density}
      data-immersive={hideNav ? "true" : undefined}
      className={
        `${SHELL_WIDTH} min-h-screen overflow-x-hidden md:px-6 lg:px-8 ` +
        (isArena ? "" : "bg-background text-foreground ") +
        (hideNav ? "flex h-[100dvh] flex-col " : "") +
        (className ?? "")
      }
    >
      <div
        className={
          hideNav
            ? "flex min-h-0 flex-1 flex-col pb-0"
            : "pb-14 md:pb-8 md:pt-[4.5rem]"
        }
      >
        {children}
      </div>
    </div>
  );
}


export function DensityToggle() {
  const { density, toggle } = useDensity();
  const compact = density === "compact";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${compact ? "airy" : "compact"} density`}
      aria-pressed={compact}
      title={compact ? "Compact · tap for Airy" : "Airy · tap for Compact"}
      className="gaming-chrome-btn grid h-9 w-9 place-items-center rounded-full transition-transform"
    >
      {compact ? (
        <Rows3 strokeWidth={1.75} className="h-[18px] w-[18px]" />
      ) : (
        <Rows2 strokeWidth={1.75} className="h-[18px] w-[18px]" />
      )}
    </button>
  );
}

type TabDef = { to: string; labelKey: "nav.home" | "nav.communities" | "nav.learn" | "nav.earn"; icon: IconType; search?: Record<string, string> };

const tabDefs: TabDef[] = [
  { to: "/", labelKey: "nav.home", icon: HomeIcon },
  { to: "/communities", labelKey: "nav.communities", icon: UserGroupIcon },
  { to: "/courses", labelKey: "nav.learn", icon: BriefcaseIcon, search: { tab: "internship" } },
  { to: "/quizzes", labelKey: "nav.earn", icon: WalletIcon },
];

function BottomTabs() {
  const t = useT();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const earnings = useEarningsEnabled();
  if (isImmersiveRoute(pathname) || isAskRoute(pathname)) return null;
  const tabs = tabDefs.map((d) => ({ ...d, label: t(d.labelKey) }));
  const visible = earnings ? tabs : tabs.filter((tab) => tab.to !== "/quizzes");
  // Phone bar: tabs + Ask as equal columns so nothing sits "outside"
  const phoneItems: Array<
    | { kind: "tab"; to: string; label: string; icon: IconType; search?: Record<string, string> }
    | { kind: "ask" }
  > = [];
  visible.forEach((tab, i) => {
    // Insert Ask in the middle (after 2nd tab when 4 tabs)
    if (i === Math.floor(visible.length / 2)) phoneItems.push({ kind: "ask" });
    phoneItems.push({ kind: "tab", to: tab.to, label: tab.label, icon: tab.icon, search: tab.search });
  });
  if (!phoneItems.some((x) => x.kind === "ask")) phoneItems.push({ kind: "ask" });
  const askLabel = t("nav.ask");

  return (
    <nav
      className={
        "app-bottom-nav app-mobile-chrome z-50 fixed inset-x-0 bottom-0 " +
        "md:bottom-auto md:top-0 md:border-b md:border-hairline/60 md:bg-background/90 md:px-6 md:backdrop-blur-xl " +
        "lg:px-8 " +
        SHELL_WIDTH
      }
      aria-label="Main navigation"
    >
      {/* Phone: compact bar — height = icons only, flush to bottom */}
      <div className="app-phone-tabbar pointer-events-auto border-t border-[#e879f9]/25 bg-[#12141f] md:hidden">
        <div
          className="grid h-12 w-full items-center gap-0 px-1"
          style={{ gridTemplateColumns: `repeat(${phoneItems.length}, minmax(0, 1fr))` }}
        >
          {phoneItems.map((item) => {
            if (item.kind === "ask") {
              return (
                <div key="ask" className="flex items-center justify-center">
                  <Link
                    to="/ask"
                    aria-label={askLabel}
                    className="inline-flex h-8 items-center justify-center gap-0.5 rounded-full bg-orange px-2.5 text-[11px] font-bold text-[#0c0e1a] shadow-[0_6px_16px_-4px_rgba(232,121,249,0.55)] active:scale-[0.97]"
                  >
                    <Plus strokeWidth={2.5} className="h-3.5 w-3.5" />
                    {askLabel}
                  </Link>
                </div>
              );
            }
            const { to, label, icon: Icon, search } = item;
            const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                search={search}
                className={
                  "flex h-full min-w-0 flex-col items-center justify-center gap-0 rounded-lg " +
                  (active ? "social-nav-active" : "")
                }
              >
                <Icon
                  className={"h-[18px] w-[18px] shrink-0 " + (active ? "text-orange" : "text-ink-muted/70")}
                />
                <span
                  className={
                    "max-w-full truncate text-[9px] leading-none " +
                    (active ? "font-bold text-orange" : "text-ink-muted")
                  }
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Laptop/PC: top application bar (forced hidden on phone via CSS) */}
      <div className="app-desktop-topbar pointer-events-auto hidden h-14 min-w-0 items-center justify-between gap-3 md:flex lg:gap-6">
        <Link to="/" className="shrink-0 text-[17px] font-bold tracking-tight text-foreground">
          Sync<span className="text-orange">pedia</span>
        </Link>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-0.5 overflow-x-auto lg:gap-1">
          {visible.map(({ to, label, icon: Icon, search }) => {
            const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                search={search}
                className={
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium transition-colors lg:gap-2 lg:px-4 lg:text-[14px] " +
                  (active
                    ? "bg-orange/15 text-orange"
                    : "text-ink-muted hover:bg-surface hover:text-foreground")
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                {label}
              </Link>
            );
          })}
        </div>
        <Link
          to="/ask"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-orange px-3.5 py-2 text-[13px] font-semibold text-[#0c0e1a] shadow-[0_6px_18px_-6px_rgba(232,121,249,0.4)] lg:px-4"
        >
          <Plus className="h-4 w-4" strokeWidth={2.25} />
          {askLabel}
        </Link>
      </div>
    </nav>
  );
}

export function MobileHeader({
  title,
  subtitle,
  left,
  right,
  className,
  theme = "default",
}: {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  className?: string;
  theme?: "default" | "arena";
}) {
  const isArena = theme === "arena";
  return (
    <header
      className={
        "sticky top-0 z-40 border-b backdrop-blur-xl md:top-14 " +
        (isArena
          ? "border-white/10 bg-[#121212]/92 " + (className ?? "")
          : "border-hairline bg-background/92 " + (className ?? ""))
      }
    >
      <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-[max(env(safe-area-inset-top),14px)] md:px-0 md:pt-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {left}
          <div className="min-w-0">
            <h1 className="truncate text-[20px] font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            {subtitle ? (
              <p className="truncate text-[12px] text-ink-muted">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {right ? <div className="flex shrink-0 items-center gap-1.5">{right}</div> : null}
      </div>
    </header>
  );
}
