import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, MessageCircle, UserPlus, Sparkles } from "lucide-react";
import { useState } from "react";
import { useIdentity } from "@/lib/identity";
import { useDeviceKey } from "@/lib/use-device-key";
import { listThreads, listIncomingRequests, respondFollowRequest } from "@/lib/social.functions";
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
import { pageHead } from "@/lib/seo";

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
  const { deviceKey } = useDeviceKey();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fThreads = useServerFn(listThreads);
  const fRequests = useServerFn(listIncomingRequests);
  const fRespond = useServerFn(respondFollowRequest);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const threads = useQuery({
    queryKey: ["dm-threads", me, deviceKey],
    queryFn: () => fThreads({ data: { deviceKey, meId: me } }),
    enabled: !!me && !!deviceKey,
    refetchInterval: 15_000,
  });

  const requests = useQuery({
    queryKey: ["follow-requests", me, deviceKey],
    queryFn: () => fRequests({ data: { deviceKey, meId: me } }),
    enabled: !!me && !!deviceKey,
    refetchInterval: 30_000,
  });

  const respondMut = useMutation({
    mutationFn: async ({ requesterId, accept }: { requesterId: string; accept: boolean }) => {
      setBusyId(requesterId);
      setActionError(null);
      return fRespond({ data: { deviceKey, meId: me, requesterId, accept } });
    },
    onSuccess: async (_data, vars) => {
      // Optimistic remove so Accept/Later feel instant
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

  return (
    <MobileShell>
      <SocialMesh>
        <MobileHeader
          title="Messages"
          subtitle="Your circle · chat when you're mutual"
          className="border-b-0 bg-transparent"
          left={
            <Link to="/" aria-label="Back" className="grid h-9 w-9 place-items-center rounded-full bg-background/80 shadow-sm ring-1 ring-hairline">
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

        {actionError ? (
          <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-center text-[12px] text-destructive">
            {actionError}
          </p>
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

          {!me || !deviceKey ? (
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
                      onClick={() => navigate({ to: "/messages/$threadId", params: { threadId: t.id } })}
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
