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
import { trackMetaPixel } from "@/components/meta-pixel";

export const Route = createFileRoute("/gigs/$id")({
  head: ({ params }) =>
    pageHead({
      title: "Gig",
      description: "Gig details and apply on Syncpedia.",
      path: `/gigs/${params.id}`,
    }),
  notFoundComponent: () => (
    <MobileShell immersive className="quiz-arena">
      <div className="px-6 pt-20 text-center text-[#5b6678]">Gig not found.</div>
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
          <Loader2 className="h-6 w-6 animate-spin text-[#5b6ceb]" />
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
              className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[#243447]"
              aria-label="Share"
            >
              <Share2 strokeWidth={1.75} className="h-4 w-4" />
            </button>
          }
        />

        {gig.image_url ? (
          <img src={gig.image_url} alt="" className="h-52 w-full object-cover" />
        ) : (
          <div className="grid h-40 place-items-center bg-gradient-to-br from-orange-600 to-amber-700 text-[#243447]">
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
                className="rounded-full border border-[rgba(70,90,140,0.14)] bg-[#e8eef4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#5b6678]"
              >
                c/{gig.community_slug}
              </Link>
            ) : null}
          </div>

          <h1 className="mt-3 text-[26px] font-black leading-tight tracking-tight text-[#243447]">{gig.title}</h1>
          {gig.poster ? <p className="mt-1 text-[14px] text-[#5b6678]">Posted by {gig.poster}</p> : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-xl border border-[#5b6ceb]/25 bg-[#5b6ceb]/10 px-3 py-1.5 text-[13px] font-bold text-[#5b6ceb]">
              {gig.pay > 0 ? `₹ ${gig.pay.toLocaleString("en-IN")}` : "Unpaid"}
            </span>
            {gig.coins > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-xl border border-[#d4a017]/30 bg-[#d4a017]/12 px-3 py-1.5 text-[13px] font-bold text-[#8a6a10]">
                <img src={goldCoin} alt="" className="h-3.5 w-3.5" />
                +{gig.coins} coins on delivery
              </span>
            ) : null}
          </div>

          <div className="mt-5 space-y-2">
            {gig.location ? (
              <p className="flex items-center gap-2 text-[13px] text-[#5b6678]">
                <MapPin className="h-4 w-4 shrink-0 text-[#5b6ceb]" />
                {gig.location}
              </p>
            ) : null}
            {gig.duration ? (
              <p className="flex items-center gap-2 text-[13px] text-[#5b6678]">
                <Clock className="h-4 w-4 shrink-0 text-[#5b6ceb]" />
                {gig.duration}
              </p>
            ) : null}
          </div>

          <section className="mt-6">
            <QuizSectionTitle>Brief</QuizSectionTitle>
            <div className="quiz-arena-card p-4">
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-[#5b6678]">
                {gig.description || "No brief yet."}
              </p>
            </div>
          </section>
        </article>

        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-7xl max-sm:max-w-[430px] border-t border-[rgba(70,90,140,0.14)] bg-[#f4f7fb]/95 px-5 py-4 backdrop-blur pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#d0d0e0]">Pay</p>
              <p className="text-[20px] font-black text-[#243447]">
                {gig.pay > 0 ? `₹ ${gig.pay.toLocaleString("en-IN")}` : "Unpaid"}
              </p>
            </div>
            <a
              href={gigApplyMailto(gig.title, gig.id)}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackMetaPixel("Contact", {
                  content_name: gig.title,
                  content_category: "gig",
                })
              }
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
