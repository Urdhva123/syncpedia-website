import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Flame, Target, Trophy } from "lucide-react";
import goldCoin from "@/assets/syncpedia-gold-coin.png";
import {
  createProfile,
  getProfileByDevice,
  resumeProfileSession,
  authWithGoogle,
  relinkProfileByGmail,
  type DbProfile,
} from "@/lib/profiles.functions";
import { restoreUserSession, logoutUserSession } from "@/lib/auth-session.functions";
import { requestWhatsAppOtp, verifyWhatsAppOtp } from "@/lib/auth-whatsapp.functions";
import { useIdentity, avatarPrefsFromProfile } from "@/lib/identity";
import { GoogleContinueButton, useGoogleAuth } from "@/components/google-auth";
import { SyncpediaLogo, SyncpediaWordmark } from "@/components/syncpedia-logo";
import {
  DEVICE_KEY,
  INTERESTS_KEY,
  SIGNED_OUT_EVENT,
  OPEN_ONBOARDING_EVENT,
  clearSignedOutFlag,
  consumeForceOnboarding,
  getOrCreateDeviceKey,
  isSignedOut,
  readCachedProfile,
  readVerifiedGmail,
  readVerifiedMobile,
  persistProfileCache,
} from "@/lib/session";
import { getEngagementHub } from "@/lib/engagement.functions";
import { prefetchEngagementHub } from "@/lib/engagement-sync";
import { prefetchQuestionsFeed } from "@/lib/questions-feed-client";
import {
  captureReferralFromUrl,
  clearStoredReferral,
  normalizeReferralId,
  readStoredReferral,
  writeStoredReferral,
} from "@/lib/referral";
import { REFERRAL_BONUS_COINS } from "@/lib/coin-rewards";

const INTERESTS: Interest[] = [
  { id: "tech", label: "Technology", emoji: "💻", gradient: "from-sky-400 to-indigo-500" },
  { id: "career", label: "Career", emoji: "💼", gradient: "from-amber-400 to-orange-500" },
  { id: "startup", label: "Startups", emoji: "🚀", gradient: "from-fuchsia-400 to-pink-500" },
  { id: "design", label: "Design", emoji: "🎨", gradient: "from-rose-400 to-red-500" },
  { id: "finance", label: "Finance", emoji: "📈", gradient: "from-emerald-400 to-teal-500" },
  { id: "ai", label: "AI & ML", emoji: "🧠", gradient: "from-violet-400 to-purple-600" },
  { id: "gaming", label: "Gaming", emoji: "🎮", gradient: "from-cyan-400 to-blue-500" },
  { id: "news", label: "News", emoji: "📰", gradient: "from-yellow-400 to-amber-500" },
  { id: "sports", label: "Sports", emoji: "🏆", gradient: "from-lime-400 to-green-500" },
  { id: "travel", label: "Travel", emoji: "🌍", gradient: "from-teal-400 to-cyan-500" },
  { id: "wellness", label: "Wellness", emoji: "🌱", gradient: "from-green-400 to-emerald-500" },
  { id: "music", label: "Music", emoji: "🎧", gradient: "from-pink-400 to-fuchsia-500" },
];

type Screen = "welcome" | "phone" | "otp" | "signup";
type Step = 0 | 1 | 2;
type Interest = { id: string; label: string; emoji: string; gradient: string };

