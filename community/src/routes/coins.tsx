import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ChevronLeft, ArrowDownLeft, Sparkles, Wallet, Banknote, X, Gift, Copy, Share2 } from "lucide-react";
import { useState } from "react";
import { MobileShell, MobileHeader } from "@/components/mobile-shell";
import { CoinsCard } from "@/components/coins-card";
import { useCoinDisplay } from "@/lib/use-coin-display";
import { useEarningsEnabled, useWithdrawEnabled } from "@/lib/use-feature-flags";
import { pageHead } from "@/lib/seo";
import { useIdentity } from "@/lib/identity";
import { inviteSharePath } from "@/lib/referral";
import { REFERRAL_BONUS_COINS } from "@/lib/coin-rewards";
import { shareUrl } from "@/lib/share";

export const Route = createFileRoute("/coins")({
  head: () =>
    pageHead({
      title: "Syncpedia Coins",
      description: "Earn and track Syncpedia coins from quizzes, gigs, events, and your welcome bonus.",
      path: "/coins",
    }),
  component: CoinsRouteGate,
});

const ACTION_LABELS: Record<string, string> = {
  signup: "Welcome bonus",
  "referral:joined": "Referral bonus",
  gigCompleted: "Gig completed",
  quizCompleted: "Quiz completed",
  quizPerfectBonus: "Perfect score bonus",
  eventAttended: "Event attended",
  eventHosted: "Event hosted",
  coursePaidEnrolled: "Paid course enrolled",
  courseFreeEnrolled: "Free course enrolled",
  courseCompleted: "Course completed",
  internshipApplied: "Internship applied",
};

function labelForAction(key: string): string {
  if (ACTION_LABELS[key]) return ACTION_LABELS[key];
  if (key.startsWith("referral:invitee:")) return "Friend joined via invite";
  if (key.startsWith("referral:")) return "Referral bonus";
  if (key.startsWith("daily:")) return "Daily check-in";
  if (key.startsWith("mission:quiz:")) return "Quiz mission";
  if (key.startsWith("mission:ask:")) return "Ask mission";
  if (key.startsWith("mission:event:")) return "Event mission";
  if (key.startsWith("mission:certify:")) return "Certification mission";
  if (key.startsWith("mission:all-complete:")) return "Perfect day bonus";
  if (key.endsWith(":top3")) return "Quiz top-3 bonus";
  if (key.endsWith(":perfect")) return "Perfect score bonus";
  if (key.startsWith("quiz:")) return "Quiz completed";
  return key;
}

