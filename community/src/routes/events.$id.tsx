import { createFileRoute, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Loader2, Share2 } from "lucide-react";
import { useState } from "react";
import { useDeviceKey } from "@/lib/use-device-key";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import { QuizGamingHeader, QuizGamingShell } from "@/components/quiz-gaming-ui";
import { MobileShell } from "@/components/mobile-shell";
import { EventDetailView, eventSubtitle } from "@/components/event-detail-view";
import { getEvent, getMyEventRegistration, registerForEvent } from "@/lib/communities.functions";
import { useIdentity } from "@/lib/identity";
import { useCoinBalance } from "@/lib/use-coin-balance";
import { pageHead } from "@/lib/seo";
import { isEventPast } from "@/lib/event-time";
import { triggerCoinBurst } from "@/lib/coin-burst-events";

const DEVICE_KEY = "syncpedia_device_key";

export const Route = createFileRoute("/events/$id")({
  head: ({ params }) =>
    pageHead({
      title: "Event",
      description: "Event details and RSVP on Syncpedia.",
      path: `/events/${params.id}`,
    }),
  notFoundComponent: () => (
    <MobileShell immersive className="quiz-arena">
      <div className="px-6 pt-20 text-center text-[#5b6678]">Event not found.</div>
    </MobileShell>
  ),
  component: EventDetailPage,
});

function EventDetailPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const identity = useIdentity();
  const { refetch: refetchCoins } = useCoinBalance();
  const [toast, setToast] = useState<string | null>(null);

  const fetchEvent = useServerFn(getEvent);
  const fetchReg = useServerFn(getMyEventRegistration);
  const rsvp = useServerFn(registerForEvent);

  const { deviceKey, hydrated: deviceHydrated } = useDeviceKey();

  const eventQ = useQuery({
    queryKey: ["event", id],
    queryFn: () => fetchEvent({ data: { id } }),
  });

  const regQ = useQuery({
    queryKey: ["event-reg", id, deviceKey],
    queryFn: () => fetchReg({ data: { eventId: id, deviceKey } }),
    enabled: deviceHydrated && !!deviceKey,
  });

  const rsvpM = useMutation({
    mutationFn: () => rsvp({ data: { eventId: id, deviceKey } }),
    onSuccess: (res) => {
      setToast(res.message);
      qc.invalidateQueries({ queryKey: ["event-reg", id] });
      refetchCoins();
      triggerCoinBurst(Number(res.registration?.coins_credited || 0));
    },
    onError: (err) => {
      setToast(err instanceof Error ? err.message : "Could not register.");
    },
  });

  const event = eventQ.data;
  if (eventQ.isLoading) {
    return (
      <MobileShell immersive className="quiz-arena">
        <div className="grid place-items-center py-24 text-[#5b6678]">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
        </div>
      </MobileShell>
    );
  }
  if (!event) throw notFound();

  const registration = regQ.data;
  const isFree = event.price <= 0;
  const isConfirmed = registration?.status === "confirmed";
  const isPending = registration?.status === "pending_payment";
  const ended = isEventPast(event.starts_at);
  const subtitle = eventSubtitle(event.starts_at, event.location);

  const footer = (
    <div className="px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {!identity.uniqueId && !ended ? (
        <p className="mb-2 text-center text-[11px] text-[#5b6678]">Sign in to RSVP</p>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#5b6678]">Ticket</p>
          <p className="text-[20px] font-black tracking-tight text-[#243447]">
            {isFree ? "Free" : `₹ ${event.price.toLocaleString("en-IN")}`}
            {!isFree ? <span className="text-[12px] font-normal text-[#5b6678]"> onwards</span> : null}
          </p>
          {event.coins > 0 && !ended ? (
            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#8a6a10]">
              <img src={goldCoin} alt="" className="h-3 w-3 object-contain" />
              +{event.coins} coins {isFree ? "on RSVP" : "after verify"}
            </p>
          ) : null}
        </div>
        {ended ? (
          <button
            type="button"
            disabled
            className="shrink-0 rounded-xl border border-[rgba(70,90,140,0.14)] bg-[#e8eef4] px-5 py-2.5 text-[13px] font-bold text-[#5b6678]"
          >
            Event ended
          </button>
        ) : isConfirmed || isPending ? (
          <button
            type="button"
            disabled
            className="shrink-0 rounded-xl border border-[rgba(70,90,140,0.14)] bg-[#e8eef4] px-5 py-2.5 text-[13px] font-bold text-[#5b6678]"
          >
            {isConfirmed ? "Registered" : "Pending"}
          </button>
        ) : (
          <button
            type="button"
            disabled={!deviceKey || !identity.uniqueId || rsvpM.isPending}
            onClick={() => rsvpM.mutate()}
            className="quiz-arena-enter-btn shrink-0 rounded-xl px-5 py-2.5 text-[13px] font-bold text-white disabled:opacity-40"
          >
            {rsvpM.isPending ? "…" : isFree ? "RSVP free" : "Buy tickets"}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <MobileShell immersive className="quiz-arena">
      <QuizGamingShell>
        <QuizGamingHeader
          title={event.title}
          subtitle={subtitle}
          backTo="/communities"
          backSearch={{ tab: "events" }}
          right={
            <button
              type="button"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: event.title, url: window.location.href }).catch(() => {});
                } else {
                  navigator.clipboard?.writeText(window.location.href);
                  setToast("Link copied");
                }
              }}
              className="grid h-9 w-9 place-items-center rounded-full border border-[rgba(70,90,140,0.14)] bg-white text-[#243447]"
              aria-label="Share"
            >
              <Share2 strokeWidth={1.75} className="h-[16px] w-[16px]" />
            </button>
          }
        />

        <EventDetailView
          variant="arena"
          title={event.title}
          description={event.description}
          image_url={event.image_url}
          starts_at={event.starts_at}
          location={event.location}
          hosted_by={event.hosted_by}
          map_url={event.map_url}
          price={event.price}
          coins={event.coins}
          showTitle={false}
          fixedFooter
          className="pb-4"
          footer={footer}
        />

        <div className="space-y-3 px-4 pb-8">
          {isConfirmed ? (
            <div className="flex items-start gap-2 rounded-[1.25rem] border border-[#2f7a6e]/25 bg-[#2f7a6e]/10 p-4 text-[13px] text-[#243447]">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2f7a6e]" />
              <div>
                <p className="font-bold text-[#2f7a6e]">You&apos;re registered</p>
                {registration.coins_credited > 0 ? (
                  <p className="mt-0.5 text-[#5b6678]">+{registration.coins_credited} coins added.</p>
                ) : null}
              </div>
            </div>
          ) : null}
          {isPending ? (
            <div className="rounded-[1.25rem] border border-[#5b6ceb]/25 bg-[#5b6ceb]/10 p-4 text-[13px] text-[#243447]">
              <p className="font-bold text-[#5b6ceb]">
                Payment pending — pay ₹{registration.price_snapshot.toLocaleString("en-IN")} to confirm
              </p>
            </div>
          ) : null}
          {toast ? <p className="text-center text-[12px] text-[#5b6678]">{toast}</p> : null}
        </div>
      </QuizGamingShell>
    </MobileShell>
  );
}
