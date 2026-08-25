import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Flame, Calendar, MessageCircleQuestion, ArrowUpRight, Bookmark, X, MapPin, Trophy, Plus } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MobileShell } from "@/components/mobile-shell";
import { CommunityIcon } from "@/components/community-icon";
import { PriceCoinBadges } from "@/components/price-coin-badges";
import { PostCard } from "@/components/post-card";
import { buildCommunityList, communityDisplayMap } from "@/lib/community-display";
import { useDensity } from "@/lib/density";
import { listHot, fetchHotArticle, type HotItem } from "@/lib/hot.functions";
import { dedupeHotFeed } from "@/lib/hot-dedupe";
import { hotBucketBadgeClass, hotBucketPlaceholderClass } from "@/lib/hot-topics";
import { listEvents, listCommunities } from "@/lib/communities.functions";
import { syncVirtualCommunityFeed } from "@/lib/virtual-community.functions";
import { questionToPost } from "@/lib/post-display";
import { readCachedQuestionsFeed, readCachedQuestionsFeedUpdatedAt } from "@/lib/questions-feed-cache";
import { fetchQuestionsFeed } from "@/lib/questions-feed-client";
import { useSavedIds } from "@/lib/saved";
import { useSavedHot, useSavedHotToggle, type SavedHot } from "@/lib/saved-hot";
import { IdentityAvatar, useIdentity } from "@/lib/identity";
import { CoinPill } from "@/components/coin-pill";
import { useCoinDisplay } from "@/lib/use-coin-display";
import { useEarningsEnabled } from "@/lib/use-feature-flags";
import { CyberSyncCohortRail } from "@/components/cybersync-cohort-rail";
import { DailyEngagementHub } from "@/components/daily-engagement-hub";
import { EventListCard } from "@/components/quiz-gaming-ui";
import { SocialCircleStrip, SocialEmptyState, SocialMesh } from "@/components/social-ui";
import { setHomeTab, type HomeTab } from "@/lib/home-tab";
import { useHydrated } from "@/lib/use-hydrated";
import { pageHead } from "@/lib/seo";
import { isEventUpcoming, sortEventsByStartsAt } from "@/lib/event-time";
import { listFollowing, getInboxBadge, listCircleTop } from "@/lib/social.functions";
import { getOrCreateDeviceKey } from "@/lib/session";
import { captureReferralFromUrl } from "@/lib/referral";
import { loadBlocked } from "@/lib/blocked";
import { ensureHttpsUrl } from "@/lib/url";
import { useT } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/messages";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      title: "Where communities learn together",
      description:
        "Syncpedia community — questions, events, gigs, quizzes and coins.",
      path: "/",
    }),
  component: Home,
});

const sortDefs = [
  { id: "questions", labelKey: "home.questions" as const, icon: MessageCircleQuestion },
  { id: "hot", labelKey: "home.hot" as const, icon: Flame },
  { id: "events", labelKey: "home.events" as const, icon: Calendar },
  { id: "following", labelKey: "home.following" as const, icon: null as never },
  { id: "saved", labelKey: "home.saved" as const, icon: Bookmark },
] as const;


function formatHomeDate(): string {
  const d = new Date();
  const weekday = d.toLocaleDateString("en-US", { weekday: "long" });
  const month = d.toLocaleDateString("en-US", { month: "short" });
  return `${weekday} · ${month} ${d.getDate()}`;
}

