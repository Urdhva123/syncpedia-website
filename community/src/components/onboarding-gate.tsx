import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import {
  createProfile,
  getProfileByDevice,
  resumeProfileSession,
  authWithGoogle,
  relinkProfileByGmail,
  updateStudentCollege,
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
import { trackMetaPixel } from "@/components/meta-pixel";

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
  const saveStudentCollege = useServerFn(updateStudentCollege);
  const sendOtp = useServerFn(requestWhatsAppOtp);
  const checkOtp = useServerFn(verifyWhatsAppOtp);
  const fetchHub = useServerFn(getEngagementHub);
  const qc = useQueryClient();
  const { setUniqueId, applyAvatar } = useIdentity();
  const fetchProfileRef = useRef(fetchProfile);
  fetchProfileRef.current = fetchProfile;
  const otpFormRef = useRef<HTMLFormElement>(null);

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

  if (profile && profile.role === "student" && String(profile.college || "").trim().length < 2) {
    return (
      <CollegeRequiredGate
        error={error}
        submitting={submitting}
        onSave={async (college) => {
          setError(null);
          setSubmitting(true);
          try {
            const updated = await saveStudentCollege({
              data: { deviceKey: getOrCreateDeviceKey(), college },
            });
            saveProfile(updated);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save college");
          } finally {
            setSubmitting(false);
          }
        }}
      />
    );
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
    if (form.role === "student" && form.college.trim().length < 2) {
      setError("Please enter your college name.");
      return;
    }
    if (form.role === "professional" && !form.company.trim()) {
      setError("Please enter your company.");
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
        trackMetaPixel(
          "CompleteRegistration",
          { content_name: "app_signup", status: true },
          `reg_${result.profile.unique_id}`,
        );
        trackMetaPixel(
          "StartTrial",
          { content_name: "app_signup" },
          `trial_${result.profile.unique_id}`,
        );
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
        <AuthGateCard narrow>
          <form onSubmit={onSendPhone} className="onboard-form text-center">
            <LogoHalo size={72} className="mb-5" />
            <p className="onboard-eyebrow mx-auto">Sign in</p>
            <h2 className="mt-3 font-serif text-[28px] leading-tight tracking-tight text-foreground sm:text-[32px]">
              Continue with WhatsApp
            </h2>
            <p className="mx-auto mt-2 max-w-[280px] text-[14px] leading-relaxed text-ink-muted">
              We&apos;ll send a one-time code to your WhatsApp to sign in or create your account.
            </p>
            <div className="mt-7 space-y-3 text-left">
              <Field label="Mobile number">
                <div className="onboard-phone">
                  <span className="onboard-phone-cc" aria-hidden>
                    +91
                  </span>
                  <input
                    autoFocus
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="9876543210"
                    value={form.mobile}
                    onChange={(e) => update("mobile", e.target.value.replace(/[^\d+\s-]/g, "").slice(0, 16))}
                    className="onboard-input"
                    aria-label="10-digit mobile number"
                  />
                </div>
              </Field>
              <p className="text-[12px] font-medium text-ink-muted">Use your 10-digit Indian mobile. OTP arrives on WhatsApp.</p>
              {error && <p className="text-sm font-medium text-destructive">{error}</p>}
              {whatsappFailCount > 0 && whatsappFailCount < 2 ? (
                <p className="text-[12px] font-medium text-ink-muted">
                  Attempt {whatsappFailCount}/2 failed. Try again — Google unlocks after 2 failures.
                </p>
              ) : null}
            </div>
            <button type="submit" disabled={submitting} className="onboard-primary-btn mt-6">
              <WhatsAppMark />
              {submitting ? "Sending code…" : "Send WhatsApp code"}
            </button>
            <div className="onboard-trust">
              <span>
                <ShieldCheck className="h-3 w-3 text-forest" strokeWidth={2.4} />
                Code on WhatsApp
              </span>
              <span>No password needed</span>
            </div>
            {showGoogleFallback && googleEnabled ? (
              <div className="mt-5 space-y-2">
                <p className="text-center text-[12px] font-medium text-ink-muted">
                  WhatsApp failed twice — continue with Google
                </p>
                <GoogleContinueButton
                  variant="brand"
                  disabled={submitting}
                  onSuccess={handleGoogleCredential}
                  onError={() => setError("Google sign-in was cancelled or failed.")}
                />
              </div>
            ) : null}
          </form>
        </AuthGateCard>
      </OnboardingShell>
    );
  }

  if (screen === "otp") {
    return (
      <OnboardingShell onBack={() => setScreen("phone")}>
        <AuthGateCard narrow>
          <form ref={otpFormRef} onSubmit={onVerifyOtp} className="onboard-form text-center">
            <LogoHalo size={64} className="mb-5" />
            <p className="onboard-eyebrow mx-auto">WhatsApp code</p>
            <h2 className="mt-3 font-serif text-[28px] leading-tight tracking-tight text-foreground sm:text-[32px]">
              Enter OTP
            </h2>
            <p className="mx-auto mt-2 max-w-[300px] text-[14px] leading-relaxed text-ink-muted">
              Check WhatsApp on <span className="font-medium text-foreground">{form.mobile}</span>
              {otpExpiresIn > 0 ? ` · expires in about ${Math.ceil(otpExpiresIn / 60)} min` : ""}.
            </p>
            <div className="mt-7 space-y-3 text-left">
              <Field label="6-digit code">
                <OtpBoxes
                  value={otpCode}
                  onChange={(next) => {
                    setOtpCode(next);
                    if (next.length === 6 && !submitting) {
                      otpFormRef.current?.requestSubmit();
                    }
                  }}
                />
              </Field>
              {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            </div>
            <button type="submit" disabled={submitting} className="onboard-primary-btn mt-6">
              {submitting ? "Verifying…" : "Verify & continue"}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => requestCode(form.mobile)}
              className="mt-4 w-full text-center text-[13px] font-semibold text-primary underline"
            >
              Resend code
            </button>
            {whatsappFailCount > 0 && whatsappFailCount < 2 ? (
              <p className="mt-3 text-center text-[12px] font-medium text-ink-muted">
                Attempt {whatsappFailCount}/2 failed. Try again — Google unlocks after 2 failures.
              </p>
            ) : null}
            {showGoogleFallback && googleEnabled ? (
              <div className="mt-5 space-y-2">
                <p className="text-center text-[12px] font-medium text-ink-muted">
                  WhatsApp failed twice — continue with Google
                </p>
                <GoogleContinueButton
                  variant="brand"
                  disabled={submitting}
                  onSuccess={handleGoogleCredential}
                  onError={() => setError("Google sign-in was cancelled or failed.")}
                />
              </div>
            ) : null}
          </form>
        </AuthGateCard>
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
        <AuthGateCard narrow>
      <form onSubmit={step === 2 ? onSubmit : goNext} className="onboard-form">
        <LogoHalo size={56} className="mb-4" />
        <h2 className="text-center font-serif text-[26px] leading-tight tracking-tight text-foreground sm:text-[28px]">
          {step === 0 ? "What interests you?" : step === 1 ? "About you" : "Almost there"}
        </h2>
        <p className="mt-2 text-center text-[14px] leading-relaxed text-ink-muted">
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
                        ? "border-primary bg-primary/12 shadow-[0_6px_16px_rgba(91,108,235,0.16)]"
                        : "border-hairline bg-card hover:border-primary/40"
                    }`}
                  >
                    <span
                      className={`grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br ${it.gradient} text-xl`}
                    >
                      {it.emoji}
                    </span>
                    <span className="text-[10px] font-medium leading-tight text-foreground">{it.label}</span>
                    {active && (
                      <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-white">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-center text-[11px] font-medium text-ink-muted">{interests.length}/3 selected (min)</p>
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
                className={`onboard-input ${googleVerified ? "truncate" : ""}`}
              />
            </Field>
            {googleVerified ? (
              <p className="text-[12px] font-medium text-forest">✓ Verified with Google</p>
            ) : (
              <p className="text-[12px] font-medium text-forest">✓ WhatsApp verified · {form.mobile}</p>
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
            <p className="text-[11px] font-medium text-ink-muted">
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
                className="onboard-input"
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
                  <Field label="College *">
                    <input
                      required
                      minLength={2}
                      maxLength={120}
                      placeholder="Your college / university"
                      value={form.college}
                      onChange={(e) => update("college", e.target.value)}
                      className="onboard-input"
                      aria-required="true"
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

        {error && <p className="mt-3 text-sm font-medium text-destructive">{error}</p>}

        <button type="submit" disabled={submitting} className="onboard-primary-btn mt-6">
          {step === 0 ? "Continue" : step === 1 ? "Next" : submitting ? "Setting up…" : "Enter Syncpedia"}
        </button>
      </form>
      </AuthGateCard>
    </OnboardingShell>
  );
}

function AuthResolvingSplash() {
  return (
    <div
      className="syncpedia-splash-3d fixed inset-0 z-[100] grid place-items-center bg-background"
      aria-live="polite"
      aria-busy="true"
      suppressHydrationWarning
    >
      <div className="onboard-auth-ambient" aria-hidden>
        <div className="onboard-auth-glow-a" />
        <div className="onboard-auth-glow-b" />
      </div>
      <div className="relative flex flex-col items-center gap-6">
        <SyncpediaLogo size={96} animate3d />
        <div className="h-1.5 w-28 overflow-hidden rounded-full bg-primary/10">
          <div className="syncpedia-splash-bar h-full w-1/2 rounded-full bg-gradient-to-r from-[#4f63d8] via-primary to-forest" />
        </div>
      </div>
    </div>
  );
}

function AuthGateCard({
  children,
  narrow,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) {
  return (
    <div
      className={
        "social-card onboard-auth-card w-full overflow-hidden rounded-[28px] px-6 py-8 sm:rounded-[32px] sm:px-10 sm:py-10 " +
        (narrow ? "onboard-auth-card--narrow mx-auto max-sm:max-w-[380px]" : "")
      }
    >
      {children}
    </div>
  );
}

function LogoHalo({ size, className = "" }: { size: number; className?: string }) {
  return (
    <div className={`onboard-logo-halo mx-auto ${className}`.trim()}>
      <SyncpediaLogo size={size} animate3d rounded="xl" />
    </div>
  );
}

function WhatsAppMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden>
      <path
        fill="currentColor"
        d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2m0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.54-3.7 8.24-8.23 8.24m4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.17-.48-.29"
      />
    </svg>
  );
}

function OtpBoxes({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const active = Math.min(value.length, 5);
  return (
    <div className="onboard-otp">
      <div className="onboard-otp-boxes" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            className={
              "onboard-otp-box" +
              (value[i] ? " is-filled" : "") +
              (i === active ? " is-active" : "")
            }
          >
            {value[i] ?? ""}
          </span>
        ))}
      </div>
      <input
        className="onboard-otp-input"
        autoFocus
        required
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={value}
        aria-label="6-digit WhatsApp code"
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      />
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
  return (
    <div className="welcome-luxury fixed inset-0 z-[100] flex flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain text-foreground touch-pan-y">
      <div className="onboard-auth-ambient" aria-hidden>
        <div className="onboard-auth-glow-a" />
        <div className="onboard-auth-glow-b" />
        <div className="onboard-auth-glow-c" />
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-10 lg:px-16">
        <div className="welcome-luxury-card social-card onboard-auth-card w-full max-w-6xl overflow-hidden rounded-[28px] max-sm:max-w-[380px] sm:rounded-[32px] lg:max-w-7xl">
          <div className="px-6 pb-8 pt-8 sm:grid sm:grid-cols-2 sm:items-center sm:gap-12 sm:px-12 sm:pb-14 sm:pt-14 lg:gap-16 lg:px-16">
            <div className="text-center sm:text-left">
              <LogoHalo size={88} className="mb-5 sm:!mx-0 sm:mb-7" />
              <p className="onboard-eyebrow mx-auto sm:mx-0">
                <Sparkles className="h-3 w-3" strokeWidth={2.4} />
                Community
              </p>
              <p className="mt-4 font-serif text-[36px] leading-none tracking-tight sm:text-[52px] lg:text-[62px]">
                <span className="text-foreground">Welcome</span>
                <span className="text-primary">!</span>
              </p>
              <p className="mx-auto mt-4 max-w-[280px] text-[14px] leading-relaxed text-ink-muted sm:mx-0 sm:mt-5 sm:max-w-md sm:text-[17px]">
                Learn tech, earn coins, and climb the leaderboard with your community.
              </p>
            </div>

            <div>
            <div className="mt-8 space-y-4 sm:mt-0">
              <p className="text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-primary sm:text-left">
                Start here
              </p>
              <button
                type="button"
                onClick={onWhatsApp}
                disabled={submitting}
                className="onboard-primary-btn onboard-primary-btn--hero"
              >
                <WhatsAppMark />
                Continue with WhatsApp
              </button>
              <div className="onboard-trust">
                <span>
                  <ShieldCheck className="h-3 w-3 text-forest" strokeWidth={2.4} />
                  OTP, no password
                </span>
                <span>Takes about 30 seconds</span>
              </div>

              {showGoogleFallback ? (
                <>
                  <p className="text-center text-[12px] font-medium text-ink-muted">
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
                <p className="text-center text-[12px] font-medium text-ink-muted">
                  Attempt {failCount}/2 failed. Keep trying WhatsApp — Google unlocks after 2
                  failures.
                </p>
              ) : null}
            </div>

            {error ? <p className="mt-4 text-center text-sm font-medium text-destructive">{error}</p> : null}

            <p className="mt-6 border-t border-hairline pt-4 text-center text-[11px] leading-relaxed text-ink-muted sm:text-left">
              By continuing you agree to Syncpedia&apos;s{" "}
              <Link to="/terms" className="text-primary underline underline-offset-2">
                Terms
              </Link>{" "}
              and{" "}
              <Link to="/privacy" className="text-primary underline underline-offset-2">
                Privacy Policy
              </Link>
              .
            </p>
            </div>
          </div>
        </div>
      </div>

      <footer className="relative pb-[max(env(safe-area-inset-bottom),20px)] text-center text-[11px] font-medium text-ink-muted">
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
    <div className="welcome-luxury fixed inset-0 z-[100] flex flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain text-foreground touch-pan-y">
      <div className="onboard-auth-ambient" aria-hidden>
        <div className="onboard-auth-glow-a" />
        <div className="onboard-auth-glow-b" />
      </div>

      <header className="relative flex min-w-0 items-center gap-3 px-4 pb-2 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="onboard-back-btn"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.25} />
          </button>
        )}
        {progress != null && total != null && (
          <div className="flex min-w-0 flex-1 gap-1.5 pr-1">
            {Array.from({ length: total }, (_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full ${i < progress ? "bg-primary" : "bg-primary/15"}`}
              />
            ))}
          </div>
        )}
      </header>

      <div className="relative mx-auto flex w-full min-w-0 max-w-md flex-1 flex-col items-center justify-center px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-2 md:max-w-2xl lg:max-w-3xl md:px-8">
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
    border-radius: 0.85rem;
    border: 1.5px solid rgba(70, 90, 140, 0.28);
    background: var(--card, #fbfcfe);
    padding: 0.75rem 0.9rem;
    font-size: 16px;
    font-weight: 500;
    color: var(--foreground, #243447);
    outline: none;
    box-shadow: 0 4px 14px rgba(55, 70, 110, 0.08);
    -webkit-appearance: none;
    appearance: none;
  }
  .onboard-input::placeholder {
    color: var(--ink-muted, #7a8699);
    opacity: 1;
    font-weight: 450;
  }
  .onboard-input:focus {
    border-color: var(--primary, #5b6ceb);
    background: #ffffff;
    box-shadow: 0 0 0 3px rgba(91, 108, 235, 0.18), 0 6px 16px rgba(55, 70, 110, 0.10);
  }
  .onboard-input:disabled,
  .onboard-input[readonly] {
    background: var(--muted, #e8eef4);
    color: var(--foreground, #243447);
    opacity: 1;
  }
  .onboard-input option {
    color: var(--foreground, #243447);
    background: var(--card, #fbfcfe);
  }
`;

function CollegeRequiredGate({
  error,
  submitting,
  onSave,
}: {
  error: string | null;
  submitting: boolean;
  onSave: (college: string) => void | Promise<void>;
}) {
  const [college, setCollege] = useState("");

  return (
    <OnboardingShell>
      <AuthGateCard>
        <form
          className="onboard-form"
          onSubmit={(e) => {
            e.preventDefault();
            const value = college.trim();
            if (value.length < 2) {
              return;
            }
            void onSave(value);
          }}
        >
          <p className="onboard-eyebrow">Required</p>
          <h2 className="mt-3 font-serif text-[28px] leading-tight tracking-tight text-foreground sm:text-[32px]">
            Add your college
          </h2>
          <p className="mt-2 max-w-[320px] text-[14px] leading-relaxed text-ink-muted">
            Students need to share their college so we can keep your profile complete.
          </p>
          <div className="mt-7 space-y-3 text-left">
            <Field label="College / university *">
              <input
                autoFocus
                required
                minLength={2}
                maxLength={120}
                placeholder="Your college / university"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="onboard-input"
                aria-required="true"
              />
            </Field>
            {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
            <button type="submit" disabled={submitting} className="onboard-primary-btn mt-3">
              {submitting ? "Saving…" : "Save and continue"}
            </button>
          </div>
        </form>
      </AuthGateCard>
    </OnboardingShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[12px] font-semibold tracking-wide text-foreground/80">
        {label}
      </span>
      {children}
    </label>
  );
}
