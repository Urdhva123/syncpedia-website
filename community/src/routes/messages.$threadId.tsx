import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useIdentity, UserAvatar } from "@/lib/identity";
import { readDeviceKey } from "@/lib/session";
import { listMessages, sendMessage } from "@/lib/social.functions";
import { MobileShell } from "@/components/mobile-shell";
import { ArrowLeftIcon, PaperAirplaneIcon } from "@heroicons/react/24/solid";

export const Route = createFileRoute("/messages/$threadId")({
  head: () => ({
    meta: [
      { title: "Chat — Syncpedia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ThreadRoute,
});

function ThreadRoute() {
  const { threadId } = Route.useParams();
  const { uniqueId } = useIdentity();
  const me = uniqueId ?? "";
  const deviceKey = readDeviceKey();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const fList = useServerFn(listMessages);
  const fSend = useServerFn(sendMessage);

  const q = useQuery({
    queryKey: ["dm-thread", threadId, me],
    queryFn: () => fList({ data: { deviceKey, meId: me, threadId } }),
    enabled: !!me && !!deviceKey && !!threadId,
    refetchInterval: 5_000,
  });

  const messages = q.data?.messages ?? [];

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await fSend({ data: { deviceKey, meId: me, threadId, body } });
      setText("");
      await q.refetch();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <MobileShell immersive>
      <header className="social-mesh z-10 flex shrink-0 items-center gap-3 border-b border-hairline/80 px-4 pb-3 pt-[max(env(safe-area-inset-top),12px)] backdrop-blur-xl">
        <button
          type="button"
          onClick={() => navigate({ to: "/messages" })}
          className="grid h-9 w-9 place-items-center rounded-full bg-background/80 shadow-sm ring-1 ring-hairline active:scale-95"
          aria-label="Back to messages"
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        {q.data?.otherId ? (
          <Link to="/u/$id" params={{ id: q.data.otherId }} className="flex min-w-0 flex-1 items-center gap-2.5">
            <UserAvatar uniqueId={q.data.otherId} className="h-9 w-9" lite />
            <span className="truncate font-semibold tracking-tight text-foreground">{q.data.otherId}</span>
          </Link>
        ) : (
          <span className="font-semibold">Chat</span>
        )}
        <Link
          to="/"
          className="shrink-0 rounded-full px-3 py-1.5 text-[12px] font-medium text-ink-muted active:bg-surface"
        >
          Home
        </Link>
      </header>

      <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {q.isLoading ? (
          <p className="text-center text-[13px] text-ink-muted">Loading…</p>
        ) : q.isError ? (
          <div className="rounded-2xl border border-hairline bg-surface/60 px-4 py-6 text-center">
            <p className="text-[14px] font-medium text-foreground">Couldn&apos;t load chat</p>
            <p className="mt-1 text-[12px] text-ink-muted">{(q.error as Error).message}</p>
            <button
              type="button"
              onClick={() => navigate({ to: "/messages" })}
              className="mt-4 rounded-full bg-foreground px-4 py-2 text-[13px] font-semibold text-background"
            >
              Back to messages
            </button>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === me;
            return (
              <div key={m.id} className={mine ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    "max-w-[78%] whitespace-pre-wrap break-words rounded-[18px] px-3.5 py-2.5 text-[14px] leading-snug shadow-sm " +
                    (mine
                      ? "rounded-br-md bg-forest text-white"
                      : "rounded-bl-md border border-hairline/80 bg-surface text-foreground")
                  }
                >
                  {m.body}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form
        onSubmit={onSend}
        className="flex shrink-0 items-center gap-2 border-t border-hairline/80 bg-background/95 px-4 py-3 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur-xl"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 2000))}
          placeholder="Type a message…"
          className="flex-1 rounded-full border border-hairline bg-surface/60 px-4 py-2.5 text-[14px] outline-none ring-forest/20 focus:border-forest/30 focus:bg-background focus:ring-2"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          aria-label="Send"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-white shadow-[0_4px_14px_-4px_rgba(34,120,78,0.6)] transition active:scale-95 disabled:opacity-40"
        >
          <PaperAirplaneIcon className="h-4 w-4" />
        </button>
      </form>
    </MobileShell>
  );
}
