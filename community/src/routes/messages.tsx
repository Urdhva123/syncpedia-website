import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Bell,
  Check,
  ChevronLeft,
  Copy,
  Gift,
  Loader2,
  MessageCircle,
  MessageSquareText,
  Search,
  Share2,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { UserAvatar, useIdentity } from "@/lib/identity";
import { useDeviceKey } from "@/lib/use-device-key";
import {
  getFollowState,
  listThreads,
  listIncomingRequests,
  lookupMemberByUniqueId,
  respondFollowRequest,
  sendFollowRequest,
} from "@/lib/social.functions";
import { listUnreadPostReplies } from "@/lib/comments.functions";
import { MobileShell, MobileHeader } from "@/components/mobile-shell";
import {
  SocialCard,
  SocialCircleStrip,
  SocialEmptyState,
  SocialFollowRequestRow,
  SocialInboxRow,
  SocialMesh,
  SocialSectionLabel,
} from "@/components/social-ui";
import { WhatsAppChat } from "@/components/whatsapp-chat";
import { pageHead } from "@/lib/seo";
import {
  enablePushNotifications,
  isPushEnabled,
} from "@/lib/push-client";
import { isValidUniqueId } from "@/lib/profile-ids";
import { inviteSharePath } from "@/lib/referral";
import { REFERRAL_BONUS_COINS } from "@/lib/coin-rewards";
import { shareUrl } from "@/lib/share";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/messages")({
  head: () =>
    pageHead({
      title: "Messages",
      description: "Chat with people who follow you back on Syncpedia.",
      path: "/messages",
      noindex: true,
    }),
  component: MessagesRoute,
});

function formatThreadTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function normalizeSearchId(raw: string): string | null {
  let id = raw.trim().toUpperCase().replace(/^@/, "").replace(/\s+/g, "");
  if (!id) return null;
  if (!id.startsWith("SP-") && /^[A-Z0-9]{4,12}$/.test(id)) id = `SP-${id}`;
  return isValidUniqueId(id) ? id : null;
}

const headerChip =
  "inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#243447] shadow-sm ring-1 ring-[rgba(70,90,140,0.14)] active:scale-[0.97]";