function timeAgoShort(iso: string) {
  const d = Date.now() - new Date(iso).getTime();
  const m = Math.floor(d / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function CoinsPage() {
  const { balance, claimable, claimableToday, entries } = useCoinDisplay();
  const { uniqueId } = useIdentity();
  const me = uniqueId ?? "";
  const withdrawEnabled = useWithdrawEnabled();
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount, setAmount] = useState("");
  const [upi, setUpi] = useState("");
  const [submitted, setSubmitted] = useState<null | { coins: number; rupees: number; upi: string }>(null);
  const [referralHint, setReferralHint] = useState<string | null>(null);

  const MIN_WITHDRAW_COINS = 500;
  const coinsToWithdraw = Math.max(0, Math.floor(Number(amount) || 0));
  const rupees = coinsToWithdraw / 10;
  const canSubmit =
    coinsToWithdraw >= MIN_WITHDRAW_COINS &&
    coinsToWithdraw <= balance &&
    /^[\w.\-]{2,}@[\w.\-]{2,}$/.test(upi.trim());

  function handleWithdraw() {
    if (!canSubmit) return;
    setSubmitted({ coins: coinsToWithdraw, rupees, upi: upi.trim() });
    setAmount("");
  }

  async function shareReferral() {
    if (!me) {
      setReferralHint("Finish setup to share your invite");
      window.setTimeout(() => setReferralHint(null), 2500);
      return;
    }
    const url = inviteSharePath(me);
    const result = await shareUrl({
      title: "Join me on Syncpedia",
      text: `Join Syncpedia with my invite ${me} — we both get +${REFERRAL_BONUS_COINS} coins!`,
      url,
    });
    if (result === "shared") setReferralHint(`Shared — +${REFERRAL_BONUS_COINS} each when they join`);
    else if (result === "copied") setReferralHint("Invite link copied");
    else setReferralHint(url);
    window.setTimeout(() => setReferralHint(null), 3200);
  }

  async function copyReferralId() {
    if (!me) {
      setReferralHint("Finish setup to copy your ID");
      window.setTimeout(() => setReferralHint(null), 2500);
      return;
    }
    try {
      await navigator.clipboard.writeText(me);
      setReferralHint("ID copied — friends enter it on signup");
    } catch {
      setReferralHint(me);
    }
    window.setTimeout(() => setReferralHint(null), 2500);
  }

  return (
    <MobileShell className="earn-gold quiz-arena">
      <MobileHeader
        title="Coins"
        subtitle="Earn by learning, spend on boosts"
        className="!border-[rgba(232,197,71,0.16)] !bg-[#0a0a0a]/92"
        left={
          <Link
            to="/"
            aria-label="Back"
            className="grid h-9 w-9 place-items-center rounded-full border border-[rgba(232,197,71,0.28)] bg-[rgba(232,197,71,0.1)] text-[#e8c547] active:scale-95"
          >
            <ChevronLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
          </Link>
        }
        right={
          <button
            type="button"
            onClick={() => void shareReferral()}
            className="inline-flex items-center gap-1 rounded-full border border-[rgba(0,229,255,0.32)] bg-[rgba(0,229,255,0.1)] px-2.5 py-1.5 text-[11px] font-semibold text-[#00e5ff] active:scale-[0.97]"
            aria-label="Refer a friend"
          >
            <Gift strokeWidth={2} className="h-3.5 w-3.5" />
            Referral
          </button>
        }
      />

      <div className="px-5 pt-5 pb-8">
        <CoinsCard
          balance={balance}
          claimable={claimable}
          claimableToday={claimableToday}
        />

        {claimable > 0 ? (
          <Link
            to="/"
            className="mt-3 flex items-center gap-3 rounded-2xl border border-[var(--arena-gold)]/30 bg-[var(--arena-gold)]/12 px-4 py-3 active:opacity-90"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--arena-gold)] text-[#111]">
              <Gift strokeWidth={1.75} className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold text-[var(--arena-text)]">+{claimable} waiting on home</div>
              <div className="text-[11px] text-[var(--arena-muted)]">Claim your daily check-in to move coins into your wallet</div>
            </div>
            <span className="text-[12px] font-semibold text-[var(--arena-gold)]">Claim →</span>
          </Link>
        ) : null}

        {withdrawEnabled && (
        <button
          onClick={() => {
            setShowWithdraw(true);
            setSubmitted(null);
          }}
          className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--arena-border)] bg-[var(--arena-card)] px-4 py-3.5 text-left active:opacity-90"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--arena-gold)]/12 text-[var(--arena-gold)]">
              <Banknote strokeWidth={1.75} className="h-4 w-4" />
            </span>
            <div>
              <div className="text-[14px] font-semibold tracking-tight text-[var(--arena-text)]">
                Withdraw to UPI
              </div>
              <div className="text-[11px] text-[var(--arena-muted)]">
                10 coins = ₹1 · min {MIN_WITHDRAW_COINS} coins
              </div>
            </div>
          </div>
          <span className="text-[12px] font-medium text-[var(--arena-muted)]">Cash out →</span>
        </button>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Link
            to="/quizzes"
            search={{ tab: "quizzes" }}
            className="earn-gold-ghost flex items-center justify-center gap-2 rounded-2xl py-3 text-[13px] font-medium active:scale-[0.98]"
          >
            <Sparkles strokeWidth={1.75} className="h-4 w-4 text-[var(--arena-gold)]" />
            Earn from quizzes
          </Link>
          <Link
            to="/quizzes"
            search={{ tab: "gigs" }}
            className="quiz-arena-enter-btn flex items-center justify-center gap-2 rounded-2xl py-3 text-[13px] font-medium active:scale-[0.98]"
          >
            <Wallet strokeWidth={1.75} className="h-4 w-4" />
            Browse earnings
          </Link>
        </div>

        <div className="mt-5 rounded-[1.25rem] border border-[rgba(0,229,255,0.28)] bg-[rgba(36,16,74,0.72)] p-3.5 shadow-[0_0_24px_rgba(255,0,127,0.12)]">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[rgba(255,0,127,0.18)] text-[#ff4da6]">
              <Gift strokeWidth={2} className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold leading-tight text-white">
                Refer a friend and earn {REFERRAL_BONUS_COINS}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[rgba(210,200,255,0.7)]">
                You both get +{REFERRAL_BONUS_COINS} coins when they join with your ID
              </p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void copyReferralId()}
              className="earn-gold-ghost inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[12px] font-semibold active:scale-[0.98]"
            >
              <Copy strokeWidth={2} className="h-3.5 w-3.5" />
              {me || "Copy ID"}
            </button>
            <button
              type="button"
              onClick={() => void shareReferral()}
              className="quiz-arena-enter-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[12px] font-semibold active:scale-[0.98]"
            >
              <Share2 strokeWidth={2} className="h-3.5 w-3.5" />
              Share invite
            </button>
          </div>
          {referralHint ? (
            <p className="mt-2 text-center text-[12px] font-medium text-[#00e5ff]">{referralHint}</p>
          ) : null}
        </div>

        <div className="mt-7 flex items-center gap-3">
          <span className="text-[13px] font-medium uppercase tracking-[0.14em] text-[var(--arena-muted)]">
            Recent activity
          </span>
          <span className="h-px flex-1 bg-[var(--arena-border)]" />
        </div>

        <ul className="mt-2">
          {entries.length === 0 ? (
            <li className="py-6 text-center text-[12.5px] text-[var(--arena-muted)]">
              No coin activity yet. Your welcome bonus and any rewards will appear here.
            </li>
          ) : (
            entries.map((a) => (
              <li
                key={`${a.action_key}-${a.created_at}`}
                className="flex items-center justify-between gap-3 border-b border-[var(--arena-border)] py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--arena-gold)]/12 text-[var(--arena-gold)]">
                    <ArrowDownLeft strokeWidth={1.75} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-medium tracking-tight text-[var(--arena-text)]">
                      {labelForAction(a.action_key)}
                    </div>
                    <div className="text-[11px] text-[var(--arena-muted)]">{timeAgoShort(a.created_at)} ago</div>
                  </div>
                </div>
                <div className="shrink-0 text-[14px] font-semibold tabular-nums text-[var(--arena-gold)]">
                  +{a.amount}
                </div>
              </li>
            ))
          )}
        </ul>
      </div>

      {showWithdraw && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
          onClick={() => setShowWithdraw(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-[var(--arena-border)] bg-[#121212] p-5 pb-7 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="text-[16px] font-semibold tracking-tight text-[var(--arena-text)]">Withdraw coins</div>
              <button
                onClick={() => setShowWithdraw(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-[var(--arena-card)] text-[var(--arena-text)]"
              >
                <X strokeWidth={1.75} className="h-4 w-4" />
              </button>
            </div>

            {submitted ? (
              <div className="rounded-2xl border border-[var(--arena-border)] bg-[var(--arena-card)] p-4">
                <div className="text-[14px] font-semibold text-[var(--arena-gold)]">
                  Withdrawal requested ✓
                </div>
                <div className="mt-1 text-[12.5px] text-[var(--arena-muted)]">
                  ₹{submitted.rupees.toLocaleString(undefined, { maximumFractionDigits: 2 })}{" "}
                  ({submitted.coins} coins) to{" "}
                  <span className="font-medium text-[var(--arena-text)]">{submitted.upi}</span>.
                  Funds arrive within 24 hours.
                </div>
                <button
                  onClick={() => setShowWithdraw(false)}
                  className="quiz-arena-enter-btn mt-4 w-full rounded-xl py-3 text-[13.5px] font-medium"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-[var(--arena-border)] bg-[var(--arena-card)] p-4">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[var(--arena-muted)]">
                    <span>Balance</span>
                    <span>{balance.toLocaleString()} coins</span>
                  </div>

                  <label className="mt-3 block text-[11px] uppercase tracking-[0.14em] text-[var(--arena-muted)]">
                    Coins to withdraw
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`Min ${MIN_WITHDRAW_COINS}`}
                    className="mt-1 w-full rounded-xl border border-[var(--arena-border)] bg-[#0a0a0a] px-3 py-2.5 text-[15px] font-medium tabular-nums text-[var(--arena-text)] focus:outline-none"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[12px] text-[var(--arena-muted)]">
                    <span>You receive</span>
                    <span className="font-semibold text-[var(--arena-gold)]">
                      ₹{rupees.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <label className="mt-4 block text-[11px] uppercase tracking-[0.14em] text-[var(--arena-muted)]">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    value={upi}
                    onChange={(e) => setUpi(e.target.value)}
                    placeholder="yourname@upi"
                    className="mt-1 w-full rounded-xl border border-[var(--arena-border)] bg-[#0a0a0a] px-3 py-2.5 text-[14px] text-[var(--arena-text)] focus:outline-none"
                  />
                </div>

                {coinsToWithdraw > balance && (
                  <div className="mt-2 text-[12px] text-orange">
                    Amount exceeds your balance.
                  </div>
                )}

                <button
                  disabled={!canSubmit}
                  onClick={handleWithdraw}
                  className="quiz-arena-enter-btn mt-4 w-full rounded-xl py-3 text-[13.5px] font-medium disabled:opacity-40"
                >
                  Withdraw ₹
                  {rupees.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </button>
                <div className="mt-2 text-center text-[11px] text-[var(--arena-muted)]">
                  Conversion rate: 10 coins = ₹1
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </MobileShell>
  );
}

function CoinsRouteGate() {
  const earningsEnabled = useEarningsEnabled();
  if (!earningsEnabled) return <Navigate to="/" />;
  return <CoinsPage />;
}
