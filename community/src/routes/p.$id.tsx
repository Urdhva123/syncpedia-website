import { useMemo, useState, useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  ArrowBigUp,
  ArrowBigDown,
  MessageCircle,
  Share2,
  Bookmark,
  BadgeCheck,
  Send,
  Loader2,
  Trash2,
} from "lucide-react";
import { MobileShell } from "@/components/mobile-shell";
import { CommunityIcon } from "@/components/community-icon";
import { displayCommunityForSlug } from "@/lib/community-display";
import { questionToPost, timeAgo } from "@/lib/post-display";
import { getMyVotes, getQuestionById, votePost } from "@/lib/questions.functions";
import {
  createPostComment,
  deletePostComment,
  listPostComments,
  markPostRepliesRead,
} from "@/lib/comments.functions";
import { listCommunities } from "@/lib/communities.functions";
import { UserAvatar, useResolvedUniqueId } from "@/lib/identity";
import { DEVICE_KEY, getOrCreateDeviceKey } from "@/lib/session";
import { useSaved } from "@/lib/saved";
import { shareUrl } from "@/lib/share";
import { nextVoteValue, likeCountDelta, dislikeCountDelta } from "@/lib/vote";
import type { Post } from "@/lib/feed-data";
import { ProfileLink } from "@/components/profile-link";

export const Route = createFileRoute("/p/$id")({
  component: PostPage,
});

type Reply = {
  id: string;
  unique_id: string;
  role: string;
  mentor: boolean;
  time: string;
  body: string;
  votes: number;
};

function PostPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const myUid = useResolvedUniqueId();
  const fetchQ = useServerFn(getQuestionById);
  const fetchComments = useServerFn(listPostComments);
  const fetchCommunities = useServerFn(listCommunities);
  const submitComment = useServerFn(createPostComment);
  const removeComment = useServerFn(deletePostComment);
  const markRepliesRead = useServerFn(markPostRepliesRead);
  const vote = useServerFn(votePost);
  const fetchMyVotes = useServerFn(getMyVotes);
  const { saved, toggle: toggleSaved } = useSaved(id);
  const votingRef = useRef(false);

  const postQ = useQuery({
    queryKey: ["post", id],
    queryFn: () => fetchQ({ data: { id } }),
    staleTime: 30_000,
  });

  const post: Post | null = useMemo(() => {
    if (postQ.data) return questionToPost(postQ.data);
    return null;
  }, [postQ.data]);

  const [myVote, setMyVote] = useState(0);
  const [votes, setVotes] = useState<number | null>(null);
  const [dislikes, setDislikes] = useState<number | null>(null);

  useEffect(() => {
    setVotes(null);
    setDislikes(null);
    setMyVote(0);
    votingRef.current = false;
  }, [id]);

  useEffect(() => {
    if (post && votes === null) setVotes(Number(post.votes) || 0);
    if (post && dislikes === null) setDislikes(Number(post.dislikes ?? 0));
  }, [post, votes, dislikes]);

  // Clear bell badge for replies when the post author opens their post
  useEffect(() => {
    if (!post || !myUid || post.unique_id !== myUid || !id) return;
    const deviceKey = getOrCreateDeviceKey();
    if (!deviceKey) return;
    void markRepliesRead({ data: { deviceKey, postId: id, meId: myUid } })
      .then(() => {
        void qc.invalidateQueries({ queryKey: ["inbox-badge"] });
        void qc.invalidateQueries({ queryKey: ["unread-post-replies"] });
      })
      .catch(() => {});
  }, [post, myUid, id, markRepliesRead, qc]);

  // Authoritative vote from DB (not localStorage alone) — fixes score jumps.
  useEffect(() => {
    let alive = true;
    const deviceKey = getOrCreateDeviceKey();
    if (!deviceKey || !id) return;
    void fetchMyVotes({ data: { deviceKey, postIds: [id] } })
      .then((map) => {
        if (!alive) return;
        const v = Number(map[id] ?? 0);
        setMyVote(v === 1 || v === -1 ? v : 0);
        try {
          const raw = localStorage.getItem("syncpedia_my_votes");
          const stored = raw ? (JSON.parse(raw) as Record<string, number>) : {};
          if (v === 0) delete stored[id];
          else stored[id] = v;
          localStorage.setItem("syncpedia_my_votes", JSON.stringify(stored));
        } catch {
          /* ignore */
        }
      })
      .catch(() => {
        /* keep previous */
      });
    return () => {
      alive = false;
    };
  }, [id, fetchMyVotes]);

  const displayVotes = votes ?? post?.votes ?? 0;
  const displayDislikes = dislikes ?? post?.dislikes ?? 0;

  const comQ = useQuery({
    queryKey: ["public", "communities"],
    queryFn: () => fetchCommunities(),
    staleTime: 60_000,
  });

  const community = useMemo(() => {
    const slug = post?.communitySlug ?? "";
    const dbRow = (comQ.data ?? []).find((c) => c.slug === slug && c.status === "approved");
    return displayCommunityForSlug(slug, dbRow);
  }, [post?.communitySlug, comQ.data]);

  const isDbPost = !!postQ.data;

  const commentsQ = useQuery({
    queryKey: ["post-comments", id],
    queryFn: () => fetchComments({ data: { postId: id } }),
    enabled: isDbPost,
    staleTime: 30_000,
  });

  const [replyText, setReplyText] = useState("");
  const [shareHint, setShareHint] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const messages: Reply[] = useMemo(() => {
    return (commentsQ.data ?? []).map((c) => ({
      id: c.id,
      unique_id: c.unique_id,
      role: c.role_label,
      mentor: c.mentor,
      time: timeAgo(c.created_at),
      body: c.body,
      votes: c.votes,
    }));
  }, [commentsQ.data]);

  async function cast(clicked: 1 | -1) {
    if (!isDbPost || votingRef.current) return;
    const deviceKey = getOrCreateDeviceKey();
    if (!deviceKey) return;
    const oldMine = myVote;
    const next = nextVoteValue(oldMine, clicked);
    const baseLikes = votes ?? post?.votes ?? 0;
    const baseDislikes = dislikes ?? post?.dislikes ?? 0;
    const likesDelta = likeCountDelta(oldMine, next);
    const dislikesDelta = dislikeCountDelta(oldMine, next);
    votingRef.current = true;
    setMyVote(next);
    if (likesDelta !== 0) setVotes(Math.max(0, baseLikes + likesDelta));
    if (dislikesDelta !== 0) setDislikes(Math.max(0, baseDislikes + dislikesDelta));
    try {
      const res = await vote({ data: { postId: id, deviceKey, value: next } });
      setMyVote(res.value);
      const nextLikes = Math.max(0, res.votes);
      const nextDislikes = Math.max(0, Number(res.dislikes ?? baseDislikes + dislikesDelta));
      setVotes(nextLikes);
      setDislikes(nextDislikes);
      qc.setQueryData(["post", id], (old: Record<string, unknown> | undefined) =>
        old ? { ...old, votes: nextLikes, dislikes: nextDislikes } : old,
      );
      try {
        const raw = localStorage.getItem("syncpedia_my_votes");
        const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
        if (res.value === 0) delete map[id];
        else map[id] = res.value;
        localStorage.setItem("syncpedia_my_votes", JSON.stringify(map));
      } catch {
        /* ignore */
      }
      void qc.invalidateQueries({ queryKey: ["feed", "new"] });
    } catch {
      setMyVote(oldMine);
      setVotes(baseLikes);
      setDislikes(baseDislikes);
    } finally {
      votingRef.current = false;
    }
  }

  async function onShare() {
    const result = await shareUrl({
      title: post?.title ?? "Syncpedia",
      text: post?.title,
      url: window.location.href,
    });
    if (result === "copied") {
      setShareHint("Link copied");
      window.setTimeout(() => setShareHint(null), 2000);
    }
  }

  if (postQ.isLoading) {
    return (
      <MobileShell>
        <div className="grid min-h-[40vh] place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
        </div>
      </MobileShell>
    );
  }

  if (!post) {
    return (
      <MobileShell>
        <div className="px-6 pt-20 text-center text-ink-muted">Post not found.</div>
      </MobileShell>
    );
  }

  const canSend = replyText.trim().length > 0;
  // Never drop the badge when comments query settles (post.comments → messages.length flicker).
  const replyCount = Math.max(post.comments, messages.length);

  async function sendReply() {
    const text = replyText.trim();
    if (!text || !isDbPost) return;
    const deviceKey = localStorage.getItem(DEVICE_KEY) ?? getOrCreateDeviceKey();
    if (!deviceKey) return;
    try {
      await submitComment({ data: { deviceKey, postId: id, body: text } });
      setReplyText("");
      void qc.invalidateQueries({ queryKey: ["post-comments", id] });
      void qc.invalidateQueries({ queryKey: ["feed", "new"] });
      qc.setQueryData(["post", id], (old: Record<string, unknown> | undefined) =>
        old && typeof old.comments === "number"
          ? { ...old, comments: old.comments + 1 }
          : old,
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not reply");
    }
  }

  async function onDeleteComment(commentId: string) {
    if (!isDbPost || deletingId) return;
    const ok = window.confirm("Delete this reply?");
    if (!ok) return;
    const deviceKey = localStorage.getItem(DEVICE_KEY) ?? getOrCreateDeviceKey();
    if (!deviceKey) return;
    setDeletingId(commentId);
    try {
      await removeComment({ data: { deviceKey, commentId } });
      void qc.invalidateQueries({ queryKey: ["post-comments", id] });
      void qc.invalidateQueries({ queryKey: ["feed", "new"] });
      qc.setQueryData(["post", id], (old: Record<string, unknown> | undefined) =>
        old && typeof old.comments === "number"
          ? { ...old, comments: Math.max(0, old.comments - 1) }
          : old,
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not delete");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <MobileShell immersive>
      <header className="sticky top-0 z-40 border-b border-hairline bg-background/85 backdrop-blur-xl">
        <div className="flex items-center gap-2 px-4 pb-3 pt-[max(env(safe-area-inset-top),14px)]">
          <button
            type="button"
            aria-label="Back"
            onClick={() => history.back()}
            className="grid h-9 w-9 place-items-center rounded-full bg-surface"
          >
            <ArrowLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
          </button>
          <Link
            to="/c/$slug"
            params={{ slug: community.slug }}
            className="flex items-center gap-2 truncate"
          >
            <CommunityIcon
              icon={community.icon}
              tint={community.tint}
              imageUrl={community.image_url}
              size="sm"
              strokeWidth={1.75}
            />
            <span className="truncate text-[14px] font-semibold tracking-tight">
              c/{community.slug}
            </span>
          </Link>
        </div>
      </header>

      <article className="border-b-[6px] border-surface px-5 py-5">
        <div className="flex items-center gap-2 text-[12px] text-ink-muted">
          <ProfileLink uniqueId={post.unique_id || post.author} className="shrink-0">
            <UserAvatar uniqueId={post.unique_id || post.author} className="h-7 w-7 shrink-0" />
          </ProfileLink>
          <ProfileLink
            uniqueId={post.unique_id || post.author}
            className="font-medium text-foreground hover:underline"
          >
            {post.unique_id}
          </ProfileLink>
          {post.mentor ? <BadgeCheck strokeWidth={2} className="h-3.5 w-3.5 text-forest" /> : null}
          <span>·</span>
          <span>{post.role}</span>
          <span>·</span>
          <span>{post.time}</span>
        </div>
        <h1 className="mt-3 text-[22px] font-semibold leading-[1.25] tracking-tight text-foreground">
          {post.title}
        </h1>
        <p className="mt-3 text-[15px] leading-[1.6] text-foreground">{post.body}</p>

        <div className="mt-5 flex items-center gap-1.5 text-[12px] text-ink-muted">
          <button
            type="button"
            aria-label="Like"
            aria-pressed={myVote === 1}
            onClick={() => void cast(1)}
            className={
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3 " +
              (myVote === 1 ? "bg-orange/15 text-orange" : "bg-surface text-ink-muted")
            }
          >
            <ArrowBigUp
              strokeWidth={myVote === 1 ? 2.25 : 1.75}
              className="h-[18px] w-[18px]"
              fill={myVote === 1 ? "currentColor" : "none"}
            />
            <span className="text-[12px] font-semibold tabular-nums text-foreground">{displayVotes}</span>
          </button>
          <button
            type="button"
            aria-label="Dislike"
            aria-pressed={myVote === -1}
            onClick={() => void cast(-1)}
            className={
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3 " +
              (myVote === -1 ? "bg-[#4f7cff]/15 text-[#4f7cff]" : "bg-surface text-ink-muted")
            }
          >
            <ArrowBigDown
              strokeWidth={myVote === -1 ? 2.25 : 1.75}
              className="h-[18px] w-[18px]"
              fill={myVote === -1 ? "currentColor" : "none"}
            />
            <span className="text-[12px] font-semibold tabular-nums text-foreground">{displayDislikes}</span>
          </button>
          <button
            type="button"
            className="inline-flex h-9 min-w-[3.25rem] items-center justify-center gap-1.5 rounded-full bg-surface px-3"
          >
            <MessageCircle strokeWidth={1.75} className="h-[15px] w-[15px] shrink-0" />
            <span className="inline-block w-[2ch] text-center tabular-nums text-foreground">
              {replyCount}
            </span>
          </button>
          <button
            type="button"
            aria-label="Share"
            onClick={() => void onShare()}
            className="ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface"
          >
            <Share2 strokeWidth={1.75} className="h-[15px] w-[15px]" />
          </button>
          <button
            type="button"
            aria-label={saved ? "Unsave" : "Save"}
            aria-pressed={saved}
            onClick={toggleSaved}
            className={
              "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface " +
              (saved ? "text-orange" : "")
            }
          >
            <Bookmark
              strokeWidth={1.75}
              className="h-[15px] w-[15px]"
              fill={saved ? "currentColor" : "none"}
            />
          </button>
        </div>
        <p className="mt-2 min-h-[1rem] text-center text-[12px] text-ink-muted">
          {shareHint ?? "\u00a0"}
        </p>
      </article>

      <div className="px-5 pb-28 pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-medium text-foreground">{replyCount} replies</h2>
        </div>
        {commentsQ.isLoading && isDbPost ? (
          <div className="mt-6 grid min-h-[72px] place-items-center">
            <Loader2 className="h-5 w-5 animate-spin text-ink-muted" />
          </div>
        ) : (
          <ul className="mt-4 min-h-[72px] space-y-4">
            {messages.map((r) => {
              const mine =
                !!myUid &&
                r.unique_id.trim().toUpperCase() === myUid.trim().toUpperCase();
              return (
                <ChatBubble
                  key={r.id}
                  reply={r}
                  isMe={mine}
                  deleting={deletingId === r.id}
                  onDelete={mine ? () => void onDeleteComment(r.id) : undefined}
                />
              );
            })}
          </ul>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-7xl max-sm:max-w-[430px] border-t border-hairline bg-background/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-2 backdrop-blur-xl">
        <div className="flex items-center gap-2 rounded-2xl border border-hairline bg-surface/50 px-4 py-2">
          <input
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canSend) void sendReply();
            }}
            placeholder="Add a reply…"
            className="h-9 flex-1 bg-transparent text-[14px] placeholder:text-ink-muted focus:outline-none"
          />
          {canSend ? (
            <button
              type="button"
              aria-label="Send"
              onClick={() => void sendReply()}
              className="grid h-9 w-9 place-items-center rounded-full bg-forest text-white"
            >
              <Send strokeWidth={2} className="h-[16px] w-[16px]" />
            </button>
          ) : null}
        </div>
      </div>
    </MobileShell>
  );
}

function ChatBubble({
  reply,
  isMe,
  onDelete,
  deleting,
}: {
  reply: Reply;
  isMe: boolean;
  onDelete?: () => void;
  deleting?: boolean;
}) {
  return (
    <li>
      <div className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
        <ProfileLink uniqueId={reply.unique_id} className="shrink-0">
          <UserAvatar uniqueId={reply.unique_id} className="h-7 w-7 shrink-0" />
        </ProfileLink>
        <div className="min-w-0 max-w-[80%]">
          <div
            className={`mb-1 flex flex-wrap items-center gap-1.5 px-1 text-[11px] text-ink-muted ${isMe ? "justify-end" : ""}`}
          >
            <ProfileLink uniqueId={reply.unique_id} className="font-medium text-foreground hover:underline">
              {reply.unique_id}
            </ProfileLink>
            {reply.mentor ? <BadgeCheck strokeWidth={2.25} className="h-3 w-3 text-forest" /> : null}
            <span>·</span>
            <span>{reply.time}</span>
          </div>
          <div
            className={`rounded-[18px] px-3.5 py-2.5 text-[14px] leading-[1.5] ${
              isMe
                ? "rounded-br-[6px] bg-primary text-primary-foreground"
                : "rounded-bl-[6px] bg-surface text-foreground"
            }`}
          >
            {reply.body}
          </div>
          {onDelete ? (
            <div className={`mt-1.5 flex ${isMe ? "justify-end" : "justify-start"}`}>
              <button
                type="button"
                disabled={deleting}
                onClick={onDelete}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-destructive ring-1 ring-destructive/30 active:scale-95 disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Trash2 strokeWidth={2} className="h-3 w-3" />
                )}
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}