function MessagesRoute() {
  const { uniqueId } = useIdentity();
  const me = uniqueId ?? "";
  const { deviceKey, hydrated } = useDeviceKey();
  const queryClient = useQueryClient();
  const fThreads = useServerFn(listThreads);
  const fRequests = useServerFn(listIncomingRequests);
  const fRespond = useServerFn(respondFollowRequest);
  const fUnreadReplies = useServerFn(listUnreadPostReplies);
  const fLookup = useServerFn(lookupMemberByUniqueId);
  const fFollowState = useServerFn(getFollowState);
  const fFollow = useServerFn(sendFollowRequest);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openChat, setOpenChat] = useState<{ threadId: string; otherId: string } | null>(null);
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushHint, setPushHint] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "friend" | "referral">(null);
  const [friendQuery, setFriendQuery] = useState("");
  const [searchedId, setSearchedId] = useState<string | null>(null);
  const [friendHint, setFriendHint] = useState<string | null>(null);
  const [referralHint, setReferralHint] = useState<string | null>(null);

  useEffect(() => {
    setPushOn(isPushEnabled());
  }, []);

  async function turnOnPush() {
    if (pushBusy || !me) return;
    setPushBusy(true);
    setPushHint(null);
    try {
      const res = await enablePushNotifications(me);
      if (res.ok) {
        setPushOn(true);
        setPushHint("Notifications on — you’ll get alerts for new messages");
      } else if (res.reason === "denied") {
        setPushHint("Notifications blocked — allow them in browser settings");
      } else if (res.reason === "no-vapid") {
        setPushHint("Notifications not configured yet — try again later");
      } else {
        setPushHint("Could not enable notifications on this device");
      }
    } finally {
      setPushBusy(false);
      window.setTimeout(() => setPushHint(null), 3500);
    }
  }

  function openFriendSheet() {
    setFriendQuery("");
    setSearchedId(null);
    setFriendHint(null);
    setSheet("friend");
  }

  function openReferralSheet() {
    setReferralHint(null);
    setSheet("referral");
  }

  const lookup = useQuery({
    queryKey: ["lookup-member", searchedId, deviceKey],
    queryFn: () => fLookup({ data: { deviceKey, uniqueId: searchedId! } }),
    enabled: sheet === "friend" && !!searchedId && !!deviceKey,
  });

  const foundId = lookup.data?.found ? lookup.data.uniqueId : null;

  const followState = useQuery({
    queryKey: ["follow-state", me, foundId],
    queryFn: () => fFollowState({ data: { deviceKey, meId: me, otherId: foundId! } }),
    enabled: sheet === "friend" && !!foundId && !!me && !!deviceKey && foundId !== me,
  });

  const sendFriend = useMutation({
    mutationFn: (targetId: string) =>
      fFollow({ data: { deviceKey, requesterId: me, targetId } }),
    onSuccess: async () => {
      setFriendHint("Request sent — they need to accept before you can chat");
      await followState.refetch();
    },
    onError: (e) => {
      setFriendHint(e instanceof Error ? e.message : "Could not send request");
    },
  });

  const acceptFound = useMutation({
    mutationFn: (requesterId: string) =>
      fRespond({ data: { deviceKey, meId: me, requesterId, accept: true } }),
    onSuccess: async () => {
      setFriendHint("You're connected — you can message them now");
      await Promise.all([
        followState.refetch(),
        queryClient.invalidateQueries({ queryKey: ["follow-requests", me] }),
        queryClient.invalidateQueries({ queryKey: ["dm-threads", me] }),
      ]);
    },
    onError: (e) => {
      setFriendHint(e instanceof Error ? e.message : "Could not accept");
    },
  });

  function searchFriend() {
    const id = normalizeSearchId(friendQuery);
    if (!id) {
      setSearchedId(null);
      setFriendHint("Enter a Syncpedia ID like SP-XXXXXX");
      return;
    }
    if (me && id === me) {
      setSearchedId(null);
      setFriendHint("That's your own ID");
      return;
    }
    setFriendHint(null);
    setSearchedId(id);
  }

  async function shareReferral() {
    if (!me) {
      setReferralHint("Finish setup to share your invite");
      return;
    }
    const url = inviteSharePath(me);
    const result = await shareUrl({
      title: "Join me on Syncpedia",
      text: `Join Syncpedia with my invite ${me} — we both get +${REFERRAL_BONUS_COINS} coins!`,
      url,
    });
    if (result === "shared") setReferralHint(`Shared — +${REFERRAL_BONUS_COINS} each when they join`);
    else if (result === "copied") setReferralHint("Invite link copied");
    else setReferralHint(url);
    window.setTimeout(() => setReferralHint(null), 3200);
  }

  async function copyReferralLink() {
    if (!me) {
      setReferralHint("Finish setup to copy your invite");
      return;
    }
    const url = inviteSharePath(me);
    try {
      await navigator.clipboard.writeText(url);
      setReferralHint("Invite link copied");
    } catch {
      setReferralHint(url);
    }
    window.setTimeout(() => setReferralHint(null), 2500);
  }

  async function copyReferralId() {
    if (!me) {
      setReferralHint("Finish setup to copy your ID");
      return;
    }
    try {
      await navigator.clipboard.writeText(me);
      setReferralHint("ID copied — friends enter it on signup");
    } catch {
      setReferralHint(me);
    }
    window.setTimeout(() => setReferralHint(null), 2500);
  }

  const threads = useQuery({
    queryKey: ["dm-threads", me, deviceKey],
    queryFn: () => fThreads({ data: { deviceKey, meId: me } }),
    enabled: hydrated && !!me && !!deviceKey,
    refetchInterval: 15_000,
  });

  const requests = useQuery({
    queryKey: ["follow-requests", me, deviceKey],
    queryFn: () => fRequests({ data: { deviceKey, meId: me } }),
    enabled: hydrated && !!me && !!deviceKey,
    refetchInterval: 30_000,
  });

  const unreadReplies = useQuery({
    queryKey: ["unread-post-replies", me, deviceKey],
    queryFn: () => fUnreadReplies({ data: { deviceKey, meId: me } }),
    enabled: hydrated && !!me && !!deviceKey,
    refetchInterval: 20_000,
  });

  const respondMut = useMutation({
    mutationFn: async ({ requesterId, accept }: { requesterId: string; accept: boolean }) => {
      setBusyId(requesterId);
      setActionError(null);
      return fRespond({ data: { deviceKey, meId: me, requesterId, accept } });
    },
    onSuccess: async (_data, vars) => {
      queryClient.setQueryData(
        ["follow-requests", me, deviceKey],
        (prev: { id: string; requesterId: string; createdAt: string }[] | undefined) =>
          (prev ?? []).filter((r) => r.requesterId !== vars.requesterId),
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["follow-requests", me] }),
        queryClient.invalidateQueries({ queryKey: ["dm-threads", me] }),
      ]);
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Could not update request";
      setActionError(msg);
    },
    onSettled: () => setBusyId(null),
  });

  const requestAvatars = (requests.data ?? []).map((r) => r.requesterId);

  if (openChat) {
    return (
      <WhatsAppChat
        threadId={openChat.threadId}
        otherId={openChat.otherId}
        me={me}
        deviceKey={deviceKey}
        onBack={() => {
          setOpenChat(null);
          void queryClient.invalidateQueries({ queryKey: ["dm-threads", me] });
        }}
      />
    );
  }

  return (
    <MobileShell>
      <SocialMesh>
        <MobileHeader
          title="Messages"
          subtitle="Your circle · chat when you're mutual"
          className="border-b-0 bg-transparent"
          left={
            <Link
              to="/"
              aria-label="Back"
              className="grid h-9 w-9 place-items-center rounded-full bg-background/80 shadow-sm ring-1 ring-hairline"
            >
              <ChevronLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
            </Link>
          }
          right={
            <>
              <button
                type="button"
                onClick={openFriendSheet}
                className={headerChip}
                aria-label="Add friend by ID"
              >
                <UserPlus strokeWidth={2} className="h-3.5 w-3.5 text-[#5b6ceb]" />
                Friend
              </button>
              <button
                type="button"
                onClick={openReferralSheet}
                className={headerChip}
                aria-label="Share referral invite"
              >
                <Gift strokeWidth={2} className="h-3.5 w-3.5 text-[#5b6ceb]" />
                Referral
              </button>
            </>
          }
        />
      </SocialMesh>

      <div className="px-5 pt-1">
        <SocialCircleStrip
          to="/communities"
          title="Grow your circle"
          subtitle="Find students in communities & accept follow requests"
          avatars={requestAvatars}
        />

        {!pushOn && me ? (
          <button
            type="button"
            onClick={() => void turnOnPush()}
            disabled={pushBusy}
            className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-orange/25 bg-orange/10 px-4 py-3 text-left active:scale-[0.99] disabled:opacity-60"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange/20 text-orange">
              <Bell strokeWidth={1.75} className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-foreground">
                {pushBusy ? "Enabling…" : "Get message notifications"}
              </span>
              <span className="block text-[11px] text-ink-muted">
                Know when friends message you — even if the app is closed
              </span>
            </span>
          </button>
        ) : null}
        {pushHint ? (
          <p className="mt-2 text-center text-[12px] font-medium text-forest">{pushHint}</p>
        ) : null}

        {actionError ? (
          <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-center text-[12px] text-destructive">
            {actionError}
          </p>
        ) : null}

        {unreadReplies.data && unreadReplies.data.length > 0 ? (
          <section className="mt-6">
            <SocialSectionLabel>
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareText className="h-3.5 w-3.5 text-orange" strokeWidth={2} />
                Replies on your posts
              </span>
            </SocialSectionLabel>
            <SocialCard className="mt-3 divide-y divide-hairline/80 overflow-hidden p-0">
              <ul>
                {unreadReplies.data.map((r) => (
                  <li key={r.postId}>
                    <Link
                      to="/p/$id"
                      params={{ id: r.postId }}
                      className="social-inbox-row flex w-full items-center gap-3 px-4 py-3.5 text-left active:scale-[0.99]"
                    >
                      <div className="relative shrink-0">
                        <span className="grid h-11 w-11 place-items-center rounded-full bg-orange/15 text-orange ring-2 ring-background">
                          <MessageSquareText className="h-5 w-5" strokeWidth={1.75} />
                        </span>
                        <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[9px] font-bold text-white">
                          {r.unreadCount > 9 ? "9+" : r.unreadCount}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[14px] font-semibold text-foreground">
                            {r.fromId || "Someone"}
                          </span>
                          <span className="h-2 w-2 shrink-0 rounded-full bg-orange" />
                        </div>
                        <p className="mt-0.5 truncate text-[12.5px] text-ink-muted">
                          {r.preview || r.title || "New reply"}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-ink-muted">
                        {formatThreadTime(r.createdAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </SocialCard>
          </section>
        ) : null}

        {requests.data && requests.data.length > 0 ? (
          <section className="mt-6">
            <SocialSectionLabel>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-orange" strokeWidth={2} />
                {requests.data.length} waiting to connect
              </span>
            </SocialSectionLabel>
            <ul className="mt-3 space-y-2.5">
              {requests.data.map((r) => (
                <li key={r.id}>
                  <SocialFollowRequestRow
                    uniqueId={r.requesterId}
                    busy={busyId === r.requesterId}
                    onAccept={() => respondMut.mutate({ requesterId: r.requesterId, accept: true })}
                    onDecline={() => respondMut.mutate({ requesterId: r.requesterId, accept: false })}
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-6 pb-6">
          <SocialSectionLabel>Conversations</SocialSectionLabel>

          {!hydrated ? (
            <p className="mt-6 text-center text-[13px] text-ink-muted">Loading…</p>
          ) : !me || !deviceKey ? (
            <p className="mt-6 text-center text-[13px] text-ink-muted">Finish setup to start chatting.</p>
          ) : threads.isLoading ? (
            <div className="mt-4 space-y-2.5 animate-pulse">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[72px] rounded-[1.25rem] bg-surface" />
              ))}
            </div>
          ) : !threads.data || threads.data.length === 0 ? (
            <div className="mt-4">
              <SocialEmptyState
                icon={<MessageCircle className="h-7 w-7" strokeWidth={1.5} />}
                title="No chats yet"
                body="Follow someone on Friends — when they follow back, you can message here. It's built for students."
                action={
                  <Link
                    to="/communities"
                    className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[13px] font-semibold text-background shadow-sm active:scale-95"
                  >
                    <UserPlus className="h-4 w-4" />
                    Find people
                  </Link>
                }
              />
            </div>
          ) : (
            <SocialCard className="mt-4 divide-y divide-hairline/80 overflow-hidden p-0">
              <ul>
                {threads.data.map((t) => (
                  <li key={t.id}>
                    <SocialInboxRow
                      uniqueId={t.otherId}
                      preview={t.preview ?? "Say hi 👋"}
                      time={formatThreadTime(t.lastMessageAt)}
                      unread={(t.unreadCount ?? 0) > 0}
                      onClick={() => setOpenChat({ threadId: t.id, otherId: t.otherId })}
                    />
                  </li>
                ))}
              </ul>
            </SocialCard>
          )}
        </section>
      </div>

      <Sheet
        open={sheet !== null}
        onOpenChange={(open) => {
          if (!open) setSheet(null);
        }}
      >
        <SheetContent
          side="bottom"
          className="rounded-t-[1.6rem] border-[rgba(70,90,140,0.14)] bg-[#f4f7fb] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {sheet === "friend" ? (
            <>
              <SheetHeader className="text-left">
                <SheetTitle className="text-[#243447]">Add a friend</SheetTitle>
                <SheetDescription>
                  Search by Syncpedia ID and send a friend request. You can chat once they accept.
                </SheetDescription>
              </SheetHeader>
              {!me || !deviceKey ? (
                <p className="mt-4 text-[13px] text-[#5b6678]">Finish setup to add friends.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="flex gap-2">
                    <Input
                      value={friendQuery}
                      onChange={(e) => setFriendQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") searchFriend();
                      }}
                      placeholder="SP-XXXXXX"
                      autoCapitalize="characters"
                      autoCorrect="off"
                      spellCheck={false}
                      className="font-mono uppercase tracking-wide"
                      aria-label="Friend Syncpedia ID"
                    />
                    <button
                      type="button"
                      onClick={searchFriend}
                      disabled={lookup.isFetching}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#5b6ceb] px-3.5 text-[13px] font-semibold text-white active:scale-[0.97] disabled:opacity-60"
                    >
                      {lookup.isFetching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" strokeWidth={2} />
                      )}
                      Search
                    </button>
                  </div>

                  {lookup.isFetched && searchedId && lookup.data && !lookup.data.found ? (
                    <p className="rounded-xl bg-white px-3 py-2 text-[12px] font-medium text-[#8a4a4a] ring-1 ring-[rgba(70,90,140,0.12)]">
                      No member with ID {searchedId}
                    </p>
                  ) : null}

                  {foundId ? (
                    <div className="rounded-[1.15rem] border border-[rgba(70,90,140,0.14)] bg-white p-3.5 shadow-[0_8px_24px_-16px_rgba(36,52,71,0.18)]">
                      <div className="flex items-center gap-3">
                        <UserAvatar uniqueId={foundId} className="h-11 w-11" lite />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-[14px] font-semibold tracking-wide text-[#243447]">
                            {foundId}
                          </p>
                          <p className="text-[11px] text-[#5b6678]">
                            {followState.data?.state === "mutual" || followState.data?.state === "following"
                              ? "Already in your circle"
                              : followState.data?.state === "pending_out"
                                ? "Request already sent"
                                : followState.data?.state === "pending_in"
                                  ? "They already requested you"
                                  : "Member on Syncpedia"}
                          </p>
                        </div>
                      </div>
                      {followState.data?.state === "pending_in" ? (
                        <button
                          type="button"
                          onClick={() => acceptFound.mutate(foundId)}
                          disabled={acceptFound.isPending}
                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#5b6ceb] px-4 py-2.5 text-[13px] font-semibold text-white active:scale-[0.98] disabled:opacity-60"
                        >
                          {acceptFound.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" strokeWidth={2} />
                          )}
                          Accept request
                        </button>
                      ) : followState.data?.state === "none" ? (
                        <button
                          type="button"
                          onClick={() => sendFriend.mutate(foundId)}
                          disabled={sendFriend.isPending}
                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#5b6ceb] px-4 py-2.5 text-[13px] font-semibold text-white active:scale-[0.98] disabled:opacity-60"
                        >
                          {sendFriend.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UserPlus className="h-4 w-4" strokeWidth={2} />
                          )}
                          Send friend request
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {friendHint ? (
                    <p className="text-center text-[12px] font-medium text-[#2f7a6e]">{friendHint}</p>
                  ) : null}
                </div>
              )}
            </>
          ) : (
            <>
              <SheetHeader className="text-left">
                <SheetTitle className="text-[#243447]">Referral invite</SheetTitle>
                <SheetDescription>
                  Share your ID or invite link. You both get +{REFERRAL_BONUS_COINS} coins when they join.
                </SheetDescription>
              </SheetHeader>
              {!me ? (
                <p className="mt-4 text-[13px] text-[#5b6678]">Finish setup to share your invite.</p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void copyReferralId()}
                    className="flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-left ring-1 ring-[rgba(70,90,140,0.12)] active:scale-[0.99]"
                  >
                    <span className="truncate font-mono text-[13px] font-semibold tracking-wide text-[#243447]">
                      {me}
                    </span>
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#5b6678]">
                      <Copy strokeWidth={1.75} className="h-3 w-3" />
                      Copy ID
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyReferralLink()}
                    className="flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-left ring-1 ring-[rgba(70,90,140,0.12)] active:scale-[0.99]"
                  >
                    <span className="truncate text-[12px] font-medium text-[#243447]">
                      {inviteSharePath(me)}
                    </span>
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#5b6678]">
                      <Copy strokeWidth={1.75} className="h-3 w-3" />
                      Link
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void shareReferral()}
                    className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#5b6ceb] px-4 py-2.5 text-[13px] font-semibold text-white active:scale-[0.98]"
                  >
                    <Share2 strokeWidth={2} className="h-4 w-4" />
                    Share invite
                  </button>
                  {referralHint ? (
                    <p className="text-center text-[12px] font-medium text-[#2f7a6e]">{referralHint}</p>
                  ) : null}
                </div>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>
    </MobileShell>
  );
}
