import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, BadgeCheck, ChevronLeft, Users, CalendarDays } from "lucide-react";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MobileShell, MobileHeader } from "@/components/mobile-shell";
import {
  ArenaDualTabs,
  EventArenaHeroBanner,
  EventArenaStatsStrip,
  EventListCard,
  QuizSectionTitle,
} from "@/components/quiz-gaming-ui";
import { SocialCommunityCard, SocialMesh, SocialPillTabs } from "@/components/social-ui";
import { posts } from "@/lib/feed-data";
import { listCommunities, listEvents } from "@/lib/communities.functions";
import { buildCommunityList, type DisplayCommunity } from "@/lib/community-display";
import { CommunityIcon } from "@/components/community-icon";
import { pageHead } from "@/lib/seo";
import { isEventUpcoming, sortEventsByStartsAt } from "@/lib/event-time";

export const Route = createFileRoute("/communities")({
  head: () =>
    pageHead({
      title: "Network & Events",
      description: "Browse Syncpedia communities and discover upcoming student and professional events.",
      path: "/communities",
    }),
  validateSearch: (s: Record<string, unknown>) => ({
    tab: s.tab === "events" ? ("events" as const) : ("communities" as const),
  }),
  component: NetworkPage,
});


function NetworkPage() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setTab = (t: "communities" | "events") =>
    navigate({ search: { tab: t }, replace: true });

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "pros">("all");
  const listCom = useServerFn(listCommunities);
  const comQuery = useQuery({ queryKey: ["public", "communities"], queryFn: () => listCom() });
  const communityList = useMemo(
    () => buildCommunityList((comQuery.data ?? []).filter((c) => c.status === "approved")),
    [comQuery.data],
  );
  const proSlugs = useMemo(
    () =>
      new Set([
        ...posts.filter((p) => p.mentor).map((p) => p.communitySlug),
        "ai",
        "startup",
        "programming",
      ]),
    [],
  );
  const filtered = communityList.filter(
    (c) =>
      c.name.toLowerCase().includes(q.toLowerCase()) &&
      (filter === "all" || proSlugs.has(c.slug)),
  );

  return (
    <MobileShell className={tab === "events" ? "quiz-arena" : undefined}>
      {tab === "communities" ? (
        <SocialMesh>
          <MobileHeader
            title="Friends"
            subtitle="Communities · connect & chat"
            className="border-b-0 bg-transparent"
            left={
              <Link
                to="/"
                aria-label="Back to home"
                className="gaming-chrome-btn grid h-9 w-9 place-items-center rounded-full transition-transform"
              >
                <ChevronLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
              </Link>
            }
          />
        </SocialMesh>
      ) : (
        <MobileHeader
          theme="arena"
          title="Event arena"
          subtitle="RSVP · meet · earn coins"
          left={
            <Link
              to="/"
              aria-label="Back to home"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white active:scale-95"
            >
              <ChevronLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
            </Link>
          }
        />
      )}

      <div className="px-5 pt-4">
        {tab === "events" ? (
          <ArenaDualTabs
            tab={tab}
            onLeft={() => setTab("communities")}
            onRight={() => setTab("events")}
            left={{
              id: "communities",
              label: "Communities",
              icon: <Users strokeWidth={1.75} className="h-3.5 w-3.5" />,
            }}
            right={{
              id: "events",
              label: "Events",
              icon: <CalendarDays strokeWidth={1.75} className="h-3.5 w-3.5" />,
            }}
          />
        ) : (
          <SocialPillTabs
            options={[
              { id: "communities" as const, label: "Communities", icon: <Users strokeWidth={1.75} className="h-[14px] w-[14px]" /> },
              { id: "events" as const, label: "Events", icon: <CalendarDays strokeWidth={1.75} className="h-[14px] w-[14px]" /> },
            ]}
            value={tab}
            onChange={setTab}
            className="grid-cols-2 text-[13px]"
          />
        )}
      </div>

      {/* Tab content — only active pane mounts so height matches the list */}
      <div className="mt-4">
        {tab === "communities" ? (
          <CommunitiesView
            q={q}
            setQ={setQ}
            filter={filter}
            setFilter={setFilter}
            filtered={filtered}
            proSlugs={proSlugs}
          />
        ) : (
          <EventsView />
        )}
      </div>
    </MobileShell>
  );
}

