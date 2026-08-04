import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeftIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  ArrowUturnLeftIcon,
  TrashIcon,
  XMarkIcon,
  PaperAirplaneIcon,
  PlusIcon,
  FaceSmileIcon,
  MicrophoneIcon,
} from "@heroicons/react/24/solid";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UserAvatar } from "@/lib/identity";
import {
  deleteMessage,
  listMessages,
  markThreadRead,
  sendMessage,
  setTyping,
} from "@/lib/social.functions";

export type ChatMessage = {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  deleted?: boolean;
  replyToId?: string | null;
  replyPreview?: { senderId: string; body: string } | null;
  status?: "sent" | "delivered" | "read";
};

type ThreadData = {
  otherId: string;
  otherTyping: boolean;
  messages: ChatMessage[];
};

type Props = {
  threadId: string;
  otherId: string;
  me: string;
  deviceKey: string;
  onBack: () => void;
};

const QUICK_EMOJIS = ["😀", "😂", "❤️", "👍", "🙏", "🔥", "✨", "🎉", "😊", "👏"];

function formatBubbleTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function dayKey(iso: string) {
  return new Date(iso).toDateString();
}

function Tick({ status, mine }: { status?: "sent" | "delivered" | "read"; mine: boolean }) {
  const color =
    status === "read"
      ? "text-sky-400"
      : mine
        ? "text-foreground/45"
        : "text-ink-muted";
  return (
    <span className={`inline-flex items-center ${color}`} aria-hidden>
      <CheckIcon className="h-3 w-3" />
      {status !== "sent" ? <CheckIcon className="-ml-1.5 h-3 w-3" /> : null}
    </span>
  );
}

