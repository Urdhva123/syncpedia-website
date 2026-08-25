import { createFileRoute, Link } from "@tanstack/react-router";
import { Settings, BadgeCheck, FileText, Pencil, Check, X, Bookmark, Users, Share2, Copy, MessageCircle, Gift } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MobileShell, MobileHeader } from "@/components/mobile-shell";
import { CoinsCard } from "@/components/coins-card";
import { PostCard } from "@/components/post-card";
import type { Post, PostKind } from "@/lib/feed-data";
import { useIdentity, IdentityAvatar } from "@/lib/identity";
import { listMyQuestions, type DbQuestion } from "@/lib/questions.functions";
import { useCoinDisplay } from "@/lib/use-coin-display";
import { useEarningsEnabled } from "@/lib/use-feature-flags";
import { DEVICE_KEY } from "@/lib/session";
import { getEngagementHub } from "@/lib/engagement.functions";
import { engagementQueryKeys } from "@/lib/engagement-sync";
import { readCachedEngagementHub, writeCachedEngagementHub } from "@/lib/engagement-hub-cache";
import { LevelBadge } from "@/components/level-badge";
import { AchievementBadgeIcon } from "@/components/achievement-badge-icon";
import { SocialEmptyState, SocialMesh } from "@/components/social-ui";
import { useJoinedCommunities } from "@/lib/use-joined-communities";
import { displayCommunityForSlug } from "@/lib/community-display";
import { useSavedIds } from "@/lib/saved";
import { fetchQuestionsFeed } from "@/lib/questions-feed-client";
import { questionToPost } from "@/lib/post-display";
import { pageHead } from "@/lib/seo";
import { shareUrl } from "@/lib/share";
import { inviteSharePath } from "@/lib/referral";
import { REFERRAL_BONUS_COINS } from "@/lib/coin-rewards";

export const Route = createFileRoute("/profile")({
  head: () =>
    pageHead({
      title: "Your profile",
      description: "View your Syncpedia posts, coins, and community activity.",
      path: "/profile",
    }),
  component: ProfilePage,
});

