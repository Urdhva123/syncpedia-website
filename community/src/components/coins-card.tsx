import { Sparkles, Gift } from "lucide-react";
import { IdentityAvatar, useIdentity } from "@/lib/identity";
import goldCoin from "@/assets/syncpedia-gold-coin.png";

/** ISO/IEC 7810 ID-1 — same proportions as a physical credit card. */
const CARD_ASPECT = "85.6 / 53.98";

export function CoinsCard({
  name,
  balance = 0,
  claimable = 0,
  claimableToday = 0,
  className = "",
}: {
  name?: string;
  balance?: number;
  claimable?: number;
  claimableToday?: number;
  className?: string;
}) {
  const identity = useIdentity();
  const displayName = name ?? "Member";
  const id = identity.uniqueId ?? "SP-XXXXXX";
  const showClaimable = claimable > 0;
  const displayBalance = showClaimable && balance === 0 ? claimable : balance;
  const monthLabel = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className={className}>
      <div
        className="relative isolate mx-auto w-full max-w-[380px] overflow-hidden rounded-[18px] border border-white/10 text-white shadow-[0_16px_40px_-14px_rgba(0,0,0,0.55)] coins-wallet-card"
        style={{
          aspectRatio: CARD_ASPECT,
          background:
            "radial-gradient(120% 100% at 100% 0%, rgba(255,102,42,0.38) 0%, transparent 48%), radial-gradient(90% 70% at 0% 100%, rgba(0,0,0,0.28) 0%, transparent 55%), linear-gradient(145deg, #2a2a2a 0%, #1f1f1f 45%, #181818 100%)",
        }}
      >
        <div
          aria-hidden
          className="coins-wallet-glow pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full opacity-80"
          style={{ background: "radial-gradient(closest-side, rgba(255,102,42,0.32), transparent 70%)" }}
        />

        <div className="relative flex h-full flex-col justify-between px-4 py-3.5 sm:px-5 sm:py-4">
          {/* Top — brand row */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={goldCoin}
                alt=""
                className="h-8 w-8 shrink-0 object-contain drop-shadow-[0_3px_8px_rgba(255,106,19,0.45)] sm:h-9 sm:w-9"
                loading="eager"
              />
              <div className="min-w-0">
                <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/90 sm:text-[10px]">
                  Syncpedia Wallet
                </div>
                <div className="truncate text-[11px] font-medium text-white/70 sm:text-[12px]">
                  {monthLabel} · Earn & withdraw
                </div>
              </div>
            </div>
            <Sparkles strokeWidth={1.5} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-100/75" />
          </div>

          {/* Middle — balance */}
          <div className="min-w-0">
            <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/45 sm:text-[10px]">
              {showClaimable && balance === 0 ? "Ready to claim" : "Your balance"}
            </div>
            <div className="mt-0.5 flex flex-wrap items-end gap-x-2 gap-y-1">
              <div className="text-[32px] font-semibold leading-none tracking-tight tabular-nums text-white sm:text-[36px]">
                {displayBalance.toLocaleString()}
              </div>
              {showClaimable ? (
                <span className="mb-0.5 inline-flex items-center rounded-full bg-orange px-2 py-0.5 text-[10px] font-bold text-white">
                  +{claimable} claim
                </span>
              ) : null}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-white/55 sm:text-[11px]">
              <span className="font-medium text-white/75">
                ≈ ₹{(displayBalance / 10).toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
              <span className="text-white/25">·</span>
              <span>10 coins = ₹1</span>
              {claimableToday > 0 ? (
                <>
                  <span className="text-white/25">·</span>
                  <span className="font-semibold text-orange-200">
                    {claimableToday} more earnable today
                  </span>
                </>
              ) : null}
            </div>
          </div>

          {/* Bottom — member strip (chip-style) */}
          <div className="flex items-end justify-between gap-2 border-t border-white/10 pt-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-[8px] font-semibold uppercase tracking-[0.14em] text-white/40 sm:text-[9px]">
                Member
              </div>
              <div className="mt-0.5 truncate text-[13px] font-semibold text-white sm:text-[14px]">
                {displayName}
              </div>
              <div className="mt-0.5 truncate font-mono text-[10px] tracking-[0.08em] text-white/50">
                {id}
              </div>
            </div>
            <IdentityAvatar
              uniqueId={identity.uniqueId}
              icon={identity.icon}
              color={identity.color}
              className="h-9 w-9 shrink-0 ring-1 ring-[rgba(232,197,71,0.35)] sm:h-10 sm:w-10"
            />
          </div>
        </div>
      </div>

      {showClaimable ? (
        <div className="mx-auto mt-3 flex max-w-[380px] items-start gap-2 rounded-2xl border border-orange/30 bg-orange/10 px-3.5 py-2.5">
          <Gift className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
          <p className="text-[12px] leading-relaxed text-[#5b6678]">
            Tap <span className="font-semibold text-[#243447]">+{claimable}</span> on home to claim
            your daily check-in — it adds to your wallet instantly.
          </p>
        </div>
      ) : null}
    </div>
  );
}