export function WhatsAppChat({ threadId, otherId, me, deviceKey, onBack }: Props) {
  const queryClient = useQueryClient();
  const fList = useServerFn(listMessages);
  const fSend = useServerFn(sendMessage);
  const fTyping = useServerFn(setTyping);
  const fDelete = useServerFn(deleteMessage);
  const fMarkRead = useServerFn(markThreadRead);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [menuMsg, setMenuMsg] = useState<ChatMessage | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTyped = useRef(0);
  const queryKey = useMemo(
    () => ["dm-thread", threadId, me, deviceKey] as const,
    [threadId, me, deviceKey],
  );

  const q = useQuery({
    queryKey,
    queryFn: () => fList({ data: { deviceKey, meId: me, threadId } }),
    enabled: !!me && !!deviceKey && !!threadId,
    refetchInterval: 1_200,
    staleTime: 800,
  });

  useEffect(() => {
    if (!me || !deviceKey || !threadId) return;
    void fMarkRead({ data: { deviceKey, meId: me, threadId } })
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ["inbox-badge", me] });
        void queryClient.invalidateQueries({ queryKey: ["dm-threads", me] });
      })
      .catch(() => {});
  }, [me, deviceKey, threadId, fMarkRead, queryClient, q.data?.messages?.length]);

  const messages = (q.data?.messages ?? []) as ChatMessage[];
  const title = q.data?.otherId || otherId;
  const otherTyping = !!q.data?.otherTyping;

  const rows = useMemo(() => {
    const out: Array<
      { type: "day"; key: string; label: string } | { type: "msg"; key: string; msg: ChatMessage }
    > = [];
    let lastDay = "";
    for (const m of messages) {
      const dk = dayKey(m.createdAt);
      if (dk !== lastDay) {
        lastDay = dk;
        out.push({ type: "day", key: `day-${dk}`, label: formatDayLabel(m.createdAt) });
      }
      out.push({ type: "msg", key: m.id, msg: m });
    }
    return out;
  }, [messages]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length, otherTyping, replyTo]);

  const bumpTyping = useCallback(
    (on: boolean) => {
      if (!deviceKey || !me) return;
      void fTyping({ data: { deviceKey, meId: me, threadId, typing: on } }).catch(() => {});
    },
    [deviceKey, me, threadId, fTyping],
  );

  function onTextChange(value: string) {
    setText(value.slice(0, 2000));
    const now = Date.now();
    if (now - lastTyped.current > 1500) {
      lastTyped.current = now;
      bumpTyping(true);
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => bumpTyping(false), 2800);
  }

  useEffect(() => {
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
      bumpTyping(false);
    };
  }, [bumpTyping]);

  function showHint(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }

  function insertEmoji(emoji: string) {
    const next = (text + emoji).slice(0, 2000);
    setText(next);
    setEmojiOpen(false);
    inputRef.current?.focus();
  }

  async function onSend(e?: React.FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending || !deviceKey) return;
    setSending(true);
    bumpTyping(false);
    setEmojiOpen(false);

    const tempId = `local_${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      senderId: me,
      body,
      createdAt: new Date().toISOString(),
      deleted: false,
      replyToId: replyTo?.id ?? null,
      replyPreview: replyTo ? { senderId: replyTo.senderId, body: replyTo.body } : null,
      status: "sent",
    };
    const prevReply = replyTo;
    setText("");
    setReplyTo(null);
    if (inputRef.current) inputRef.current.style.height = "auto";

    queryClient.setQueryData(queryKey, (prev: ThreadData | undefined) => {
      if (!prev) return { otherId: title, otherTyping: false, messages: [optimistic] };
      return { ...prev, messages: [...prev.messages, optimistic] };
    });

    try {
      const res = await fSend({
        data: {
          deviceKey,
          meId: me,
          threadId,
          body,
          replyToId: prevReply?.id,
        },
      });
      queryClient.setQueryData(queryKey, (prev: ThreadData | undefined) => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === tempId
              ? {
                  ...m,
                  id: res.id,
                  createdAt: res.createdAt ?? m.createdAt,
                  status: "delivered" as const,
                }
              : m,
          ),
        };
      });
      void q.refetch();
    } catch (err) {
      queryClient.setQueryData(queryKey, (prev: ThreadData | undefined) => {
        if (!prev) return prev;
        return { ...prev, messages: prev.messages.filter((m) => m.id !== tempId) };
      });
      setText(body);
      setReplyTo(prevReply);
      showHint(err instanceof Error ? err.message : "Could not send");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  const deleteMut = useMutation({
    mutationFn: async (messageId: string) =>
      fDelete({ data: { deviceKey, meId: me, messageId } }),
    onSuccess: async () => {
      setMenuMsg(null);
      await q.refetch();
    },
    onError: (err) => {
      showHint(err instanceof Error ? err.message : "Could not delete");
    },
  });

  async function copyMsg(m: ChatMessage) {
    if (m.deleted || !m.body) return;
    try {
      await navigator.clipboard.writeText(m.body);
      showHint("Copied");
    } catch {
      showHint("Could not copy");
    }
    setMenuMsg(null);
  }

  function startReply(m: ChatMessage) {
    if (m.deleted) return;
    setReplyTo(m);
    setMenuMsg(null);
    inputRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void onSend();
    }
  }

  function autoGrow(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }

  const canSend = !!text.trim() && !sending;

  return (
    <div className="fixed inset-0 z-[80] mx-auto flex w-full max-w-[430px] flex-col bg-background text-foreground md:max-w-7xl">
      {/* Header — Syncpedia chrome */}
      <header className="z-10 flex shrink-0 items-center gap-3 border-b border-hairline bg-background px-3 pb-3 pt-[max(env(safe-area-inset-top),10px)]">
        <button
          type="button"
          onClick={onBack}
          className="grid h-9 w-9 place-items-center rounded-full bg-surface ring-1 ring-hairline active:scale-95"
          aria-label="Back to messages"
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        <Link
          to="/u/$id"
          params={{ id: title }}
          className="flex min-w-0 flex-1 items-center gap-2.5"
        >
          <UserAvatar uniqueId={title} className="h-9 w-9 ring-1 ring-hairline" lite />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold tracking-tight leading-tight">
              {title}
            </span>
            <span className="block truncate text-[11px] text-ink-muted">
              {otherTyping ? "typing…" : "tap for profile"}
            </span>
          </span>
        </Link>
      </header>

      {/* Messages — plain surface, no special wallpaper */}
      <div
        ref={listRef}
        className="min-h-0 flex-1 space-y-1.5 overflow-y-auto bg-background px-3 py-3"
      >
        {q.isLoading ? (
          <p className="py-10 text-center text-[13px] text-ink-muted">Loading chat…</p>
        ) : q.isError ? (
          <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-hairline bg-surface px-4 py-6 text-center">
            <p className="text-[14px] font-medium">Couldn&apos;t load chat</p>
            <p className="mt-1 text-[12px] text-ink-muted">{(q.error as Error).message}</p>
            <button
              type="button"
              onClick={onBack}
              className="mt-4 rounded-full bg-foreground px-4 py-2 text-[13px] font-semibold text-background"
            >
              Back
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="grid min-h-[40vh] place-items-center px-6 text-center">
            <div>
              <p className="text-[15px] font-semibold">Say hi 👋</p>
              <p className="mt-1 text-[13px] text-ink-muted">
                You&apos;re connected — send the first message.
              </p>
            </div>
          </div>
        ) : (
          rows.map((row) => {
            if (row.type === "day") {
              return (
                <div key={row.key} className="flex justify-center py-2">
                  <span className="rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-ink-muted ring-1 ring-hairline">
                    {row.label}
                  </span>
                </div>
              );
            }
            const m = row.msg;
            const mine = m.senderId === me;
            return (
              <div key={row.key} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <button
                  type="button"
                  onClick={() => setMenuMsg(m)}
                  className={
                    "max-w-[82%] rounded-[18px] px-3 pb-1.5 pt-2 text-left text-[14.5px] leading-snug shadow-sm " +
                    (mine
                      ? "rounded-br-md bg-forest text-white"
                      : "rounded-bl-md border border-hairline bg-surface text-foreground")
                  }
                >
                  {m.replyPreview ? (
                    <div
                      className={
                        "mb-1.5 rounded-lg border-l-[3px] px-2 py-1 text-[12px] " +
                        (mine
                          ? "border-white/70 bg-black/15 text-white/90"
                          : "border-forest bg-background/60 text-ink-muted")
                      }
                    >
                      <p className="truncate text-[11px] font-semibold opacity-90">
                        {m.replyPreview.senderId === me ? "You" : m.replyPreview.senderId}
                      </p>
                      <p className="line-clamp-2 opacity-80">{m.replyPreview.body || "…"}</p>
                    </div>
                  ) : null}
                  {m.deleted ? (
                    <p className={mine ? "italic text-white/70" : "italic text-ink-muted"}>
                      This message was deleted
                    </p>
                  ) : (
                    <p className="whitespace-pre-wrap break-words pr-10">{m.body}</p>
                  )}
                  <span
                    className={
                      "mt-0.5 flex items-center justify-end gap-1 text-[10px] " +
                      (mine ? "text-white/70" : "text-ink-muted")
                    }
                  >
                    <span>{formatBubbleTime(m.createdAt)}</span>
                    {mine && !m.deleted ? (
                      <Tick status={m.status ?? "delivered"} mine />
                    ) : null}
                  </span>
                </button>
              </div>
            );
          })
        )}

        {otherTyping ? (
          <div className="flex justify-start pt-1">
            <div className="flex items-center gap-1 rounded-[18px] rounded-bl-md border border-hairline bg-surface px-3 py-2.5">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:0ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:300ms]" />
            </div>
          </div>
        ) : null}
      </div>

      {replyTo ? (
        <div className="flex items-center gap-2 border-t border-hairline bg-surface px-3 py-2">
          <div className="min-w-0 flex-1 rounded-lg border-l-[3px] border-forest bg-background px-2.5 py-1.5">
            <p className="text-[11px] font-semibold text-forest">
              Replying to {replyTo.senderId === me ? "yourself" : replyTo.senderId}
            </p>
            <p className="truncate text-[12px] text-ink-muted">{replyTo.body}</p>
          </div>
          <button
            type="button"
            onClick={() => setReplyTo(null)}
            className="grid h-8 w-8 place-items-center rounded-full text-ink-muted active:bg-background"
            aria-label="Cancel reply"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
      ) : null}

      {emojiOpen ? (
        <div className="flex flex-wrap gap-1 border-t border-hairline bg-surface px-3 py-2">
          {QUICK_EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => insertEmoji(e)}
              className="grid h-9 w-9 place-items-center rounded-lg text-[18px] active:bg-background"
            >
              {e}
            </button>
          ))}
        </div>
      ) : null}

      {/* Composer — like WhatsApp: + · emoji · Type a message · mic/send */}
      <form
        onSubmit={(e) => void onSend(e)}
        className="flex shrink-0 items-end gap-1.5 border-t border-hairline bg-background px-2 py-2 pb-[max(env(safe-area-inset-bottom),10px)]"
      >
        <button
          type="button"
          aria-label="Attach"
          onClick={() => showHint("Text chat only — attachments coming later")}
          className="mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-muted active:bg-surface"
        >
          <PlusIcon className="h-6 w-6" />
        </button>

        <div className="flex min-w-0 flex-1 items-end gap-1 rounded-[22px] border border-hairline bg-surface px-2 py-1">
          <button
            type="button"
            aria-label="Emoji"
            aria-pressed={emojiOpen}
            onClick={() => setEmojiOpen((v) => !v)}
            className="mb-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted active:bg-background"
          >
            <FaceSmileIcon className="h-5 w-5" />
          </button>
          <textarea
            ref={inputRef}
            value={text}
            rows={1}
            onChange={(e) => {
              onTextChange(e.target.value);
              autoGrow(e.target);
            }}
            onKeyDown={onKeyDown}
            placeholder="Type a message"
            className="max-h-[120px] min-h-[36px] w-full resize-none bg-transparent py-2 text-[15px] leading-snug text-foreground outline-none placeholder:text-ink-muted"
          />
        </div>

        {canSend ? (
          <button
            type="submit"
            aria-label="Send"
            className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-white active:scale-95"
          >
            <PaperAirplaneIcon className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            aria-label="Voice message"
            onClick={() => showHint("Text chat only — voice coming later")}
            className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-muted active:bg-surface"
          >
            <MicrophoneIcon className="h-6 w-6" />
          </button>
        )}
      </form>

      {menuMsg ? (
        <div
          className="absolute inset-0 z-20 flex items-end justify-center bg-black/50 px-4 pb-8"
          onClick={() => setMenuMsg(null)}
          role="presentation"
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-hairline bg-surface text-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Message actions"
          >
            <div className="border-b border-hairline px-4 py-3">
              <p className="line-clamp-2 text-[13px] text-ink-muted">
                {menuMsg.deleted ? "Deleted message" : menuMsg.body}
              </p>
            </div>
            <ul className="py-1">
              {!menuMsg.deleted ? (
                <>
                  <li>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-[14px] active:bg-background"
                      onClick={() => startReply(menuMsg)}
                    >
                      <ArrowUturnLeftIcon className="h-5 w-5 text-ink-muted" />
                      Reply
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-[14px] active:bg-background"
                      onClick={() => void copyMsg(menuMsg)}
                    >
                      <ClipboardDocumentIcon className="h-5 w-5 text-ink-muted" />
                      Copy
                    </button>
                  </li>
                </>
              ) : null}
              {menuMsg.senderId === me && !menuMsg.deleted ? (
                <li>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-[14px] text-destructive active:bg-background"
                    disabled={deleteMut.isPending}
                    onClick={() => deleteMut.mutate(menuMsg.id)}
                  >
                    <TrashIcon className="h-5 w-5" />
                    {deleteMut.isPending ? "Deleting…" : "Delete for everyone"}
                  </button>
                </li>
              ) : null}
              <li>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-[14px] text-ink-muted active:bg-background"
                  onClick={() => setMenuMsg(null)}
                >
                  Cancel
                </button>
              </li>
            </ul>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-foreground/90 px-4 py-2 text-[12px] font-medium text-background shadow-lg">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