export function OnboardingGate() {
  const [mounted, setMounted] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>("welcome");
  const [step, setStep] = useState<Step>(0);
  const [interests, setInterests] = useState<string[]>([]);
  const [otpCode, setOtpCode] = useState("");
  const [phoneSession, setPhoneSession] = useState<string | null>(null);
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [googleVerified, setGoogleVerified] = useState(false);
  const [googleSub, setGoogleSub] = useState<string | null>(null);
  const [whatsappFailCount, setWhatsappFailCount] = useState(0);
  const googleEnabled = Boolean(useGoogleAuth().clientId);
  const showGoogleFallback = whatsappFailCount >= 2;

  const [form, setForm] = useState({
    name: "",
    mobile: "",
    gmail: "",
    year: "1st year",
    college: "",
    role: "student" as "student" | "professional",
    company: "",
    branch: "B.Tech",
    department: "",
    referredBy: "",
  });

  const fetchProfile = useServerFn(getProfileByDevice);
  const resumeProfile = useServerFn(resumeProfileSession);
  const restoreSession = useServerFn(restoreUserSession);
  const logoutSession = useServerFn(logoutUserSession);
  const submitProfile = useServerFn(createProfile);
  const submitGoogle = useServerFn(authWithGoogle);
  const submitRelinkGmail = useServerFn(relinkProfileByGmail);
  const sendOtp = useServerFn(requestWhatsAppOtp);
  const checkOtp = useServerFn(verifyWhatsAppOtp);
  const fetchHub = useServerFn(getEngagementHub);
  const qc = useQueryClient();
  const { setUniqueId, applyAvatar } = useIdentity();
  const fetchProfileRef = useRef(fetchProfile);
  fetchProfileRef.current = fetchProfile;

  // Capture ?ref=SP-XXXX from invite links so both get +50 on signup
  useEffect(() => {
    const fromUrl = captureReferralFromUrl();
    const stored = fromUrl || readStoredReferral();
    if (stored) {
      setForm((f) => (f.referredBy ? f : { ...f, referredBy: stored }));
    }
  }, []);
  const resumeProfileRef = useRef(resumeProfile);
  resumeProfileRef.current = resumeProfile;

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    prefetchQuestionsFeed(qc);
    if (isSignedOut()) {
      document.documentElement.removeAttribute("data-auth-resolving");
      return;
    }
    if (readCachedProfile()) {
      document.documentElement.removeAttribute("data-auth-resolving");
    }
  }, [qc]);

  const gateOpen = authReady && !profile;

  useEffect(() => {
    if (!gateOpen) {
      document.documentElement.removeAttribute("data-auth-gate");
      return;
    }

    const scrollY = window.scrollY;
    document.documentElement.setAttribute("data-auth-gate", "open");
    document.body.style.top = `-${scrollY}px`;

    return () => {
      document.documentElement.removeAttribute("data-auth-gate");
      document.body.style.top = "";
      window.scrollTo(0, scrollY);
    };
  }, [gateOpen]);

  function applyProfile(p: DbProfile) {
    persistProfileCache(p);
    setUniqueId(p.unique_id);
    const prefs = avatarPrefsFromProfile(p);
    applyAvatar(prefs.icon, prefs.color);
    setProfile(p);
    prefetchEngagementHub(qc, p.unique_id, fetchHub);
  }

  const saveProfile = applyProfile;

  function isProfile(p: unknown): p is DbProfile {
    return !!p && typeof p === "object" && "unique_id" in p && "device_key" in p;
  }

  useEffect(() => {
    const onSignedOut = () => {
      setProfile(null);
      setScreen("welcome");
      setStep(0);
      setInterests([]);
      setPhoneSession(null);
      setOtpCode("");
      setGoogleVerified(false);
      setGoogleSub(null);
      setWhatsappFailCount(0);
      setError(null);
      setForm({
        name: "",
        mobile: "",
        gmail: "",
        year: "1st year",
        college: "",
        role: "student",
        company: "",
        branch: "B.Tech",
        department: "",
      });
    };
    const onOpenOnboarding = () => {
      setProfile(null);
      setScreen("welcome");
      setStep(0);
      setAuthReady(true);
      document.documentElement.setAttribute("data-auth-gate", "open");
    };
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    window.addEventListener(OPEN_ONBOARDING_EVENT, onOpenOnboarding);
    return () => {
      window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
      window.removeEventListener(OPEN_ONBOARDING_EVENT, onOpenOnboarding);
    };
  }, []);

  // Hydration-safe: never flip mounted/profile in useLayoutEffect (can race hydration → #418).
  // First client paint must match SSR splash; resume cache on the next effect tick.
  useEffect(() => {
    setMounted(true);
    if (isSignedOut()) {
      setAuthReady(true);
      document.documentElement.removeAttribute("data-auth-resolving");
      return;
    }
    const cached = readCachedProfile();
    if (cached && !consumeForceOnboarding()) {
      setUniqueId(cached.unique_id);
      const prefs = avatarPrefsFromProfile(cached);
      applyAvatar(prefs.icon, prefs.color);
      setProfile(cached);
      setAuthReady(true);
      document.documentElement.removeAttribute("data-auth-resolving");
      prefetchEngagementHub(qc, cached.unique_id, fetchHub);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mounted) return;

    let alive = true;
    const forceOnboarding = false; // already consumed in layout effect when cache hit

    async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
      return Promise.race([
        p.then((v) => v as T | null).catch(() => null),
        new Promise<null>((r) => setTimeout(() => r(null), ms)),
      ]);
    }

    async function bootstrap() {
      if (isSignedOut()) {
        setProfile(null);
        setAuthReady(true);
        document.documentElement.removeAttribute("data-auth-resolving");
        return;
      }

      const cached = readCachedProfile();
      // Show UI immediately — never hold splash on network
      if (cached) {
        applyProfile(cached);
      }
      setAuthReady(true);
      document.documentElement.removeAttribute("data-auth-resolving");

      const fromCookie = await withTimeout(restoreSession(), 2000);
      if (!alive) return;
      if (fromCookie) {
        clearSignedOutFlag();
        if (fromCookie.device_key) {
          try {
            localStorage.setItem(DEVICE_KEY, fromCookie.device_key);
          } catch {
            /* ignore */
          }
        }
        applyProfile(fromCookie);
        return;
      }

      const key = getOrCreateDeviceKey();
      const mobileHint = cached?.mobile ?? readVerifiedMobile() ?? undefined;
      const gmailHint = cached?.gmail ?? readVerifiedGmail() ?? undefined;

      try {
        const serverProfile = await withTimeout(
          fetchProfileRef.current({
            data: {
              deviceKey: key,
              uniqueId: cached?.unique_id,
              mobile: mobileHint,
              gmail: gmailHint,
            },
          }),
          3500,
        );
        if (!alive || isSignedOut()) return;

        if (serverProfile) {
          applyProfile(serverProfile);
          return;
        }

        if (mobileHint) {
          const byMobile = await withTimeout(
            resumeProfileRef.current({ data: { deviceKey: key, mobile: mobileHint } }),
            2500,
          );
          if (!alive || isSignedOut()) return;
          if (byMobile) {
            applyProfile(byMobile);
            return;
          }
        }

        if (cached) {
          applyProfile(cached);
        }
      } catch {
        if (!alive || isSignedOut()) return;
        if (cached) applyProfile(cached);
      } finally {
        if (alive) {
          setAuthReady(true);
          document.documentElement.removeAttribute("data-auth-resolving");
        }
      }
    }

    void bootstrap();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  // Client-only chrome: SSR + first paint must be null (matches AppMobileChrome).
  // Rendering splash in SSR HTML caused React #418 when client tree diverged.
  if (!mounted) return null;

  if (!authReady && !profile) {
    return <AuthResolvingSplash />;
  }

  if (profile) return null;

  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v as never }));

  async function requestCode(mobile: string) {
    setError(null);
    setSubmitting(true);
    try {
      const result = await sendOtp({ data: { mobile } });
      setForm((f) => ({ ...f, mobile: result.mobile }));
      setOtpExpiresIn(result.expiresInSec);
      setOtpCode("");
      setScreen("otp");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send WhatsApp code";
      setError(msg);
      setWhatsappFailCount((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleCredential(credential: string) {
    setError(null);
    setSubmitting(true);
    try {
      const result = await submitGoogle({ data: { deviceKey: getOrCreateDeviceKey(), credential } });
      if (result.status === "logged_in") {
        saveProfile(result.profile);
        return;
      }
      setGoogleVerified(true);
      setGoogleSub(result.googleSub);
      setPhoneSession(null);
      setForm((f) => ({ ...f, gmail: result.gmail, name: result.name || f.name }));
      setScreen("signup");
      setStep(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function onSendPhone(e: React.FormEvent) {
    e.preventDefault();
    const digits = form.mobile.replace(/\D/g, "");
    if (digits.length < 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }
    await requestCode(form.mobile);
  }

  async function onVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(otpCode.replace(/\D/g, ""))) {
      setError("Enter the 6-digit code from WhatsApp");
      return;
    }
    setSubmitting(true);
    try {
      const result = await checkOtp({
        data: {
          mobile: form.mobile,
          code: otpCode,
          deviceKey: getOrCreateDeviceKey(),
        },
      });
      if (result.status === "logged_in") {
        saveProfile(result.profile);
        return;
      }
      setPhoneSession(result.phoneSession);
      setForm((f) => ({ ...f, mobile: result.mobile }));
      setScreen("signup");
      setStep(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify code");
      setWhatsappFailCount((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  }

  function goNext(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (step === 0) {
      if (interests.length < 3) return setError("Pick at least 3 interests");
      setStep(1);
      return;
    }
    if (step === 1) {
      if (!form.name.trim()) return setError("Please enter your name");
      if (googleVerified) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.gmail)) {
          return setError("Please enter a valid email");
        }
      } else if (form.gmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.gmail)) {
        return setError("Please enter a valid email or leave it blank");
      }
      if (form.referredBy.trim() && !normalizeReferralId(form.referredBy)) {
        return setError("Referral must be a Syncpedia ID like SP-XXXXXX");
      }
      if (form.referredBy.trim()) {
        writeStoredReferral(form.referredBy);
      }
      setStep(2);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!phoneSession && !googleSub) {
      setError("Verify with WhatsApp or Google first.");
      setScreen("welcome");
      return;
    }
    setSubmitting(true);
    try {
      const key = getOrCreateDeviceKey();
      const referredBy =
        normalizeReferralId(form.referredBy) || readStoredReferral() || undefined;
      const payload =
        form.role === "professional"
          ? {
              deviceKey: key,
              name: form.name,
              mobile: form.mobile,
              phoneSession: phoneSession ?? undefined,
              gmail: form.gmail.trim() || undefined,
              googleSub: googleSub ?? undefined,
              role: "professional" as const,
              company: form.company,
              referredBy,
            }
          : {
              deviceKey: key,
              name: form.name,
              mobile: form.mobile,
              phoneSession: phoneSession ?? undefined,
              gmail: form.gmail.trim() || undefined,
              googleSub: googleSub ?? undefined,
              role: "student" as const,
              year: form.year,
              college: form.college,
              branch: form.branch,
              department: form.department,
              referredBy,
            };
      const result = await submitProfile({ data: payload });
      if (result.status === "existing") {
        if (googleSub && form.gmail.trim()) {
          const relinked = await submitRelinkGmail({
            data: { deviceKey: key, gmail: form.gmail, googleSub },
          });
          if (relinked) {
            saveProfile(relinked);
            return;
          }
        }
        setError("An account already exists. Try WhatsApp OTP or Google sign-in again.");
        setScreen("welcome");
        setPhoneSession(null);
        return;
      }
      if (result.status === "created") {
        try {
          localStorage.setItem(INTERESTS_KEY, JSON.stringify(interests));
        } catch {
          /* ignore */
        }
        clearStoredReferral();
        saveProfile(result.profile);
        return;
      }
      if (isProfile(result)) {
        try {
          localStorage.setItem(INTERESTS_KEY, JSON.stringify(interests));
        } catch {
          /* ignore */
        }
        clearStoredReferral();
        saveProfile(result);
        return;
      }
      setError("Something went wrong. Please try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSubmitting(false);
    }
  }

  if (screen === "welcome") {
    return (
      <WelcomeScreen
        error={error}
        submitting={submitting}
        failCount={whatsappFailCount}
        showGoogleFallback={showGoogleFallback && googleEnabled}
        onWhatsApp={() => {
          setError(null);
          setScreen("phone");
        }}
        onGoogle={handleGoogleCredential}
        onGoogleError={() => {
          setError("Google sign-in was cancelled or failed.");
        }}
      />
    );
  }

  if (screen === "phone") {
    return (
      <OnboardingShell onBack={() => setScreen("welcome")}>
        <form onSubmit={onSendPhone} className="onboard-form">
          <SyncpediaLogo size={64} className="mx-auto mb-5" rounded="xl" />
          <h2 className="font-serif text-[26px] leading-tight tracking-tight text-white sm:text-[28px]">
            Continue with WhatsApp
          </h2>
          <p className="mt-2 text-[14px] text-white/70">
            We&apos;ll send a one-time code to your WhatsApp to sign in or create your account.
          </p>
          <div className="mt-6 space-y-3">
            <Field label="Mobile number">
              <input
                autoFocus
                required
                inputMode="tel"
                placeholder="9876543210"
                value={form.mobile}
                onChange={(e) => update("mobile", e.target.value)}
                className="onboard-input"
              />
            </Field>
            {error && <p className="text-sm text-rose-300">{error}</p>}
            {whatsappFailCount > 0 && whatsappFailCount < 2 ? (
              <p className="text-[12px] text-white/50">
                Attempt {whatsappFailCount}/2 failed. Try again — Google unlocks after 2 failures.
              </p>
            ) : null}
          </div>
          <button type="submit" disabled={submitting} className="onboard-primary mt-6 w-full">
            {submitting ? "Sending code…" : "Send WhatsApp code"}
          </button>
          {showGoogleFallback && googleEnabled ? (
            <div className="mt-5 space-y-2">
              <p className="text-center text-[12px] text-white/50">WhatsApp failed twice — continue with Google</p>
              <GoogleContinueButton
                variant="brand"
                disabled={submitting}
                onSuccess={handleGoogleCredential}
                onError={() => setError("Google sign-in was cancelled or failed.")}
              />
            </div>
          ) : null}
        </form>
      </OnboardingShell>
    );
  }

  if (screen === "otp") {
    return (
      <OnboardingShell onBack={() => setScreen("phone")}>
        <form onSubmit={onVerifyOtp} className="onboard-form">
          <SyncpediaLogo size={64} className="mx-auto mb-5" rounded="xl" />
          <h2 className="font-serif text-[26px] leading-tight tracking-tight text-white sm:text-[28px]">
            Enter OTP
          </h2>
          <p className="mt-2 text-[14px] text-white/70">
            Check WhatsApp on <span className="font-medium text-white">{form.mobile}</span>
            {otpExpiresIn > 0 ? ` · code expires in about ${Math.ceil(otpExpiresIn / 60)} min` : ""}.
          </p>
          <div className="mt-6 space-y-3">
            <Field label="6-digit code">
              <input
                autoFocus
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="onboard-input tracking-[0.35em]"
              />
            </Field>
            {error && <p className="text-sm text-rose-300">{error}</p>}
          </div>
          <button type="submit" disabled={submitting} className="onboard-primary mt-6 w-full">
            {submitting ? "Verifying…" : "Verify & continue"}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => requestCode(form.mobile)}
            className="mt-4 w-full text-center text-[13px] font-medium text-white/70 underline"
          >
            Resend code
          </button>
          {whatsappFailCount > 0 && whatsappFailCount < 2 ? (
            <p className="mt-3 text-center text-[12px] text-white/50">
              Attempt {whatsappFailCount}/2 failed. Try again — Google unlocks after 2 failures.
            </p>
          ) : null}
          {showGoogleFallback && googleEnabled ? (
            <div className="mt-5 space-y-2">
              <p className="text-center text-[12px] text-white/50">WhatsApp failed twice — continue with Google</p>
              <GoogleContinueButton
                variant="brand"
                disabled={submitting}
                onSuccess={handleGoogleCredential}
                onError={() => setError("Google sign-in was cancelled or failed.")}
              />
            </div>
          ) : null}
        </form>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      onBack={() => {
        if (step === 0) {
          setScreen("otp");
        } else {
          setStep((s) => (s === 2 ? 1 : 0) as Step);
        }
      }}
      progress={step + 1}
      total={3}
    >
      <form onSubmit={step === 2 ? onSubmit : goNext} className="onboard-form">
        <SyncpediaLogo size={56} className="mx-auto mb-4" rounded="xl" />
        <h2 className="font-serif text-[26px] leading-tight tracking-tight text-white sm:text-[28px]">
          {step === 0 ? "What interests you?" : step === 1 ? "About you" : "Almost there"}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-white/70">
          {step === 0
            ? "Pick a few topics — we'll tailor your feed."
            : step === 1
              ? googleVerified
                ? "Confirm your name and email from Google."
                : "Tell us your name. Email is optional."
              : googleVerified
                ? "Add your mobile and profile details."
                : "Add your profile details. Your WhatsApp number is already verified."}
        </p>

        {step === 0 ? (
          <div className="mt-6">
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {INTERESTS.map((it) => {
                const active = interests.includes(it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() =>
                      setInterests((cur) =>
                        cur.includes(it.id) ? cur.filter((x) => x !== it.id) : [...cur, it.id],
                      )
                    }
                    className={`relative flex flex-col items-center gap-1 rounded-2xl border p-2 transition ${
                      active
                        ? "border-white/50 bg-white/15"
                        : "border-white/15 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <span
                      className={`grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br ${it.gradient} text-xl`}
                    >
                      {it.emoji}
                    </span>
                    <span className="text-[10px] font-medium leading-tight text-white">{it.label}</span>
                    {active && (
                      <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-white text-[10px] font-bold text-forest">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-center text-[11px] text-white/50">{interests.length}/3 selected (min)</p>
          </div>
        ) : step === 1 ? (
          <div className="mt-6 space-y-3">
            <Field label="Full name">
              <input
                autoFocus
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                className="onboard-input"
              />
            </Field>
            <Field label={googleVerified ? "Email" : "Email (optional)"}>
              <input
                type="email"
                required={googleVerified}
                readOnly={googleVerified}
                value={form.gmail}
                onChange={(e) => update("gmail", e.target.value)}
                className={`onboard-input ${googleVerified ? "truncate opacity-80" : ""}`}
              />
            </Field>
            {googleVerified ? (
              <p className="text-[12px] text-emerald-200/90">✓ Verified with Google</p>
            ) : (
              <p className="text-[12px] text-emerald-200/90">✓ WhatsApp verified · {form.mobile}</p>
            )}
            <Field label={`Referral ID (optional · +${REFERRAL_BONUS_COINS} coins each)`}>
              <input
                value={form.referredBy}
                onChange={(e) => update("referredBy", e.target.value.toUpperCase())}
                placeholder="SP-XXXXXX"
                autoCapitalize="characters"
                className="onboard-input"
                maxLength={16}
              />
            </Field>
            <p className="text-[11px] text-white/45">
              Got an invite? Enter their Syncpedia ID — you both earn +{REFERRAL_BONUS_COINS} coins.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <Field label="Mobile number">
              <input
                autoFocus={!phoneSession}
                required
                readOnly={!!phoneSession}
                inputMode="tel"
                placeholder="+91 98765 43210"
                value={form.mobile}
                onChange={(e) => update("mobile", e.target.value)}
                className={`onboard-input ${phoneSession ? "opacity-80" : ""}`}
              />
            </Field>
            <Field label="I am a">
              <select
                value={form.role}
                onChange={(e) => update("role", e.target.value)}
                className="onboard-input"
              >
                <option value="student">Student</option>
                <option value="professional">Working professional</option>
              </select>
            </Field>
            {form.role === "student" ? (
              <>
                <div className="onboard-grid-2">
                  <Field label="Year">
                    <select
                      value={form.year}
                      onChange={(e) => update("year", e.target.value)}
                      className="onboard-input"
                    >
                      <option>1st year</option>
                      <option>2nd year</option>
                      <option>3rd year</option>
                      <option>4th year</option>
                      <option>Passed out</option>
                    </select>
                  </Field>
                  <Field label="College">
                    <input
                      required
                      value={form.college}
                      onChange={(e) => update("college", e.target.value)}
                      className="onboard-input"
                    />
                  </Field>
                </div>
                <div className="onboard-grid-2">
                  <Field label="Branch">
                    <select
                      value={form.branch}
                      onChange={(e) => update("branch", e.target.value)}
                      className="onboard-input"
                    >
                      <option>B.Tech</option>
                      <option>M.Tech</option>
                      <option>BBA</option>
                      <option>MBA</option>
                      <option>BCA</option>
                      <option>MCA</option>
                      <option>B.Sc</option>
                      <option>Other</option>
                    </select>
                  </Field>
                  <Field label="Department">
                    <input
                      placeholder="e.g. CSE"
                      value={form.department}
                      onChange={(e) => update("department", e.target.value)}
                      className="onboard-input"
                    />
                  </Field>
                </div>
              </>
            ) : (
              <Field label="Company">
                <input
                  required
                  value={form.company}
                  onChange={(e) => update("company", e.target.value)}
                  className="onboard-input"
                />
              </Field>
            )}
          </div>
        )}

        {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}

        <button type="submit" disabled={submitting} className="onboard-primary mt-6 w-full">
          {step === 0 ? "Continue" : step === 1 ? "Next" : submitting ? "Setting up…" : "Enter Syncpedia"}
        </button>
      </form>
    </OnboardingShell>
  );
}

function AuthResolvingSplash() {
  return (
    <div
      className="syncpedia-splash-3d fixed inset-0 z-[100] grid place-items-center bg-[#0c0e1a]"
      aria-live="polite"
      aria-busy="true"
      suppressHydrationWarning
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4f7cff]/15 blur-3xl" />
        <div className="absolute left-[35%] top-[40%] h-52 w-52 rounded-full bg-[#e879f9]/12 blur-3xl" />
      </div>
      <div className="relative flex flex-col items-center gap-6">
        <SyncpediaLogo size={96} animate3d />
        <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
          <div className="syncpedia-splash-bar h-full w-1/2 rounded-full bg-gradient-to-r from-[#4f7cff] via-[#e879f9] to-[#4f7cff]" />
        </div>
      </div>
    </div>
  );
}

function WelcomeScreen({
  error,
  submitting,
  failCount,
  showGoogleFallback,
  onWhatsApp,
  onGoogle,
  onGoogleError,
}: {
  error: string | null;
  submitting: boolean;
  failCount: number;
  showGoogleFallback: boolean;
  onWhatsApp: () => void;
  onGoogle: (credential: string) => void;
  onGoogleError: () => void;
}) {
  const perks = [
    {
      key: "coins",
      title: "50 coins",
      subtitle: "Welcome bonus",
      icon: (
        <img src={goldCoin} alt="" className="h-[18px] w-[18px] object-contain" aria-hidden />
      ),
      accent: "from-fuchsia-400/25 to-purple-500/10",
    },
    {
      key: "streak",
      title: "Daily streaks",
      subtitle: "Grow rewards",
      icon: <Flame className="h-[18px] w-[18px] text-orange" strokeWidth={2} />,
      accent: "from-violet-400/25 to-fuchsia-500/10",
    },
    {
      key: "quiz",
      title: "Tech quizzes",
      subtitle: "Learn & earn",
      icon: <Target className="h-[18px] w-[18px] text-emerald-300" strokeWidth={2} />,
      accent: "from-blue-400/25 to-indigo-500/10",
    },
    {
      key: "rank",
      title: "Rank up",
      subtitle: "Leaderboard",
      icon: <Trophy className="h-[18px] w-[18px] text-amber-200" strokeWidth={2} />,
      accent: "from-sky-400/20 to-blue-500/10",
    },
  ] as const;

  return (
    <div className="welcome-luxury fixed inset-0 z-[100] flex flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain text-white touch-pan-y">
      {/* Saturn space-dark glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[#0c0e1a]" />
        <div className="absolute -left-24 -top-28 h-80 w-80 rounded-full bg-[#e879f9]/12 blur-3xl" />
        <div className="absolute -right-16 top-[35%] h-72 w-72 rounded-full bg-[#1e3a5f]/40 blur-3xl" />
        <div className="absolute bottom-[-8%] left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#e879f9]/08 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #a855f7 1px, transparent 0)`,
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-10 lg:px-16">
        {/* Mobile: app card · Laptop: full-page website panel */}
        <div className="welcome-luxury-card w-full max-w-6xl overflow-hidden rounded-[28px] border border-[#e879f9]/25 bg-[#15182b]/88 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl max-sm:max-w-[380px] sm:rounded-[32px] sm:border-[#e879f9]/20 sm:bg-[#15182b]/75 sm:shadow-[0_32px_100px_rgba(0,0,0,0.45)] lg:max-w-7xl">
          <div className="px-6 pb-7 pt-8 sm:grid sm:grid-cols-2 sm:items-center sm:gap-12 sm:px-12 sm:pb-14 sm:pt-14 lg:gap-16 lg:px-16">
            <div className="text-center sm:text-left">
              <SyncpediaLogo
                size={88}
                animate3d
                className="mx-auto mb-5 sm:mx-0 sm:mb-7"
              />
              <p className="font-serif text-[34px] leading-none tracking-tight sm:text-[48px] lg:text-[58px]">
                <span className="text-white">Welcome</span>
                <span className="text-[#e879f9]">!</span>
              </p>
              <p className="mx-auto mt-3 max-w-[280px] text-[13px] leading-relaxed text-white/60 sm:mx-0 sm:mt-5 sm:max-w-md sm:text-[17px]">
                Learn tech, earn coins, and climb the leaderboard with your community.
              </p>
            </div>

            <div>
            <div className="mt-7 space-y-2.5 sm:mt-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:space-y-0">
              {perks.map((perk) => (
                <div
                  key={perk.key}
                  className="flex items-center gap-3 rounded-2xl border border-[#e879f9]/15 bg-[#1c2140]/90 px-3.5 py-3"
                >
                  <span
                    className={
                      "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ring-1 ring-[#e879f9]/20 " +
                      perk.accent
                    }
                  >
                    {perk.icon}
                  </span>
                  <div className="min-w-0 text-left">
                    <p className="truncate text-[14px] font-semibold leading-tight text-white">
                      {perk.title}
                    </p>
                    <p className="truncate text-[11px] leading-tight text-[#e879f9]/75">
                      {perk.subtitle}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7 space-y-3">
              <button
                type="button"
                onClick={onWhatsApp}
                disabled={submitting}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#4f7cff] px-5 text-[15px] font-semibold text-white shadow-[0_8px_28px_rgba(79,124,255,0.4)] transition active:scale-[0.98] hover:brightness-105 disabled:opacity-60"
              >
                Continue with WhatsApp
              </button>

              {showGoogleFallback ? (
                <>
                  <p className="text-center text-[12px] text-white/50">
                    WhatsApp failed twice — continue with Google
                  </p>
                  <GoogleContinueButton
                    variant="brand"
                    disabled={submitting}
                    onSuccess={onGoogle}
                    onError={onGoogleError}
                  />
                </>
              ) : failCount > 0 ? (
                <p className="text-center text-[12px] text-white/45">
                  Attempt {failCount}/2 failed. Keep trying WhatsApp — Google unlocks after 2
                  failures.
                </p>
              ) : null}
            </div>

            {error ? <p className="mt-4 text-center text-sm text-rose-300">{error}</p> : null}

            <p className="mt-6 text-center text-[11px] leading-relaxed text-white/40 sm:text-left">
              By continuing you agree to Syncpedia&apos;s{" "}
              <Link to="/terms" className="text-[#e879f9]/90 underline underline-offset-2">
                Terms
              </Link>{" "}
              and{" "}
              <Link to="/privacy" className="text-[#e879f9]/90 underline underline-offset-2">
                Privacy Policy
              </Link>
              .
            </p>
            </div>
          </div>
        </div>
      </div>

      <footer className="relative pb-[max(env(safe-area-inset-bottom),20px)] text-center text-[11px] text-white/30">
        © Syncpedia Technologies Pvt Ltd 2026
      </footer>
    </div>
  );
}


function OnboardingShell({
  children,
  onBack,
  progress,
  total,
}: {
  children: React.ReactNode;
  onBack?: () => void;
  progress?: number;
  total?: number;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[#0c0e1a] text-white touch-pan-y">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-20 top-0 h-64 w-64 rounded-full bg-[#e879f9]/12 blur-3xl" />
        <div className="absolute bottom-1/4 -left-16 h-56 w-56 rounded-full bg-[#e879f9]/10 blur-3xl" />
      </div>

      <header className="relative flex min-w-0 items-center gap-3 px-4 pb-2 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-lg text-white/90"
            aria-label="Back"
          >
            ←
          </button>
        )}
        {progress != null && total != null && (
          <div className="flex min-w-0 flex-1 gap-1.5 pr-1">
            {Array.from({ length: total }, (_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full ${i < progress ? "bg-[#e879f9]" : "bg-white/15"}`}
              />
            ))}
          </div>
        )}
      </header>

      <div className="relative mx-auto flex w-full min-w-0 max-w-md flex-1 flex-col px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-2 md:max-w-2xl lg:max-w-3xl md:px-8">
        {children}
      </div>
      <style>{onboardStyles}</style>
    </div>
  );
}

const onboardStyles = `
  .onboard-form {
    width: 100%;
    min-width: 0;
    max-width: 100%;
  }
  .onboard-grid-2 {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
    min-width: 0;
  }
  @media (min-width: 400px) {
    .onboard-grid-2 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .onboard-input {
    box-sizing: border-box;
    display: block;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    border-radius: 0.75rem;
    border: 1px solid rgba(255,255,255,0.18);
    background: rgba(255,255,255,0.08);
    padding: 0.65rem 0.85rem;
    font-size: 16px;
    color: white;
    outline: none;
    -webkit-appearance: none;
    appearance: none;
  }
  .onboard-input::placeholder { color: rgba(255,255,255,0.35); }
  .onboard-input:focus { border-color: rgba(249,115,22,0.7); background: rgba(255,255,255,0.12); }
  .onboard-input option { color: #111; background: #fff; }
  .onboard-primary {
    box-sizing: border-box;
    width: 100%;
    max-width: 100%;
    border-radius: 9999px;
    background: #e879f9;
    padding: 0.85rem 1rem;
    font-size: 0.9375rem;
    font-weight: 600;
    color: white;
    transition: opacity 0.15s;
  }
  .onboard-primary:hover:not(:disabled) { background: #ea580c; }
  .onboard-primary:disabled { opacity: 0.55; }
`;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[12px] font-medium text-white/60">{label}</span>
      {children}
    </label>
  );
}