function CommunitiesView({
  q,
  setQ,
  filter,
  setFilter,
  filtered,
  proSlugs,
}: {
  q: string;
  setQ: (v: string) => void;
  filter: "all" | "pros";
  setFilter: (v: "all" | "pros") => void;
  filtered: DisplayCommunity[];
  proSlugs: Set<string>;
}) {
  return (
    <>
      <div className="px-5">
        <label className="flex h-11 items-center gap-2 rounded-2xl border border-hairline bg-surface px-3.5">
          <Search strokeWidth={1.75} className="h-[16px] w-[16px] text-ink-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search communities"
            className="h-full flex-1 bg-transparent text-[14px] text-foreground placeholder:text-ink-muted focus:outline-none"
          />
        </label>
        <div className="relative mt-3 grid grid-cols-2 rounded-full border border-hairline bg-surface p-1 text-[12.5px] font-medium">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-orange transition-transform duration-300"
            style={{ transform: filter === "pros" ? "translateX(100%)" : "translateX(0)" }}
          />
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={
              "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full py-2 transition-colors " +
              (filter === "all" ? "text-white" : "text-ink-muted")
            }
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter("pros")}
            className={
              "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full py-2 transition-colors " +
              (filter === "pros" ? "text-white" : "text-ink-muted")
            }
          >
            <BadgeCheck strokeWidth={2} className="h-[13px] w-[13px]" />
            Professionals
          </button>
        </div>
      </div>

      <ul className="mt-4 space-y-2.5 px-5 pb-4 md:pb-6">
        {filtered.length === 0 ? (
          <li className="py-10 text-center text-[13px] text-ink-muted">
            No communities match.
          </li>
        ) : null}
        {filtered.map((c) => (
          <li key={c.slug}>
            <SocialCommunityCard
              slug={c.slug}
              name={c.name}
              members={c.members}
              online={c.online}
              verified={proSlugs.has(c.slug)}
              icon={
                <CommunityIcon
                  icon={c.icon}
                  tint={c.tint}
                  imageUrl={c.image_url}
                  size="lg"
                  strokeWidth={2}
                />
              }
            />
          </li>
        ))}
      </ul>
    </>
  );
}

function EventsView() {
  const list = useServerFn(listEvents);
  const q = useQuery({ queryKey: ["public", "events"], queryFn: () => list() });
  const all = q.data ?? [];
  const upcoming = useMemo(
    () => sortEventsByStartsAt(all.filter((e) => isEventUpcoming(e.starts_at))),
    [all],
  );
  const past = useMemo(
    () =>
      sortEventsByStartsAt(all.filter((e) => !isEventUpcoming(e.starts_at))).reverse(),
    [all],
  );
  const freeCount = upcoming.filter((e) => e.price <= 0).length;
  const totalCoins = upcoming.reduce((s, e) => s + e.coins, 0);

  if (q.isLoading && all.length === 0) {
    return <p className="px-5 py-10 text-center text-[13px] text-[#c8cdd8]">Loading…</p>;
  }

  if (upcoming.length === 0 && past.length === 0) {
    return <p className="px-5 py-10 text-center text-[13px] text-[#c8cdd8]">No events yet.</p>;
  }

  return (
    <div className="px-5 pb-4 md:pb-8">
      <EventArenaHeroBanner
        upcoming={upcoming.length}
        freeCount={freeCount}
        totalCoins={totalCoins}
      />
      <EventArenaStatsStrip
        upcoming={upcoming.length}
        freeCount={freeCount}
        totalCoins={totalCoins}
      />
      {upcoming.length > 0 ? (
        <>
          <QuizSectionTitle>Upcoming events</QuizSectionTitle>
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
        </>
      ) : (
        <p className="mb-6 text-center text-[13px] text-[#c8cdd8]">No upcoming events right now.</p>
      )}
      {past.length > 0 ? (
        <>
          <QuizSectionTitle>Past events</QuizSectionTitle>
          {past.map((e, i) => (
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
              ended
            />
          ))}
        </>
      ) : null}
    </div>
  );
}

