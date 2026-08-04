import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, MessageCircle, UserPlus, Check, Clock, Ban } from "lucide-react";
import { useMemo, useState } from "react";
import { UserAvatar, useIdentity } from "@/lib/identity";
import { getOrCreateDeviceKey, readDeviceKey } from "@/lib/session";
import {
  getFollowState,
  sendFollowRequest,
  respondFollowRequest,
  openOrCreateThread,
} from "@/lib/social.functions";
import { blockUser, isBlocked, unblockUser } from "@/lib/blocked";
import { MobileShell, MobileHeader } from "@/components/mobile-shell";
import {
  SocialForestButton,
  SocialMesh,
  SocialPrimaryButton,
  SocialProfileHero,
} from "@/components/social-ui";

export const Route = createFileRoute("/u/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.id} — Syncpedia` },
      {
        name: "description",
        content: `${params.id} on Syncpedia — follow to connect and chat.`,
      },
    ],
  }),
  component: UserProfileRoute,
});

function UserProfileRoute() {
  const { id: rawId } = Route.useParams();
  const id = decodeURIComponent(rawId).trim();
  const { uniqueId } = useIdentity();
  const me = uniqueId ?? "";
  const deviceKey = useMemo(() => readDeviceKey() || getOrCreateDeviceKey(), []);
  const navigate = useNavigate();
  const router = useRouter();
  const isSelf = !!me && me === id;
  const fFollowState = useServerFn(getFollowState);
  const fFollow = useServerFn(sendFollowRequest);
  const fRespond = useServerFn(respondFollowRequest);
  const fThread = useServerFn(openOrCreateThread);
  const [followError, setFollowError] = useState<string | null>(null);

  const state = useQuery({
    queryKey: ["follow-state", me, id],
    queryFn: () => fFollowState({ data: { deviceKey, meId: me, otherId: id } }),
    enabled: !!me && !!deviceKey && !isSelf && !!id,
    refetchInterval: 15_000,
  });

  const follow = useMutation({
    mutationFn: () => fFollow({ data: { deviceKey, requesterId: me, targetId: id } }),
    onSuccess: () => {
      setFollowError(null);
      void state.refetch();
    },
    onError: (e) => {
      setFollowError(e instanceof Error ? e.message : "Could not send follow request");
    },
  });

  const acceptIncoming = useMutation({
    mutationFn: () =>
      fRespond({ data: { deviceKey, meId: me, requesterId: id, accept: true } }),
    onSuccess: () => {
      setFollowError(null);
      void state.refetch();
    },
    onError: (e) =>
      setFollowError(e instanceof Error ? e.message : "Could not accept"),
  });

  async function message() {
    try {
      const { threadId } = await fThread({ data: { deviceKey, meId: me, otherId: id } });
      navigate({ to: "/messages/$threadId", params: { threadId } });
    } catch (e) {
      setFollowError((e as Error).message);
    }
  }

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.history.back();
      return;
    }
    navigate({ to: "/" });
  }

  const s = state.data?.state ?? "none";
  const [blocked, setBlocked] = useState(() => isBlocked(id));

  function toggleBlock() {
    if (blocked) {
      unblockUser(id);
      setBlocked(false);
    } else {
      blockUser(id);
      setBlocked(true);
    }
  }

  const actions = isSelf ? (
    <Link
      to="/profile"
      className="inline-flex items-center justify-center rounded-full bg-surface px-4 py-2 text-[13px] font-semibold text-foreground ring-1 ring-hairline"
    >
      Your profile
    </Link>
  ) : !me ? (
    <Link
      to="/profile"
      className="inline-flex items-center gap-1.5 rounded-full bg-orange px-4 py-2 text-[13px] font-semibold text-white shadow-[0_6px_20px_-6px_rgba(255,106,19,0.5)]"
    >
      <UserPlus className="h-4 w-4" />
      Sign in to follow
    </Link>
  ) : (
    <>
      {s === "mutual" ? (
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/10 px-4 py-2 text-[13px] font-semibold text-forest ring-1 ring-forest/15">
            <Check className="h-4 w-4" strokeWidth={2.5} />
            Connected
          </span>
          <SocialForestButton onClick={() => void message()}>
            <MessageCircle className="h-4 w-4" />
            Message
          </SocialForestButton>
        </>
      ) : s === "following" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-[13px] font-medium text-ink-muted">
          <Check className="h-4 w-4" />
          Following
        </span>
      ) : s === "pending_out" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-[13px] font-medium text-ink-muted">
          <Clock className="h-4 w-4" />
          Request sent
        </span>
      ) : s === "pending_in" ? (
        <SocialPrimaryButton
          onClick={() => acceptIncoming.mutate()}
          disabled={acceptIncoming.isPending}
          className="bg-orange text-white shadow-[0_6px_20px_-6px_rgba(255,106,19,0.5)]"
        >
          <UserPlus className="h-4 w-4" />
          {acceptIncoming.isPending ? "Accepting…" : "Accept their request"}
        </SocialPrimaryButton>
      ) : (
        <SocialPrimaryButton
          onClick={() => follow.mutate()}
          disabled={!deviceKey || follow.isPending}
        >
          <UserPlus className="h-4 w-4" />
          {follow.isPending ? "Sending…" : "Follow"}
        </SocialPrimaryButton>
      )}
      <button
        type="button"
        onClick={toggleBlock}
        className={
          "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium ring-1 " +
          (blocked
            ? "bg-orange/10 text-orange ring-orange/20"
            : "bg-surface text-ink-muted ring-hairline")
        }
      >
        <Ban className="h-4 w-4" />
        {blocked ? "Unblock" : "Block"}
      </button>
    </>
  );

  return (
    <MobileShell>
      <SocialMesh>
        <MobileHeader
          title={id || "Member"}
          subtitle="Tap Follow to connect"
          className="border-b-0 bg-transparent"
          left={
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className="grid h-9 w-9 place-items-center rounded-full bg-background/80 shadow-sm ring-1 ring-hairline active:scale-95"
            >
              <ChevronLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
            </button>
          }
        />
      </SocialMesh>

      <div className="px-5 pt-2 pb-8">
        <SocialProfileHero
          avatar={
            <div className="relative">
              <UserAvatar
                uniqueId={id}
                className="h-[72px] w-[72px] ring-[3px] ring-background shadow-lg"
              />
              <span className="social-online-dot absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-background bg-success" />
            </div>
          }
          name={id}
          meta={
            isSelf
              ? "This is you"
              : "Student on Syncpedia · mutual follow unlocks chat"
          }
          actions={actions}
          footer="Keep it friendly — text only, built for students. Follow back to join their circle."
        />
        {followError ? (
          <p className="mt-3 rounded-xl border border-orange/30 bg-orange/10 px-3 py-2 text-center text-[13px] text-orange">
            {followError}
          </p>
        ) : null}
        {!isSelf && me ? (
          <p className="mt-4 text-center text-[12px] leading-relaxed text-ink-muted">
            Tap <span className="font-semibold text-foreground">Follow</span>. When they follow
            back, you can message each other. Their questions also show on Home → Following.
          </p>
        ) : null}
      </div>
    </MobileShell>
  );
}