const tabs = ["Posts", "Replies", "Bookmarks", "Communities"] as const;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d`;
}

function toPost(q: DbQuestion): Post {
  const tag = (q.tag || "question").toLowerCase();
  const kind: PostKind = (
    ["tutorial","project","mentor","discussion","question","resource","challenge","news","case-study","career","launch","meme","poll","quiz"].includes(tag)
      ? tag
      : "question"
  ) as PostKind;
  return {
    id: q.id,
    author: q.author,
    initials: q.initials,
    unique_id: q.unique_id,
    role: "Member",
    mentor: false,
    communitySlug: q.community_slug,
    time: timeAgo(q.created_at),
    title: q.title,
    body: q.body,
    votes: q.votes,
    comments: q.comments,
    tag: q.tag ?? undefined,
    kind,
  };
}

function ProfilePage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Posts");
  const identity = useIdentity();
  const [profileName, setProfileName] = useState("You");
  const [bio, setBio] = useState<string>("");
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState("");
  const [shareHint, setShareHint] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("syncpedia_profile");
      if (raw) {
        const p = JSON.parse(raw);
        if (p?.name) setProfileName(p.name);
        if (typeof p?.bio === "string") setBio(p.bio);
      }
    } catch {}
  }, []);

  function saveBio() {
    const next = bioDraft.trim().slice(0, 160);
    setBio(next);
    setEditingBio(false);
    try {
      const raw = localStorage.getItem("syncpedia_profile");
      const p = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        "syncpedia_profile",
        JSON.stringify({ ...p, bio: next }),
      );
    } catch {}
  }

  async function shareMyProfile() {
    const id = identity.uniqueId?.trim();
    if (!id) {
      setShareHint("Set up your Syncpedia ID in Settings first");
      window.setTimeout(() => setShareHint(null), 2500);
      return;
    }
    const url = inviteSharePath(id);
    const result = await shareUrl({
      title: `Join me on Syncpedia`,
      text: `Join Syncpedia with my invite ${id} — we both get +${REFERRAL_BONUS_COINS} coins!`,
      url,
    });
    if (result === "shared") {
      setShareHint(`Shared — +${REFERRAL_BONUS_COINS} each when they join`);
    } else if (result === "copied") {
      setShareHint("Invite link copied");
    } else {
      try {
        await navigator.clipboard.writeText(`${id}\n${url}`);
        setShareHint("Invite link copied");
      } catch {
        setShareHint(`Your invite: ${id}`);
      }
    }
    window.setTimeout(() => setShareHint(null), 3200);
  }

  async function copyMyId() {
    const id = identity.uniqueId?.trim();
    if (!id) {
      setShareHint("Set up your Syncpedia ID in Settings first");
      window.setTimeout(() => setShareHint(null), 2500);
      return;
    }
    try {
      await navigator.clipboard.writeText(id);
      setShareHint("ID copied — friends enter it on signup");
    } catch {
      setShareHint(id);
    }
    window.setTimeout(() => setShareHint(null), 2500);
  }

  async function copyInviteLink() {
    const id = identity.uniqueId?.trim();
    if (!id) {
      setShareHint("Set up your Syncpedia ID in Settings first");
      window.setTimeout(() => setShareHint(null), 2500);
      return;
    }
    const url = inviteSharePath(id);
    try {
      await navigator.clipboard.writeText(url);
      setShareHint("Invite link copied");
    } catch {
      setShareHint(url);
    }
    window.setTimeout(() => setShareHint(null), 2500);
  }

  const listMine = useServerFn(listMyQuestions);
  const uniqueId = identity.uniqueId ?? "";
  const myPosts = useQuery({
    queryKey: ["my-posts", uniqueId],
    queryFn: () => listMine({ data: { uniqueId } }),
    enabled: !!uniqueId,
    refetchOnWindowFocus: true,
  });

  const mapped = useMemo(() => (myPosts.data ?? []).map(toPost), [myPosts.data]);
  const savedIds = useSavedIds();
  const feedQ = useQuery({
    queryKey: ["feed", "new"],
    queryFn: fetchQuestionsFeed,
    staleTime: 120_000,
    enabled: tab === "Bookmarks",
  });
  const bookmarked = useMemo(() => {
    const posts = (feedQ.data ?? []).map(questionToPost);
    return posts.filter((p) => savedIds.includes(p.id));
  }, [feedQ.data, savedIds]);
  const memberships = useJoinedCommunities();
  const joinedSlugs = memberships.slugs;
  const coins = useCoinDisplay();
  const earningsEnabled = useEarningsEnabled();
  const fetchHub = useServerFn(getEngagementHub);
  const hubQ = useQuery({
    queryKey: engagementQueryKeys.hub(uniqueId ?? ""),
    queryFn: async () => {
      const deviceKey = typeof window !== "undefined" ? localStorage.getItem(DEVICE_KEY) ?? "" : "";
      const hub = await fetchHub({ data: { deviceKey, full: true } });
      if (uniqueId) writeCachedEngagementHub(uniqueId, hub);
      return hub;
    },
    enabled: !!uniqueId && earningsEnabled,
    initialData: () => (uniqueId ? readCachedEngagementHub(uniqueId) : undefined),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const hub = hubQ.data;

  return (
    <MobileShell>
      <SocialMesh>
      <MobileHeader
        title="Profile"
        className="border-b-0 bg-transparent"
        right={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Share profile"
              onClick={() => void shareMyProfile()}
              className="gaming-chrome-btn grid h-9 w-9 place-items-center rounded-full transition-transform"
            >
              <Share2 strokeWidth={1.75} className="h-[18px] w-[18px]" />
            </button>
            <Link
              to="/settings"
              aria-label="Settings"
              className="gaming-chrome-btn grid h-9 w-9 place-items-center rounded-full transition-transform"
            >
              <Settings strokeWidth={1.75} className="h-[18px] w-[18px]" />
            </Link>
          </div>
        }
      />
      </SocialMesh>
      <section className="px-5 pt-2">
        {/* Member card — credit-card proportions, like wallet */}
        <div
          className="relative isolate mx-auto w-full max-w-[380px] overflow-hidden rounded-[18px] border border-[rgba(70,90,140,0.16)] bg-white shadow-[0_12px_32px_-14px_rgba(36,52,71,0.22)]"
          style={{ aspectRatio: "85.6 / 53.98" }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full opacity-70"
            style={{ background: "radial-gradient(closest-side, rgba(91,108,235,0.18), transparent 70%)" }}
          />
          <div className="relative flex h-full flex-col justify-between px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#5b6678]">
                  Syncpedia member
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-[17px] font-semibold tracking-tight text-[#243447] sm:text-[18px]">
                    {profileName}
                  </span>
                  {earningsEnabled && hub ? <LevelBadge level={hub.level} size="sm" showTitle /> : null}
                  <BadgeCheck strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#2f7a6e]" />
                </div>
                <p className="mt-0.5 truncate font-mono text-[11px] tracking-[0.06em] text-[#5b6678]">
                  {identity.uniqueId ?? "SP-XXXXXX"}
                </p>
              </div>
              <div className="relative shrink-0">
                <IdentityAvatar
                  uniqueId={identity.uniqueId}
                  icon={identity.icon}
                  color={identity.color}
                  className="h-11 w-11 ring-2 ring-[#eef1fb] sm:h-12 sm:w-12"
                />
                <span className="social-online-dot absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-success" />
              </div>
            </div>

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#5b6678]">
                Activity
              </p>
              <p className="mt-0.5 text-[13px] font-medium text-[#243447]">
                {hub
                  ? `${hub.xp.toLocaleString()} XP · ${hub.streak} day streak`
                  : "Joined Syncpedia"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => void copyMyId()}
                  className="inline-flex items-center gap-1 rounded-full bg-[#eef1fb] px-2.5 py-1 text-[10px] font-semibold text-[#243447] active:scale-[0.97]"
                >
                  <Copy strokeWidth={1.75} className="h-3 w-3 text-[#5b6ceb]" />
                  Copy ID
                </button>
                <Link
                  to="/messages"
                  className="inline-flex items-center gap-1 rounded-full bg-[#eef1fb] px-2.5 py-1 text-[10px] font-semibold text-[#243447] active:scale-[0.97]"
                >
                  <MessageCircle strokeWidth={1.75} className="h-3 w-3 text-[#5b6ceb]" />
                  Messages
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-around border-t border-[rgba(70,90,140,0.12)] pt-2.5 text-[12px]">
              <Stat n={String(mapped.length)} l="Posts" />
              <span className="h-3.5 w-px bg-[rgba(70,90,140,0.16)]" aria-hidden />
              <Stat n={String(mapped.reduce((s, p) => s + p.votes, 0))} l="Merit" />
              <span className="h-3.5 w-px bg-[rgba(70,90,140,0.16)]" aria-hidden />
              <Stat n={String(mapped.reduce((s, p) => s + p.comments, 0))} l="Replies" />
            </div>
          </div>
        </div>

        {/* Invite — companion card */}
        <div className="mx-auto mt-3 w-full max-w-[380px] rounded-[1.25rem] border border-[rgba(70,90,140,0.14)] bg-white p-3.5 shadow-[0_8px_24px_-16px_rgba(36,52,71,0.18)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eef1fb] text-[#5b6ceb]">
                <Gift strokeWidth={2} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold leading-tight text-[#243447]">Invite friends</p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#5b6678]">
                  Both get{" "}
                  <span className="font-semibold text-[#5b6ceb]">+{REFERRAL_BONUS_COINS} coins</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void shareMyProfile()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#5b6ceb] px-3 py-2 text-[12px] font-semibold text-white active:scale-[0.97]"
            >
              <Share2 strokeWidth={2} className="h-3.5 w-3.5" />
              Share
            </button>
          </div>

          <button
            type="button"
            onClick={() => void copyInviteLink()}
            className="mt-2.5 flex w-full items-center gap-2 rounded-xl bg-[#f4f7fb] px-3 py-2 text-left ring-1 ring-[rgba(70,90,140,0.12)] active:scale-[0.99]"
            aria-label="Copy invite link"
          >
            <span className="truncate font-mono text-[12px] font-medium tracking-wide text-[#243447]">
              {identity.uniqueId ?? "SP-XXXXXX"}
            </span>
            <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#5b6678]">
              <Copy strokeWidth={1.75} className="h-3 w-3" />
              Link
            </span>
          </button>

          {shareHint ? (
            <p className="mt-2 text-center text-[11px] font-medium text-[#2f7a6e]">{shareHint}</p>
          ) : null}
        </div>

        {earningsEnabled ? (
          <Link to="/coins" className="mt-4 block active:scale-[0.99] transition-transform">
            <CoinsCard
              name={profileName}
              balance={coins.balance}
              claimable={coins.claimable}
              claimableToday={coins.claimableToday}
            />
          </Link>
        ) : null}

        <div className="mt-4">
          {editingBio ? (
            <div className="rounded-2xl border border-hairline bg-surface p-3">
              <textarea
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value.slice(0, 160))}
                placeholder="Write a short bio (max 160 chars)"
                rows={3}
                autoFocus
                className="w-full resize-none bg-transparent text-[13px] leading-snug text-foreground outline-none placeholder:text-ink-muted"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-ink-muted">{bioDraft.length}/160</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setEditingBio(false)}
                    className="grid h-8 w-8 place-items-center rounded-full bg-background text-ink-muted active:scale-95"
                    aria-label="Cancel"
                  >
                    <X strokeWidth={1.75} className="h-4 w-4" />
                  </button>
                  <button
                    onClick={saveBio}
                    className="grid h-8 w-8 place-items-center rounded-full bg-orange text-white active:scale-95"
                    aria-label="Save"
                  >
                    <Check strokeWidth={2} className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                setBioDraft(bio);
                setEditingBio(true);
              }}
              className="group flex w-full items-start gap-2 rounded-2xl border border-transparent px-0 py-1 text-left active:opacity-80"
            >
              <p className={"flex-1 text-[13px] leading-snug " + (bio ? "text-foreground" : "text-ink-muted")}>
                {bio || "Add a short bio…"}
              </p>
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface text-ink-muted">
                <Pencil strokeWidth={1.75} className="h-3.5 w-3.5" />
              </span>
            </button>
          )}
        </div>

        {earningsEnabled && hub && hub.achievements.length > 0 ? (
          <div className="mt-5 pb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Badges · {hub.achievementsUnlocked}/{hub.achievements.length}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {hub.achievements.map((a) => (
                <span
                  key={a.id}
                  title={a.description}
                  className={
                    "inline-flex items-center gap-2 rounded-2xl border px-2.5 py-2 text-[11px] transition-colors " +
                    (a.unlocked
                      ? "border-lime/25 bg-lime/10 shadow-[0_4px_16px_-8px_rgba(200,245,66,0.35)]"
                      : "border-hairline/80 bg-surface/30 opacity-60")
                  }
                >
                  <AchievementBadgeIcon id={a.id} unlocked={a.unlocked} />
                  <span
                    className={
                      "min-w-0 font-medium leading-tight " +
                      (a.unlocked ? "text-foreground" : "text-ink-muted")
                    }
                  >
                    {a.title}
                  </span>
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </section>


      <div className="sticky top-[64px] z-30 mt-6 border-y border-hairline bg-background/90 backdrop-blur-xl">
        <div className="flex items-center gap-1 overflow-x-auto px-4">
          {tabs.map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={
                  "relative shrink-0 px-3 py-3 text-[13px] tracking-tight transition-colors " +
                  (active ? "text-foreground" : "text-ink-muted")
                }
              >
                {t}
                {active ? (
                  <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-orange" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        {tab === "Posts" && (
          <>
            {!uniqueId ? (
              <EmptyState text="Set up your Syncpedia ID in Settings to see your posts." />
            ) : myPosts.isLoading ? (
              <EmptyState text="Loading your posts…" />
            ) : mapped.length === 0 ? (
              <EmptyState text="You haven't posted yet. Tap the + button to ask your first question." />
            ) : (
              mapped.map((p) => <PostCard key={p.id} post={p} />)
            )}
          </>
        )}
        {tab === "Replies" && (
          <div className="px-5 py-6">
            <SocialEmptyState
              icon={<FileText strokeWidth={1.75} className="h-6 w-6" />}
              title="Replies coming soon"
              body="Your answers across communities will show up here."
            />
          </div>
        )}
        {tab === "Bookmarks" && (
          bookmarked.length === 0 ? (
            <div className="px-5 py-6">
              <SocialEmptyState
                icon={<Bookmark strokeWidth={1.75} className="h-6 w-6" />}
                title="No bookmarks yet"
                body="Save posts from the feed to find them here."
              />
            </div>
          ) : (
            bookmarked.map((p) => <PostCard key={`saved-${p.id}`} post={p} variant="question" />)
          )
        )}
        {tab === "Communities" && (
          <div className="px-5 py-6">
            {joinedSlugs.length === 0 ? (
              <SocialEmptyState
                icon={<Users strokeWidth={1.75} className="h-6 w-6" />}
                title="No communities joined"
                body="Join a community to see it listed on your profile."
                action={
                  <Link
                    to="/communities"
                    className="inline-flex items-center justify-center rounded-full bg-orange px-4 py-2 text-[13px] font-semibold text-white"
                  >
                    Browse communities
                  </Link>
                }
              />
            ) : (
              <ul className="space-y-2">
                {joinedSlugs.map((slug) => {
                  const c = displayCommunityForSlug(slug);
                  return (
                    <li key={slug}>
                      <Link
                        to="/c/$slug"
                        params={{ slug }}
                        className="flex items-center justify-between rounded-xl border border-hairline bg-surface px-4 py-3 text-[14px] font-medium active:scale-[0.99]"
                      >
                        <span className="truncate">{c.name}</span>
                        <span className="text-[12px] text-ink-muted">c/{slug}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </MobileShell>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink-muted">
        <FileText strokeWidth={1.5} className="h-5 w-5" />
      </span>
      <p className="max-w-[260px] text-[13px] text-ink-muted">{text}</p>
    </div>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div className="flex items-baseline gap-1">
      <span className="text-[13px] font-semibold tabular-nums text-[#243447] sm:text-[14px]">{n}</span>
      <span className="text-[10px] text-[#5b6678] sm:text-[11px]">{l}</span>
    </div>
  );
}