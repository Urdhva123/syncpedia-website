import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, MessageCircle, UserPlus, Sparkles, Bell, MessageSquareText } from "lucide-react";
import { useEffect, useState } from "react";
import { useIdentity } from "@/lib/identity";
import { useDeviceKey } from "@/lib/use-device-key";
import {
  listThreads,
  listIncomingRequests,
  respondFollowRequest,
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

function MessagesRoute() {
  const { uniqueId } = useIdentity();
  const me = uniqueId ?? "";
  const { deviceKey, hydrated } = useDeviceKey();
  const queryClient = useQueryClient();
  const fThreads = useServerFn(listThreads);
  const fRequests = useServerFn(listIncomingRequests);
  const fRespond = useServerFn(respondFollowRequest);
  const fUnreadReplies = useServerFn(listUnreadPostReplies);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openChat, setOpenChat] = useState<{ threadId: string; otherId: string } | null>(null);
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushHint, setPushHint] = useState<string | null>(null);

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
    </MobileShell>
  );
}
