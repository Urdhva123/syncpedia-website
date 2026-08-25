import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft } from "lucide-react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MobileShell, MobileHeader } from "@/components/mobile-shell";
import { createQuestion } from "@/lib/questions.functions";
import { communities } from "@/lib/feed-data";
import { useDeviceKey } from "@/lib/use-device-key";
import { pageHead } from "@/lib/seo";
import { friendlyErrorMessage } from "@/lib/friendly-error";
import { triggerCoinBurst } from "@/lib/coin-burst-events";

export const Route = createFileRoute("/ask")({
  head: () =>
    pageHead({
      title: "Ask a question",
      description: "Post questions to Syncpedia communities and get answers from students and professionals.",
      path: "/ask",
    }),
  component: AskPage,
});

function resolveTitle(title: string, body: string): string {
  const t = title.trim();
  if (t) return t.slice(0, 200);
  const fromBody = body.trim().split("\n")[0]?.trim() ?? "";
  return fromBody.slice(0, 200);
}

function AskPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const submit = useServerFn(createQuestion);
  const { deviceKey } = useDeviceKey();

  const [community, setCommunity] = useState("ai");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);

  const m = useMutation({
    mutationFn: async () => {
      const finalTitle = resolveTitle(title, body);
      if (!finalTitle) throw new Error("Write a question title (or your question in the box).");
      if (!deviceKey) throw new Error("Sign in to post.");
      let finalBody = body.trim();
      if (!title.trim() && finalBody) {
        const lines = finalBody.split("\n");
        finalBody = lines.slice(1).join("\n").trim();
      }
      return submit({
        data: {
          deviceKey,
          communitySlug: community,
          title: finalTitle,
          body: finalBody,
        },
      });
    },
    onSuccess: (res) => {
      triggerCoinBurst(Number(res.coins || 0));
      qc.invalidateQueries({ queryKey: ["feed", "new"] });
      qc.invalidateQueries({ queryKey: ["admin", "posts"] });
      qc.invalidateQueries({ queryKey: ["admin", "recent"] });
      navigate({ to: "/" });
    },
  });

  const resolvedTitle = resolveTitle(title, body);
  const ready = resolvedTitle.length > 0 && !m.isPending;

  const postBtnClass =
    "shrink-0 rounded-full px-5 py-2 text-[13px] font-semibold active:scale-95 disabled:cursor-not-allowed " +
    (ready
      ? "bg-gradient-to-r from-[#3b5bdb] via-[#4f7cff] to-[#7c8cff] text-white shadow-[0_6px_18px_-6px_rgba(79,124,255,0.55)]"
      : "bg-surface text-ink-muted ring-1 ring-hairline");

  return (
    <MobileShell>
      <MobileHeader
        title="Ask"
        subtitle="The right people are already listening"
        left={
          <Link
            to="/"
            aria-label="Back"
            className="grid h-9 w-9 place-items-center rounded-full bg-surface ring-1 ring-hairline active:scale-95"
          >
            <ChevronLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
          </Link>
        }
        right={
          <button type="button" disabled={!ready} onClick={() => m.mutate()} className={postBtnClass}>
            {m.isPending ? "Posting…" : "Post"}
          </button>
        }
      />

      {/* Constrained form — clear on laptop & phone (no fullscreen empty void) */}
      <div className="px-5 pb-28 pt-5 md:mx-auto md:max-w-3xl md:pb-12 md:pt-8">
        <div className="mx-auto w-full max-w-xl space-y-4">
          <div className="rounded-2xl border border-hairline bg-surface/60 p-4 shadow-sm md:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Community</p>
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="mt-2 flex w-full items-center justify-between rounded-xl border border-hairline bg-background px-3.5 py-3 text-left active:scale-[0.99]"
            >
              <span className="text-[14px] font-medium text-foreground">c/{community}</span>
              <span className="flex items-center gap-1.5 text-[12px] text-ink-muted">
                {communities.find((c) => c.slug === community)?.name ?? "Choose"}
                <ChevronDown strokeWidth={1.75} className="h-4 w-4" />
              </span>
            </button>
            {pickerOpen ? (
              <div className="mt-2 max-h-52 overflow-y-auto rounded-xl border border-hairline bg-background">
                {communities.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => {
                      setCommunity(c.slug);
                      setPickerOpen(false);
                    }}
                    className={
                      "flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[13.5px] hover:bg-surface " +
                      (c.slug === community ? "bg-orange/10 text-orange" : "text-foreground")
                    }
                  >
                    <span className="font-medium">c/{c.slug}</span>
                    <span className="text-[11px] text-ink-muted">{c.name}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-hairline bg-surface/60 p-4 shadow-sm md:p-5">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Question title
              </span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What do you want to ask?"
                className="mt-2 w-full rounded-xl border border-hairline bg-background px-3.5 py-3 text-[17px] font-semibold tracking-tight text-foreground placeholder:font-medium placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-orange/30"
              />
            </label>

            <label className="mt-4 block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Details
              </span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Add context — what you've tried, where you're stuck. Mentors answer faster with details."
                rows={6}
                className="mt-2 min-h-[140px] w-full resize-y rounded-xl border border-hairline bg-background px-3.5 py-3 text-[15px] leading-[1.55] text-foreground placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-orange/30 md:min-h-[180px]"
              />
            </label>

            {m.error ? (
              <p className="mt-3 rounded-lg bg-orange/10 px-3 py-2 text-[12px] text-orange">
                {friendlyErrorMessage(m.error, "Could not post. Try again.")}
              </p>
            ) : null}

            {/* Desktop / laptop: clear Post CTA under the form */}
            <button
              type="button"
              disabled={!ready}
              onClick={() => m.mutate()}
              className={
                "mt-5 hidden w-full rounded-full py-3.5 text-[15px] font-semibold active:scale-[0.99] disabled:cursor-not-allowed md:block " +
                (ready
                  ? "bg-gradient-to-r from-[#3b5bdb] via-[#4f7cff] to-[#7c8cff] text-white shadow-[0_10px_28px_-8px_rgba(79,124,255,0.55)]"
                  : "bg-background text-ink-muted ring-1 ring-hairline")
              }
            >
              {m.isPending ? "Posting…" : ready ? "Post question" : "Write your question to post"}
            </button>
          </div>
        </div>
      </div>

      {/* Phone: sticky Post */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-2 md:hidden">
        <div className="pointer-events-auto mx-auto w-full max-w-[430px]">
          <button
            type="button"
            disabled={!ready}
            onClick={() => m.mutate()}
            className={
              "w-full rounded-full py-3.5 text-[15px] font-semibold active:scale-[0.99] disabled:cursor-not-allowed " +
              (ready
                ? "bg-gradient-to-r from-[#3b5bdb] via-[#4f7cff] to-[#7c8cff] text-white shadow-[0_10px_28px_-8px_rgba(79,124,255,0.55)]"
                : "bg-surface text-ink-muted ring-1 ring-hairline")
            }
          >
            {m.isPending ? "Posting…" : ready ? "Post question" : "Write your question to post"}
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
