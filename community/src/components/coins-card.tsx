import { Sparkles, Gift } from "lucide-react";
import { IdentityAvatar, useIdentity } from "@/lib/identity";
import goldCoin from "@/assets/syncpedia-gold-coin.png";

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
    <div
      className={
        "relative isolate overflow-hidden rounded-[28px] border border-hairline p-5 text-white shadow-[0_20px_50px_-16px_rgba(0,0,0,0.55)] " +
        className
      }
      style={{
        background:
          "radial-gradient(120% 100% at 100% 0%, rgba(255,102,42,0.4) 0%, transparent 50%), radial-gradient(100% 80% at 0% 100%, rgba(0,0,0,0.25) 0%, transparent 55%), linear-gradient(145deg, #2a2a2a 0%, #1f1f1f 45%, #181818 100%)",
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full opacity-80"
        style={{ background: "radial-gradient(closest-side, rgba(255,102,42,0.35), transparent 70%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full opacity-50"
        style={{ background: "radial-gradient(closest-side, rgba(255,255,255,0.08), transparent 70%)" }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <img src={goldCoin} alt="" className="h-12 w-12 shrink-0 object-contain drop-shadow-[0_4px_12px_rgba(255,106,19,0.5)]" loading="eager" />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/90">
              Syncpedia Wallet
            </div>
            <div className="truncate text-[13px] font-medium text-white/80">{monthLabel} · Earn & withdraw</div>
          </div>
        </div>
        <Sparkles strokeWidth={1.5} className="h-4 w-4 shrink-0 text-amber-100/80" />
      </div>

      <div className="relative mt-6">
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">
          {showClaimable && balance === 0 ? "Ready to claim" : "Your balance"}
        </div>
        <div className="mt-1.5 flex flex-wrap items-end gap-x-3 gap-y-2">
          <div className="text-[40px] font-semibold leading-none tracking-tight tabular-nums text-white">
            {displayBalance.toLocaleString()}
          </div>
          {showClaimable ? (
            <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-orange px-3 py-1 text-[12px] font-bold text-white shadow-[0_4px_14px_-4px_rgba(255,106,19,0.6)]">
              +{claimable} claim
            </span>
          ) : null}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-white/60">
          <span className="font-medium text-white/80">
            ≈ ₹{(displayBalance / 10).toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </span>
          <span className="h-1 w-1 rounded-full bg-white/30" />
          <span>10 coins = ₹1</span>
          {claimableToday > 0 ? (
            <>
              <span className="h-1 w-1 rounded-full bg-white/30" />
              <span className="font-semibold text-orange-200">{claimableToday} more earnable today</span>
            </>
          ) : null}
        </div>
      </div>

      {showClaimable ? (
        <div className="relative mt-4 flex items-start gap-2.5 rounded-2xl border border-orange/35 bg-orange/15 px-3.5 py-3">
          <Gift className="mt-0.5 h-4 w-4 shrink-0 text-orange-200" />
          <p className="text-[12px] leading-relaxed text-white/90">
            Tap <span className="font-bold text-orange-100">+{claimable}</span> on home to claim your daily check-in — it adds to your wallet instantly.
          </p>
        </div>
      ) : null}

      <div className="relative mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">Member</div>
          <div className="mt-0.5 truncate text-[16px] font-semibold text-white">{displayName}</div>
          <div className="mt-0.5 truncate font-mono text-[11px] tracking-[0.1em] text-white/55">{id}</div>
        </div>
        <IdentityAvatar
          uniqueId={identity.uniqueId}
          icon={identity.icon}
          color={identity.color}
          className="h-12 w-12 shrink-0 ring-2 ring-orange/30"
        />
      </div>
    </div>
  );
}
