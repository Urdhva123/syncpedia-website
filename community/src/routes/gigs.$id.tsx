import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Clock, Loader2, MapPin, Share2, Wallet } from "lucide-react";
import { useState } from "react";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import { QuizGamingHeader, QuizGamingShell, QuizSectionTitle } from "@/components/quiz-gaming-ui";
import { MobileShell } from "@/components/mobile-shell";
import { getGig } from "@/lib/communities.functions";
import { pageHead } from "@/lib/seo";
import { SUPPORT_EMAIL } from "@/lib/site";

export const Route = createFileRoute("/gigs/$id")({
  head: ({ params }) =>
    pageHead({
      title: "Gig",
      description: "Gig details and apply on Syncpedia.",
      path: `/gigs/${params.id}`,
    }),
  notFoundComponent: () => (
    <MobileShell immersive className="quiz-arena">
      <div className="px-6 pt-20 text-center text-[#c8cdd8]">Gig not found.</div>
    </MobileShell>
  ),
  component: GigDetailPage,
});


function gigApplyMailto(title: string, id: string): string {
  const subject = encodeURIComponent(`Gig application: ${title}`);
  const body = encodeURIComponent(
    `Hi Syncpedia,\n\nI want to apply for this gig:\n${title}\n(id: ${id})\n\nMy Syncpedia profile / contact:\n`,
  );
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}

function GigDetailPage() {
  const { id } = Route.useParams();
  const [toast, setToast] = useState<string | null>(null);
  const fetch = useServerFn(getGig);
  const q = useQuery({ queryKey: ["gig", id], queryFn: () => fetch({ data: { id } }) });
  const gig = q.data;

  if (q.isLoading) {
    return (
      <MobileShell immersive className="quiz-arena">
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-orange-400" />
        </div>
      </MobileShell>
    );
  }
  if (!gig) throw notFound();

  return (
    <MobileShell immersive className="quiz-arena">
      <QuizGamingShell>
        <QuizGamingHeader
          title={gig.title}
          subtitle={gig.poster || "Syncpedia gig"}
          backTo="/quizzes"
          backSearch={{ tab: "gigs" }}
          right={
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setToast("Link copied");
              }}
              className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white"
              aria-label="Share"
            >
              <Share2 strokeWidth={1.75} className="h-4 w-4" />
            </button>
          }
        />

        {gig.image_url ? (
          <img src={gig.image_url} alt="" className="h-52 w-full object-cover" />
        ) : (
          <div className="grid h-40 place-items-center bg-gradient-to-br from-orange-600 to-amber-700 text-white">
            <Wallet className="h-14 w-14 opacity-90" />
          </div>
        )}

        <article className="px-5 pb-32 pt-5">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-orange-500/30 bg-orange-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-200">
              Live gig
            </span>
            {gig.community_slug ? (
              <Link
                to="/c/$slug"
                params={{ slug: gig.community_slug }}
                className="rounded-full border border-white/10 bg-white/8 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#c8cdd8]"
              >
                c/{gig.community_slug}
              </Link>
            ) : null}
          </div>

          <h1 className="mt-3 text-[26px] font-black leading-tight tracking-tight text-white">{gig.title}</h1>
          {gig.poster ? <p className="mt-1 text-[14px] text-[#c8cdd8]">Posted by {gig.poster}</p> : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-xl border border-orange-500/25 bg-orange-500/10 px-3 py-1.5 text-[13px] font-bold text-orange-100">
              {gig.pay > 0 ? `₹ ${gig.pay.toLocaleString("en-IN")}` : "Unpaid"}
            </span>
            {gig.coins > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-[13px] font-bold text-amber-100">
                <img src={goldCoin} alt="" className="h-3.5 w-3.5" />
                +{gig.coins} coins on delivery
              </span>
            ) : null}
          </div>

          <div className="mt-5 space-y-2">
            {gig.location ? (
              <p className="flex items-center gap-2 text-[13px] text-[#c8cdd8]">
                <MapPin className="h-4 w-4 shrink-0 text-orange-400" />
                {gig.location}
              </p>
            ) : null}
            {gig.duration ? (
              <p className="flex items-center gap-2 text-[13px] text-[#c8cdd8]">
                <Clock className="h-4 w-4 shrink-0 text-orange-400" />
                {gig.duration}
              </p>
            ) : null}
          </div>

          <section className="mt-6">
            <QuizSectionTitle>Brief</QuizSectionTitle>
            <div className="quiz-arena-card p-4">
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-[#c8cdd8]">
                {gig.description || "No brief yet."}
              </p>
            </div>
          </section>
        </article>

        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-7xl max-sm:max-w-[430px] border-t border-white/10 bg-[#1a1a26]/95 px-5 py-4 backdrop-blur pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#d0d0e0]">Pay</p>
              <p className="text-[20px] font-black text-white">
                {gig.pay > 0 ? `₹ ${gig.pay.toLocaleString("en-IN")}` : "Unpaid"}
              </p>
            </div>
            <a
              href={gigApplyMailto(gig.title, gig.id)}
              target="_blank"
              rel="noreferrer"
              className="quiz-arena-enter-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-[14px] font-bold text-white"
            >
              Apply for gig
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
          {toast ? <p className="mt-2 text-center text-[11px] text-[#d0d0e0]">{toast}</p> : null}
        </div>
      </QuizGamingShell>
    </MobileShell>
  );
}
