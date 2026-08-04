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
import { SocialCard, SocialEmptyState, SocialMesh } from "@/components/social-ui";
import { listJoinedCommunities } from "@/lib/community-join";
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
      setShareHint(`Invite shared — you both get +${REFERRAL_BONUS_COINS} coins when they join`);
    } else if (result === "copied") {
      setShareHint("Invite link copied — send it to friends");
    } else {
      try {
        await navigator.clipboard.writeText(`${id}\n${url}`);
        setShareHint("Invite link copied");
      } catch {
        setShareHint(`Your invite ID: ${id}`);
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
  const [joinedSlugs, setJoinedSlugs] = useState<string[]>([]);
  useEffect(() => {
    setJoinedSlugs(listJoinedCommunities());
  }, [tab]);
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
        <SocialCard className="social-profile-banner p-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            <IdentityAvatar
              uniqueId={identity.uniqueId}
              icon={identity.icon}
              color={identity.color}
              className="h-[72px] w-[72px] text-[32px] ring-[3px] ring-background shadow-md"
            />
            <span className="social-online-dot absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-background bg-success" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[18px] font-semibold tracking-tight text-foreground">
                {profileName}
              </span>
              {earningsEnabled && hub ? <LevelBadge level={hub.level} size="sm" showTitle /> : null}
              <BadgeCheck strokeWidth={2} className="h-4 w-4 text-forest" />
            </div>
            <div className="mt-1 text-[12px] text-ink-muted">
              {identity.uniqueId ?? "SP-XXXXXX"}
              {hub ? ` · ${hub.xp.toLocaleString()} XP · ${hub.streak} day streak` : " · Joined March 2026"}
            </div>
          </div>
        </div>
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void shareMyProfile()}
            className="inline-flex items-center gap-1.5 rounded-full bg-orange px-3 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_14px_-6px_rgba(255,106,19,0.5)] active:scale-[0.97]"
          >
            <Gift strokeWidth={2} className="h-3.5 w-3.5" />
            Invite · +{REFERRAL_BONUS_COINS}
          </button>
          <button
            type="button"
            onClick={() => void copyMyId()}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-foreground ring-1 ring-hairline active:scale-[0.97]"
            aria-label="Copy Syncpedia ID"
          >
            <Copy strokeWidth={1.75} className="h-3.5 w-3.5" />
            Copy ID
          </button>
          <Link
            to="/messages"
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-foreground ring-1 ring-hairline active:scale-[0.97]"
          >
            <MessageCircle strokeWidth={1.75} className="h-3.5 w-3.5" />
            Messages
          </Link>
        </div>

        {/* Referrals — invite friends; both get +50 coins */}
        <div className="mt-3.5 rounded-2xl border border-orange/25 bg-orange/10 px-3.5 py-3">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange/20 text-orange">
              <Gift strokeWidth={2} className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-foreground">Referrals</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-ink-muted">
                Share your invite — when a friend joins with your ID, you both get +{REFERRAL_BONUS_COINS} coins.
              </p>
              {identity.uniqueId ? (
                <p className="mt-1.5 truncate font-mono text-[11px] font-medium text-orange">
                  {identity.uniqueId}
                </p>
              ) : null}
              {shareHint ? (
                <p className="mt-1.5 text-[11px] font-medium text-forest">{shareHint}</p>
              ) : null}
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void shareMyProfile()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-orange px-3 py-1.5 text-[12px] font-semibold text-white active:scale-[0.97]"
                >
                  <Share2 strokeWidth={2} className="h-3.5 w-3.5" />
                  Share invite
                </button>
                <button
                  type="button"
                  onClick={() => void copyInviteLink()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-background/80 px-3 py-1.5 text-[12px] font-semibold text-foreground ring-1 ring-hairline active:scale-[0.97]"
                >
                  <Copy strokeWidth={1.75} className="h-3.5 w-3.5" />
                  Copy link
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-around rounded-2xl bg-surface/60 px-2 py-3 text-[13px]">
          <Stat n={String(mapped.length)} l="Posts" />
          <Stat n={String(mapped.reduce((s, p) => s + p.votes, 0))} l="Merit" />
          <Stat n={String(mapped.reduce((s, p) => s + p.comments, 0))} l="Replies" />
        </div>
        </SocialCard>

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
          <div className="mt-5">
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
        {earningsEnabled ? (
          <Link to="/coins" className="mt-6 block pb-2 active:scale-[0.99] transition-transform">
            <CoinsCard
              name={profileName}
              balance={coins.balance}
              claimable={coins.claimable}
              claimableToday={coins.claimableToday}
            />
          </Link>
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
    <div className="flex items-baseline gap-1.5">
      <span className="text-[15px] font-semibold text-foreground">{n}</span>
      <span className="text-ink-muted">{l}</span>
    </div>
  );
}