function Home() {
  const t = useT();
  const qc = useQueryClient();
  const identity = useIdentity();
  const coins = useCoinDisplay();
  const earningsEnabled = useEarningsEnabled();
  const [sort, setSortState] = useState<HomeTab>("questions");
  const setSort = (v: HomeTab) => {
    setSortState(v);
    setHomeTab(v);
  };
  const sorts = sortDefs.map((s) => ({
    id: s.id,
    label: t(s.labelKey as MessageKey),
    icon: s.icon,
  }));
  const { density } = useDensity();
  const compact = density === "compact";
  const fHot = useServerFn(listHot);
  const fEvents = useServerFn(listEvents);
  const fCommunities = useServerFn(listCommunities);
  const syncVirtual = useServerFn(syncVirtualCommunityFeed);
  const fFollowing = useServerFn(listFollowing);
  const fCircleTop = useServerFn(listCircleTop);
  const fInboxBadge = useServerFn(getInboxBadge);
  const hydrated = useHydrated();
  const inboxBadgeQ = useQuery({
    queryKey: ["inbox-badge", identity.uniqueId],
    queryFn: () =>
      fInboxBadge({
        data: {
          deviceKey: getOrCreateDeviceKey(),
          meId: identity.uniqueId || undefined,
        },
      }),
    enabled: hydrated && !!identity.uniqueId,
    refetchInterval: 12_000,
    staleTime: 8_000,
  });
  const inboxBadge = inboxBadgeQ.data?.total ?? 0;

  useEffect(() => {
    if (!hydrated) return;
    captureReferralFromUrl();
  }, [hydrated]);
  const questionsQ = useQuery({
    queryKey: ["feed", "new"],
    queryFn: fetchQuestionsFeed,
    enabled: hydrated && (sort === "questions" || sort === "following"),
    initialData: hydrated ? () => readCachedQuestionsFeed() : undefined,
    initialDataUpdatedAt: hydrated ? () => readCachedQuestionsFeedUpdatedAt() : undefined,
    staleTime: 120_000,
    refetchOnWindowFocus: false,
    // Never read localStorage cache during SSR / first paint — causes React #418
    placeholderData: hydrated ? (prev) => prev ?? readCachedQuestionsFeed() : undefined,
  });

  const followingQ = useQuery({
    queryKey: ["social", "following", identity.uniqueId],
    queryFn: () =>
      fFollowing({
        data: {
          deviceKey: getOrCreateDeviceKey(),
          meId: identity.uniqueId || undefined,
        },
      }),
    enabled: hydrated && sort === "following" && !!identity.uniqueId,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const circleTopQ = useQuery({
    queryKey: ["social", "circle-top", identity.uniqueId],
    queryFn: () =>
      fCircleTop({
        data: {
          deviceKey: getOrCreateDeviceKey(),
          meId: identity.uniqueId || undefined,
          limit: 4,
        },
      }),
    enabled: hydrated && !!identity.uniqueId,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (sort !== "questions" && sort !== "following") return;
    const day = new Date().toISOString().slice(0, 10);
    const key = `syncpedia:vc-sync:${day}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const timer = window.setTimeout(() => {
      syncVirtual()
        .then((res) => {
          if (res.synced) void qc.refetchQueries({ queryKey: ["feed", "new"] });
        })
        .catch(() => sessionStorage.removeItem(key));
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [sort, syncVirtual, qc]);
  const homeFeed = useMemo(
    () => (questionsQ.data ?? []).map(questionToPost),
    [questionsQ.data],
  );
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  useEffect(() => {
    if (!hydrated) return;
    setBlockedIds(loadBlocked());
    const onStorage = (e: StorageEvent) => {
      if (e.key === "syncpedia_blocked") setBlockedIds(loadBlocked());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [hydrated, sort]);

  const followingSet = useMemo(
    () => new Set((followingQ.data ?? []).map((id) => id.trim()).filter(Boolean)),
    [followingQ.data],
  );

  const displayFeed = useMemo(() => {
    const blocked = new Set(blockedIds);
    let rows = homeFeed;
    if (blocked.size) {
      rows = rows.filter((p) => {
        const uid = (p.unique_id || p.author || "").trim();
        return !uid || !blocked.has(uid);
      });
    }
    if (sort === "following") {
      if (followingSet.size === 0) return [];
      rows = rows.filter((p) => {
        const uid = (p.unique_id || p.author || "").trim();
        return uid && followingSet.has(uid);
      });
    }
    return rows;
  }, [homeFeed, blockedIds, sort, followingSet]);
  const comQ = useQuery({
    queryKey: ["public", "communities"],
    queryFn: () => fCommunities(),
    enabled: hydrated,
    staleTime: 300_000,
    refetchOnWindowFocus: false,
  });
  const communityList = useMemo(
    () => buildCommunityList((comQ.data ?? []).filter((c) => c.status === "approved")),
    [comQ.data],
  );
  const communityMap = useMemo(() => communityDisplayMap(communityList), [communityList]);
  const featured = communityList.slice(0, 8);
  const hotQ = useQuery({
    queryKey: ["feed", "hot"],
    queryFn: () => fHot(),
    enabled: sort === "hot",
    staleTime: 60 * 60_000,
    refetchInterval: sort === "hot" ? 60 * 60_000 : false,
    refetchOnWindowFocus: false,
  });
  const eventsQ = useQuery({
    queryKey: ["public", "events"],
    queryFn: () => fEvents(),
    enabled: sort === "events",
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const savedIds = useSavedIds();
  const savedPosts = displayFeed.filter((p) => savedIds.includes(p.id));
  const savedHot = useSavedHot();
  const questionsTab = sort === "questions" || sort === "following";
  const followingLoading =
    sort === "following" && (followingQ.isLoading || followingQ.isFetching);
  const feedPending =
    questionsTab &&
    displayFeed.length === 0 &&
    (!hydrated || questionsQ.isLoading || questionsQ.isFetching || followingLoading);
  const feedReadyEmpty =
    hydrated &&
    questionsTab &&
    displayFeed.length === 0 &&
    !questionsQ.isLoading &&
    !questionsQ.isFetching &&
    !followingLoading;
  const circleAvatars = useMemo(() => {
    if (!hydrated) return [];
    return (circleTopQ.data ?? []).map((r) => r.uniqueId).filter(Boolean).slice(0, 4);
  }, [circleTopQ.data, hydrated]);
  return (
    <MobileShell>
      <SocialMesh>
      <header className="sticky top-0 z-40 border-b border-hairline/60 bg-background/90 backdrop-blur-xl" suppressHydrationWarning>
        <div className="flex items-center justify-between px-5 pb-2.5 pt-[max(env(safe-area-inset-top),14px)]" suppressHydrationWarning>
          <div className="flex items-center gap-2.5">
            <Link
              to="/profile"
              aria-label="Open profile"
              className="rounded-full ring-1 ring-hairline active:scale-95 transition"
            >
              <IdentityAvatar
                uniqueId={identity.uniqueId}
                icon={identity.icon}
                color={identity.color}
                className="h-10 w-10"
              />
            </Link>
            {hydrated && earningsEnabled ? (
              <CoinPill amount={coins.headerAmount} mode={coins.mode} />
            ) : earningsEnabled ? (
              <span
                className="inline-flex h-8 min-w-[52px] items-center gap-1.5 rounded-full bg-surface px-2.5"
                aria-hidden
                suppressHydrationWarning
              >
                <span className="h-3.5 w-3.5 rounded-full bg-hairline" />
                <span className="h-3 w-6 rounded bg-hairline" />
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            {hydrated && earningsEnabled ? (
              <Link
                to="/leaderboard"
                aria-label="Quiz leaderboard"
                className="gaming-chrome-btn grid h-9 w-9 place-items-center rounded-full transition-transform"
              >
                <Trophy strokeWidth={1.75} className="h-[18px] w-[18px]" />
              </Link>
            ) : null}
            <Link
              to="/messages"
              aria-label={
                inboxBadge > 0
                  ? `Notifications, ${inboxBadge} new`
                  : "Notifications"
              }
              className="gaming-chrome-btn relative grid h-9 w-9 place-items-center rounded-full transition-transform"
            >
              <Bell strokeWidth={1.75} className="h-[18px] w-[18px]" />
              {inboxBadge > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 grid h-[16px] min-w-[16px] place-items-center rounded-full bg-destructive px-1 text-[9px] font-bold leading-none text-white shadow-sm ring-2 ring-background">
                  {inboxBadge > 9 ? "9+" : inboxBadge}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>

      <div className={compact ? "px-5 pb-2 pt-3" : "px-5 pb-3 pt-4"}>
        <p
          className="min-h-[1rem] text-[12px] font-medium text-ink-muted"
          suppressHydrationWarning
        >
          {hydrated ? formatHomeDate() : "—"}
        </p>
        <h1
          className={
            "mt-1.5 flex w-full flex-nowrap items-center gap-x-1.5 font-bold tracking-tight text-foreground " +
            (compact ? "text-[17px] leading-none" : "text-[19px] leading-none")
          }
        >
          <span className="min-w-0 truncate">
            Hello{hydrated && identity.uniqueId ? "," : ""}{" "}
            <span className="text-primary">
              {hydrated && identity.uniqueId ? identity.uniqueId.slice(0, 12) : "there"}
            </span>
          </span>
          <span className="shrink-0 select-none text-[16px]" aria-hidden>
            👋
          </span>
          <Link
            to="/ask"
            aria-label="Ask a question"
            className="ml-auto inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-[12.5px] font-semibold tracking-tight text-white shadow-[0_8px_18px_rgba(91,108,235,0.32)] transition-transform active:scale-[0.97]"
          >
            <Plus strokeWidth={2.5} className="h-[13px] w-[13px]" />
            Ask
          </Link>
        </h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted">
          Keep learning. Keep growing.
        </p>

        <CyberSyncCohortRail />
      </div>
      </SocialMesh>

      {earningsEnabled ? <DailyEngagementHub /> : null}

      <section className={(compact ? "mt-3 space-y-2.5 px-4" : "mt-4 space-y-3 px-5")}>
        <SocialCircleStrip
          to="/messages"
          title="Your circle"
          subtitle={
            circleAvatars.length > 0
              ? "Top connections · tap to message"
              : "Messages & people you know"
          }
          avatars={circleAvatars}
        />

        <div
          className="rounded-[22px] border border-[rgba(70,90,140,0.14)] bg-[#fbfcfe] p-1.5 shadow-[0_12px_28px_rgba(55,70,110,0.12)]"
          role="tablist"
          aria-label="Feed filters"
        >
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {sorts.map(({ id, label, icon: Icon }) => {
              const active = sort === id;
              const base =
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2.5 text-[12.5px] font-medium tracking-tight transition-transform active:scale-[0.97]";
              const activeClass =
                base + " bg-primary font-semibold text-white shadow-[0_8px_18px_rgba(91,108,235,0.32)]";
              const inactiveClass =
                base + " bg-[#e8eef4] text-ink-muted";

              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSort(id)}
                  className={active ? activeClass : inactiveClass}
                >
                  {Icon ? <Icon strokeWidth={2} className="h-[13px] w-[13px]" /> : null}
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Communities horizontal rail */}
      <section className={compact ? "mt-3" : "mt-5"}>
        <div className={compact ? "flex items-end justify-between px-4" : "flex items-end justify-between px-5"}>
          <h2 className="text-[17px] font-bold tracking-tight text-foreground">
            Your communities
          </h2>
          <Link to="/communities" className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-primary">
            View all <ArrowUpRight strokeWidth={1.75} className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div
          className={
            "no-scrollbar mt-3 flex overflow-x-auto pb-1 " +
            (compact ? "gap-2 px-4" : "gap-2.5 px-5")
          }
        >
          {featured.map((c) => (
            <Link
              key={c.slug}
              to="/c/$slug"
              params={{ slug: c.slug }}
              className={
                compact
                  ? "group flex shrink-0 items-center gap-2 rounded-full border border-hairline/80 bg-background px-2.5 py-1.5 shadow-sm active:scale-[0.98]"
                  : "social-card group flex w-[118px] shrink-0 flex-col items-start gap-2 p-3 active:scale-[0.98]"
              }
            >
              <CommunityIcon
                icon={c.icon}
                tint={c.tint}
                imageUrl={c.image_url}
                size={compact ? "xs" : "md"}
                strokeWidth={1.75}
              />
              <span
                className={
                  compact
                    ? "whitespace-nowrap text-[12px] font-medium tracking-tight text-foreground"
                    : "line-clamp-2 text-[12.5px] font-medium leading-tight tracking-tight text-foreground"
                }
              >
                {c.name}
              </span>
              {compact ? null : (
                <span className="flex items-center gap-1 text-[10px] text-ink-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  {String(c.online)}
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>


      {/* Section divider */}
      <div className={"flex items-center gap-3 " + (compact ? "mt-4 px-4" : "mt-8 px-5")}>
        <span className="text-[13px] font-medium uppercase tracking-[0.14em] text-ink-muted">
          {sort === "hot"
            ? "Hot right now"
            : sort === "events"
              ? "Upcoming events"
              : sort === "saved"
                ? "Saved posts"
                : sort === "following"
                  ? "From people you follow"
                  : "Questions & answers"}
        </span>
        <span className="h-px flex-1 bg-hairline" />
      </div>


      <div className={(compact ? "mt-1" : "mt-2") + (questionsTab ? " social-feed-stack" : "")}>
        {sort === "hot" ? (
          <HotFeed loading={hotQ.isLoading} error={hotQ.error} items={hotQ.data ?? []} compact={compact} />
        ) : sort === "events" ? (
          <EventsFeed loading={eventsQ.isLoading} events={eventsQ.data ?? []} compact={compact} />
        ) : sort === "saved" ? (
          savedPosts.length === 0 && savedHot.length === 0 ? (
            <div className="px-5 py-6">
              <SocialEmptyState
                icon={<Bookmark strokeWidth={1.75} className="h-6 w-6" />}
                title="Nothing saved yet"
                body="Bookmark posts and hot stories to find them here later."
              />
            </div>
          ) : (
            <>
              {savedHot.length > 0 ? <SavedHotList items={savedHot} compact={compact} /> : null}
              {savedPosts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  community={communityMap.get(p.communitySlug)}
                  variant="question"
                />
              ))}
            </>
          )
        ) : (
          <>
            {sort === "following" ? (
              <p className="px-5 pb-2 text-[11px] text-ink-muted">
                Questions from people you follow
              </p>
            ) : null}
            {feedPending ? <QuestionsFeedSkeleton compact={compact} /> : null}
            {displayFeed.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                community={communityMap.get(p.communitySlug)}
                variant="question"
              />
            ))}
            {feedReadyEmpty ? (
              <div className="px-5 py-6">
                <SocialEmptyState
                  icon={<MessageCircleQuestion strokeWidth={1.75} className="h-6 w-6" />}
                  title={
                    sort === "following"
                      ? followingSet.size === 0
                        ? "Not following anyone yet"
                        : "No posts from people you follow"
                      : "No questions yet"
                  }
                  body={
                    sort === "following"
                      ? followingSet.size === 0
                        ? "Follow members from their profile — their questions show up here."
                        : "When people you follow ask something, it will appear here."
                      : "Be the first to ask something your community can answer."
                  }
                  action={
                    sort === "following" ? (
                      <Link
                        to="/communities"
                        className="inline-flex items-center justify-center rounded-full bg-orange px-4 py-2 text-[13px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,102,42,0.45)]"
                      >
                        Find people
                      </Link>
                    ) : (
                      <Link
                        to="/ask"
                        className="inline-flex items-center justify-center rounded-full bg-orange px-4 py-2 text-[13px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,102,42,0.45)]"
                      >
                        Ask a question
                      </Link>
                    )
                  }
                />
              </div>
            ) : null}
          </>
        )}
      </div>

      {questionsTab && displayFeed.length > 0 && !questionsQ.isFetching ? (
        <div className="px-5 py-6 text-center">
          <div className="mx-auto h-px w-10 bg-hairline" />
          <p className="mt-4 text-[12px] tracking-tight text-ink-muted">
            You&apos;re caught up. Pull to refresh.
          </p>
        </div>
      ) : null}
      </MobileShell>
  );
}

function QuestionsFeedSkeleton({ compact }: { compact: boolean }) {
  return (
    <div className="animate-pulse">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={
            "border-b border-hairline " + (compact ? "px-4 py-3" : "px-5 py-5")
          }
        >
          <div className="flex items-start gap-3">
            <div className={"rounded-full bg-surface " + (compact ? "h-8 w-8" : "h-9 w-9")} />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3.5 w-28 rounded bg-surface" />
              <div className="h-3 w-40 rounded bg-surface/80" />
            </div>
          </div>
          <div className={"space-y-2 " + (compact ? "mt-3" : "mt-4")}>
            <div className="h-4 w-[85%] rounded bg-surface" />
            <div className="h-3 w-full rounded bg-surface/80" />
            <div className="h-3 w-2/3 rounded bg-surface/80" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EventsFeed({
  loading,
  events,
  compact,
}: {
  loading: boolean;
  events: {
    id: string;
    community_slug: string | null;
    title: string;
    description: string;
    image_url: string;
    location: string;
    starts_at: string;
    price: number;
    coins: number;
  }[];
  compact: boolean;
}) {
  const upcoming = useMemo(
    () => sortEventsByStartsAt(events.filter((e) => isEventUpcoming(e.starts_at))),
    [events],
  );
  if (loading) return <Empty compact={compact}>Loading events…</Empty>;
  if (!upcoming.length) {
    return (
      <Empty compact={compact}>
        No upcoming events yet.{" "}
        <Link to="/communities" search={{ tab: "events" }} className="text-orange underline">
          Browse events
        </Link>
      </Empty>
    );
  }
  return (
    <div className={compact ? "px-4 pb-4" : "px-5 pb-4"}>
      <Link
        to="/communities"
        search={{ tab: "events" }}
        className={
          "social-circle-strip mb-4 flex items-center justify-between gap-2 px-4 py-3 active:scale-[0.99] " +
          (compact ? "text-[12px]" : "text-[13px]")
        }
      >
        <span className="font-bold text-orange">Open full events list</span>
        <ArrowUpRight strokeWidth={2} className="h-4 w-4 shrink-0 text-orange" />
      </Link>
      {upcoming.map((e, i) => (
        <EventListCard
          key={e.id}
          id={e.id}
          title={e.title}
          description={e.description}
          communitySlug={e.community_slug}
          startsAt={e.starts_at}
          location={e.location}
          price={e.price}
          coins={e.coins}
          imageUrl={e.image_url}
          eventIndex={i}
          featured={i === 0}
        />
      ))}
    </div>
  );
}

function HotFeed({
  loading,
  error,
  items,
  compact,
}: {
  loading: boolean;
  error: unknown;
  items: HotItem[];
  compact: boolean;
}) {
  const [active, setActive] = useState<HotItem | null>(null);
  const unique = useMemo(() => dedupeHotFeed(items), [items]);
  if (loading) return <Empty compact={compact}>Loading trending posts…</Empty>;
  if (error) return <Empty compact={compact}>Couldn't reach trending source.</Empty>;
  if (!unique.length) return <Empty compact={compact}>Nothing trending right now.</Empty>;
  return (
    <>
      <ul>
        {unique.map((h) => (
          <HotRow key={h.id} h={h} compact={compact} onOpen={() => setActive(h)} />
        ))}
      </ul>
      {active ? <HotReader item={active} onClose={() => setActive(null)} /> : null}
    </>
  );
}

function HotRow({ h, compact, onOpen }: { h: HotItem; compact: boolean; onOpen: () => void }) {
  const { saved, toggle } = useSavedHotToggle(h);
  return (
    <li
      onClick={onOpen}
      className={
        "cursor-pointer border-b border-hairline active:bg-surface/60 " +
        (compact ? "px-4 py-3" : "px-5 py-4")
      }
    >
      <div className="flex items-center gap-2">
        <span
          className={
            "rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] " +
            hotBucketBadgeClass(h.bucket)
          }
        >
          {h.bucket}
        </span>
        <span className="text-[11px] text-ink-muted">{h.source}</span>
        {h.pinned ? (
          <span className="ml-2 rounded-full bg-orange/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-orange">
            Featured
          </span>
        ) : null}
        <button
          type="button"
          aria-label={saved ? "Remove from saved" : "Save"}
          aria-pressed={saved}
          onClick={(e) => toggle(e)}
          className={
            "ml-auto grid h-8 w-8 place-items-center rounded-full active:scale-95 " +
            (saved ? "bg-foreground text-background" : "bg-surface text-foreground")
          }
        >
          <Bookmark strokeWidth={1.75} className="h-[16px] w-[16px]" fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      {h.imageUrl ? (
        <div className="mt-3 block overflow-hidden rounded-2xl bg-surface">
          <img
            src={ensureHttpsUrl(h.imageUrl)}
            alt={h.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="aspect-[16/9] w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        </div>
      ) : (
        <div
          className={
            "mt-3 flex aspect-[16/9] w-full items-end rounded-2xl p-4 " +
            hotBucketPlaceholderClass(h.bucket)
          }
        >
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">{h.source}</span>
        </div>
      )}
      <p
        className="mt-2 font-semibold tracking-tight text-foreground"
        style={{ fontSize: compact ? 15 : 17, lineHeight: 1.3 }}
      >
        {h.title}
      </p>
      {h.summary ? (
        <p
          className={
            "mt-1.5 text-ink-muted " +
            (compact ? "line-clamp-2 text-[12.5px] leading-[1.45]" : "line-clamp-3 text-[13.5px] leading-[1.5]")
          }
        >
          {h.summary}
        </p>
      ) : null}
      <p className="mt-1.5 text-[12px] text-ink-muted">
        ▲ {h.score.toLocaleString("en-IN")} · 💬 {h.comments.toLocaleString("en-IN")}
      </p>
    </li>
  );
}

function SavedHotList({ items, compact }: { items: SavedHot[]; compact: boolean }) {
  return (
    <ul>
      {items.map((h) => {
        const hot: HotItem = {
          id: h.id,
          title: h.title,
          url: h.url,
          source: h.source,
          bucket: h.bucket,
          score: 0,
          comments: 0,
          thumbnail: h.imageUrl,
          imageUrl: h.imageUrl,
          summary: h.summary,
          createdAt: h.savedAt,
        };
        return (
          <HotRow
            key={`saved_${h.id}`}
            h={hot}
            compact={compact}
            onOpen={() => {
              if (h.url) window.open(h.url, "_blank", "noopener,noreferrer");
            }}
          />
        );
      })}
    </ul>
  );
}

function HotReader({ item, onClose }: { item: HotItem; onClose: () => void }) {
  const fFetch = useServerFn(fetchHotArticle);
  const canFetch = !!item.url && /^https?:\/\//i.test(item.url);
  const articleQ = useQuery({
    queryKey: ["hot-article", item.url],
    queryFn: () => fFetch({ data: { url: item.url } }),
    enabled: canFetch,
    staleTime: 5 * 60_000,
  });
  return (
    <div className="fixed inset-0 z-[100] bg-background">
      <div className="flex h-full flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-hairline bg-background/90 px-4 pb-3 pt-[max(env(safe-area-inset-top),14px)] backdrop-blur-xl">
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 place-items-center rounded-full bg-surface"
          >
            <X strokeWidth={1.75} className="h-[18px] w-[18px]" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">{item.source}</div>
            <div className="truncate text-[11px] uppercase tracking-[0.12em] text-ink-muted">
              {item.bucket}
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto pb-16">
          {item.imageUrl ? (
            <img
              src={ensureHttpsUrl(item.imageUrl)}
              alt={item.title}
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full object-cover"
            />
          ) : null}
          <div className="px-5 py-5">
            <h1 className="text-[22px] font-semibold leading-[1.25] tracking-tight text-foreground">
              {item.title}
            </h1>
            <p className="mt-2 text-[12px] text-ink-muted">
              {item.source}
              {item.score > 0 ? ` · ▲ ${item.score.toLocaleString("en-IN")}` : ""}
            </p>
            {item.summary ? (
              <p className="mt-4 text-[13px] leading-[1.55] text-ink-muted">
                {item.summary}
              </p>
            ) : null}

            {canFetch ? (
              articleQ.isLoading ? (
                <p className="mt-6 text-[13px] text-ink-muted">Loading full article…</p>
              ) : articleQ.data?.ok ? (
                <div className="mt-5 space-y-4">
                  {articleQ.data.content.split(/\n\n+/).map((para, i) => (
                    <p
                      key={i}
                      className="text-[15px] leading-[1.65] text-foreground"
                    >
                      {para}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="mt-6 text-[13px] leading-[1.6] text-ink-muted">
                  Couldn't load full article{articleQ.data?.error ? ` (${articleQ.data.error})` : ""}.
                </p>
              )
            ) : (
              <p className="mt-6 text-[13px] leading-[1.6] text-ink-muted">
                Full story preview isn't available for this item.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Empty({ children, compact }: { children: React.ReactNode; compact: boolean }) {
  return (
    <div className={(compact ? "px-4 py-8 " : "px-5 py-12 ") + "text-center text-[13px] text-ink-muted"}>
      {children}
    </div>
  );
}


