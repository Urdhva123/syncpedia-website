import { Link } from "@tanstack/react-router";
import { ArrowUp, ArrowDown, MessageCircle, Bookmark, Share2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { KIND_BUCKET, KIND_LABEL, type Post } from "@/lib/feed-data";
import { displayCommunityForSlug, type DisplayCommunity } from "@/lib/community-display";
import { CommunityIcon } from "@/components/community-icon";
import { UserAvatar } from "@/lib/identity";
import { useDensity } from "@/lib/density";
import { getMyVotes, votePost } from "@/lib/questions.functions";
import { useSaved } from "@/lib/saved";
import { getOrCreateDeviceKey } from "@/lib/session";
import { postSharePath, shareUrl } from "@/lib/share";
import { nextVoteValue, likeCountDelta, dislikeCountDelta } from "@/lib/vote";
import { ProfileLink } from "@/components/profile-link";

export function PostCard({
  post,
  community: communityProp,
  variant = "default",
}: {
  post: Post;
  community?: DisplayCommunity;
  /** Questions feed — highlight who asked. */
  variant?: "default" | "question";
}) {
  const community = communityProp ?? displayCommunityForSlug(post.communitySlug);
  const questionFeed = variant === "question";
  const { density } = useDensity();
  const compact = density === "compact";
  const bucket = KIND_BUCKET[post.kind];
  const kindLabel = KIND_LABEL[post.kind];
  const vote = useServerFn(votePost);
  const fetchMyVotes = useServerFn(getMyVotes);
  const qc = useQueryClient();
  const [myVote, setMyVote] = useState<number>(() => {
    try {
      const raw = localStorage.getItem("syncpedia_my_votes");
      const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
      const v = Number(map[post.id] ?? 0);
      return v === 1 || v === -1 ? v : 0;
    } catch {
      return 0;
    }
  });
  const [votes, setVotes] = useState<number>(post.votes);
  const [dislikes, setDislikes] = useState<number>(Number(post.dislikes ?? 0));
  const votingRef = useRef(false);

  useEffect(() => {
    setVotes(post.votes);
    setDislikes(Number(post.dislikes ?? 0));
  }, [post.id, post.votes, post.dislikes]);

  useEffect(() => {
    let alive = true;
    const deviceKey = getOrCreateDeviceKey();
    if (!deviceKey) return;
    void fetchMyVotes({ data: { deviceKey, postIds: [post.id] } })
      .then((map) => {
        if (!alive) return;
        const v = Number(map[post.id] ?? 0);
        setMyVote(v === 1 || v === -1 ? v : 0);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [post.id, fetchMyVotes]);

  async function cast(clicked: 1 | -1) {
    if (votingRef.current) return;
    const deviceKey = getOrCreateDeviceKey();
    if (!deviceKey) return;
    const oldMine = myVote;
    const next = nextVoteValue(oldMine, clicked);
    const baseLikes = votes;
    const baseDislikes = dislikes;
    const likesDelta = likeCountDelta(oldMine, next);
    const dislikesDelta = dislikeCountDelta(oldMine, next);
    votingRef.current = true;
    setMyVote(next);
    if (likesDelta !== 0) setVotes(Math.max(0, baseLikes + likesDelta));
    if (dislikesDelta !== 0) setDislikes(Math.max(0, baseDislikes + dislikesDelta));
    try {
      const res = await vote({ data: { postId: post.id, deviceKey, value: next } });
      setMyVote(res.value);
      setVotes(Math.max(0, res.votes));
      setDislikes(Math.max(0, Number(res.dislikes ?? baseDislikes + dislikesDelta)));
      try {
        const raw = localStorage.getItem("syncpedia_my_votes");
        const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
        if (res.value === 0) delete map[post.id];
        else map[post.id] = res.value;
        localStorage.setItem("syncpedia_my_votes", JSON.stringify(map));
      } catch {}
      qc.invalidateQueries({ queryKey: ["my-posts"] });
    } catch {
      setMyVote(oldMine);
      setVotes(baseLikes);
      setDislikes(baseDislikes);
    } finally {
      votingRef.current = false;
    }
  }

  return (
    <article
      className={
        "relative overflow-hidden rounded-[20px] border border-hairline bg-surface shadow-[0_10px_28px_-18px_rgba(0,0,0,0.55)] active:scale-[0.998] " +
        (compact ? "px-4 pb-2.5 pt-3" : "px-5 pb-4 pt-5")
      }
    >
      <header className={"flex items-start " + (compact ? "gap-2" : "gap-2.5")}>
        {questionFeed ? (
          <>
            <ProfileLink uniqueId={post.unique_id || post.author} className="shrink-0">
              <UserAvatar
                uniqueId={post.unique_id || post.author}
                label={post.initials || undefined}
                lite
                className={compact ? "h-8 w-8" : "h-9 w-9"}
              />
            </ProfileLink>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <ProfileLink
                  uniqueId={post.unique_id || post.author}
                  className="text-[14px] font-semibold tracking-tight text-foreground hover:underline"
                >
                  {post.unique_id}
                </ProfileLink>
                <span className="text-[11px] text-ink-muted">·</span>
                <span className="text-[11px] font-medium text-ink-muted">{post.role}</span>
                <span className="text-[11px] text-ink-muted">·</span>
                <span className="text-[11px] text-ink-muted">{post.time}</span>
              </div>
              <Link
                to="/c/$slug"
                params={{ slug: post.communitySlug }}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted"
              >
                <CommunityIcon
                  icon={community.icon}
                  tint={community.tint}
                  imageUrl={community.image_url}
                  size="xs"
                  strokeWidth={1.75}
                />
                c/{community.slug}
              </Link>
            </div>
          </>
        ) : (
          <>
            <Link to="/c/$slug" params={{ slug: post.communitySlug }} className="shrink-0">
              <CommunityIcon
                icon={community.icon}
                tint={community.tint}
                imageUrl={community.image_url}
                size={compact ? "sm" : "md"}
                strokeWidth={1.75}
              />
            </Link>
            <span className="min-w-0 flex-1 leading-tight">
              <Link
                to="/c/$slug"
                params={{ slug: post.communitySlug }}
                className="truncate text-[13px] font-semibold tracking-tight text-foreground"
              >
                c/{community.slug}
              </Link>
              <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-ink-muted">
                <ProfileLink uniqueId={post.unique_id || post.author} className="inline-flex shrink-0">
                  <UserAvatar uniqueId={post.unique_id || post.author} lite className="h-4 w-4 shrink-0" />
                </ProfileLink>
                <ProfileLink
                  uniqueId={post.unique_id || post.author}
                  className="truncate font-medium text-foreground/80 hover:underline"
                >
                  {post.unique_id}
                </ProfileLink>
                <span>·</span>
                <span>{post.time}</span>
              </span>
            </span>
          </>
        )}
        <span
          className={
            "shrink-0 rounded-full px-2 py-1 text-[10px] uppercase tracking-[0.12em] " +
            (bucket === "signal"
              ? "bg-foreground/[0.06] text-foreground"
              : bucket === "light"
                ? "bg-orange/10 text-orange"
                : "bg-surface text-ink-muted")
          }
        >
          {kindLabel}
        </span>
      </header>

      <Link to="/p/$id" params={{ id: post.id }} className={compact ? "mt-2 block" : "mt-3 block"}>
        <h3
          className={
            "font-semibold tracking-tight text-foreground " +
            (compact
              ? "text-[15px] leading-[1.3] line-clamp-2"
              : "text-[18px] leading-[1.25]")
          }
        >
          {post.title}
        </h3>
        {compact ? null : (
          <p className="mt-2 line-clamp-3 text-[14px] leading-[1.55] text-ink-muted">
            {post.body}
          </p>
        )}
      </Link>

      <footer className={"flex items-center text-[12px] text-ink-muted " + (compact ? "mt-2" : "mt-4")}>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void cast(1);
          }}
          aria-label="Like"
          aria-pressed={myVote === 1}
          className={
            "inline-flex items-center gap-1.5 rounded-full active:scale-95 " +
            (myVote === 1 ? "bg-orange/15 text-orange ring-1 ring-orange/25 " : "bg-surface/[0.06] ") +
            (compact ? "px-2.5 py-1" : "px-3 py-1.5")
          }
        >
          <ArrowUp strokeWidth={2} className="h-[14px] w-[14px]" fill={myVote === 1 ? "currentColor" : "none"} />
          <span
            className={
              "text-[12px] font-medium tabular-nums " +
              (myVote === 1 ? "text-orange" : "text-foreground")
            }
          >
            {votes}
          </span>
        </button>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void cast(-1);
          }}
          aria-label="Dislike"
          aria-pressed={myVote === -1}
          className={
            "ml-1.5 inline-flex items-center gap-1.5 rounded-full active:scale-95 " +
            (myVote === -1
              ? "bg-[#4f7cff]/15 text-[#4f7cff] ring-1 ring-[#4f7cff]/25 "
              : "bg-surface/[0.06] text-ink-muted ") +
            (compact ? "px-2.5 py-1" : "px-3 py-1.5")
          }
        >
          <ArrowDown strokeWidth={2} className="h-[14px] w-[14px]" fill={myVote === -1 ? "currentColor" : "none"} />
          <span
            className={
              "text-[12px] font-medium tabular-nums " +
              (myVote === -1 ? "text-[#4f7cff]" : "text-foreground")
            }
          >
            {dislikes}
          </span>
        </button>
        <Link
          to="/p/$id"
          params={{ id: post.id }}
          className={
            "ml-1.5 inline-flex items-center gap-1.5 rounded-full bg-surface/[0.06] " +
            (compact ? "px-2.5 py-1" : "px-3 py-1.5")
          }
        >
          <MessageCircle strokeWidth={1.75} className="h-[14px] w-[14px]" />
          <span className="text-[12px] font-medium text-foreground">{formatNumber(post.comments)}</span>
        </Link>
        {compact ? (
          <span className="ml-auto text-[11px] text-ink-muted">{post.time}</span>
        ) : (
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              aria-label="Share"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                void shareUrl({
                  title: post.title,
                  text: post.title,
                  url: postSharePath(post.id),
                });
              }}
              className="grid h-8 w-8 place-items-center rounded-full text-ink-muted active:bg-surface"
            >
              <Share2 strokeWidth={1.75} className="h-[14px] w-[14px]" />
            </button>
            <BookmarkButton postId={post.id} />
          </div>
        )}
      </footer>
    </article>
  );
}

function BookmarkButton({ postId }: { postId: string }) {
  const { saved, toggle } = useSaved(postId);
  return (
    <button
      aria-label={saved ? "Unsave" : "Save"}
      aria-pressed={saved}
      onClick={toggle}
      className={
        "grid h-8 w-8 place-items-center rounded-full active:bg-surface " +
        (saved ? "text-orange" : "text-ink-muted")
      }
    >
      <Bookmark strokeWidth={1.75} className="h-[14px] w-[14px]" fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

function formatNumber(n: number) {
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}
