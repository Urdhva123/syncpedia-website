import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Loader2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useDeviceKey } from "@/lib/use-device-key";
import { CertificationClassroomView } from "@/components/certification-classroom";
import { CertificationDetailView } from "@/components/certification-detail-view";
import { MobileShell } from "@/components/mobile-shell";
import {
  ActionToast,
  isProfileSetupError,
  ProfileRequiredPrompt,
} from "@/components/profile-required-prompt";
import {
  confirmCoursePayment,
  enrollInCourse,
  getCourse,
  getMyCourseEnrollment,
  startCourseCheckout,
} from "@/lib/communities.functions";
import { useServerProfile, ensureDeviceProfileLinked, readCachedProfileHints } from "@/lib/use-server-profile";
import { certificationMeta } from "@/lib/certification-meta";
import { useIdentity } from "@/lib/identity";
import { DEVICE_KEY, openOnboarding, readCachedProfile } from "@/lib/session";
import { getProfileByDevice, resumeProfileSession } from "@/lib/profiles.functions";
import { useCoinBalance } from "@/lib/use-coin-balance";
import { pageHead } from "@/lib/seo";
import { trackMetaPixel } from "@/components/meta-pixel";
import { triggerCoinBurst } from "@/lib/coin-burst-events";
import { openRazorpayCheckout, loadRazorpay } from "@/lib/razorpay-checkout";

export const Route = createFileRoute("/courses/$id")({
  head: ({ params }) =>
    pageHead({
      title: "Certification",
      description: "Certification program details on Syncpedia.",
      path: `/courses/${params.id}`,
    }),
  notFoundComponent: () => (
    <MobileShell immersive>
      <div className="px-6 pt-20 text-center text-ink-muted">Certification not found.</div>
    </MobileShell>
  ),
  component: CertificationDetailPage,
});

function CertificationDetailPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const identity = useIdentity();
  const { refetch: refetchCoins } = useCoinBalance();
  const [toast, setToast] = useState<string | null>(null);
  const [inClassroom, setInClassroom] = useState(false);

  const fetchCourse = useServerFn(getCourse);
  const fetchEnroll = useServerFn(getMyCourseEnrollment);
  const fetchProfile = useServerFn(getProfileByDevice);
  const resumeProfile = useServerFn(resumeProfileSession);
  const enroll = useServerFn(enrollInCourse);
  const startCheckout = useServerFn(startCourseCheckout);
  const confirmPay = useServerFn(confirmCoursePayment);

  const { deviceKey, hydrated: deviceHydrated } = useDeviceKey();

  useEffect(() => {
    void loadRazorpay().catch(() => {});
  }, []);

  const profileQ = useServerProfile();
  const hasServerProfile = !!profileQ.data;
  // Hints from localStorage only after device key is ready (post-hydrate).
  const hints = deviceHydrated ? readCachedProfileHints() : {};
  const cachedUid = identity.uniqueId ?? hints.uniqueId ?? null;
  const canTryEnroll = !!deviceKey && (!!cachedUid || !!hints.gmail);

  const courseQ = useQuery({
    queryKey: ["course", id],
    queryFn: () => fetchCourse({ data: { id } }),
  });

  const enrollQ = useQuery({
    queryKey: ["course-enroll", id, deviceKey],
    queryFn: () =>
      fetchEnroll({
        data: {
          courseId: id,
          deviceKey,
          uniqueId: cachedUid ?? undefined,
          gmail: hints.gmail,
        },
      }),
    enabled: deviceHydrated && !!deviceKey,
  });

  const enrollM = useMutation({
    mutationFn: async () => {
      if (!hasServerProfile) {
        await ensureDeviceProfileLinked(
          deviceKey,
          cachedUid,
          fetchProfile,
          resumeProfile,
        );
      }
      return enroll({
        data: {
          courseId: id,
          deviceKey,
          uniqueId: cachedUid ?? undefined,
          gmail: hints.gmail,
        },
      });
    },
    onSuccess: async (res) => {
      setToast(res.message);
      await qc.refetchQueries({ queryKey: ["course-enroll", id] });
      refetchCoins();
      triggerCoinBurst(Number(res.enrollment?.coins_credited || 0));
      if (!res.alreadyEnrolled) {
        const regId = res.enrollment?.id;
        const courseTitle = courseQ.data?.title || id;
        const price = Number(courseQ.data?.price || 0);
        if (regId && price > 0) {
          trackMetaPixel(
            "InitiateCheckout",
            {
              content_ids: [id],
              content_name: courseTitle,
              content_type: "product",
              currency: "INR",
              value: price,
            },
            `checkout_${regId}`,
          );
          trackMetaPixel(
            "AddPaymentInfo",
            { content_ids: [id], currency: "INR", value: price },
            `payinfo_${regId}`,
          );
        } else if (regId) {
          trackMetaPixel(
            "StartTrial",
            { content_ids: [id], content_name: courseTitle },
            `enroll_${regId}`,
          );
          trackMetaPixel(
            "ViewContent",
            { content_name: courseTitle, content_category: "course" },
            `vc_enroll_${regId}`,
          );
        }
        const { trackAppLead } = await import("@/lib/website-leads");
        const name = profileQ.data?.name || profileQ.data?.unique_id || "";
        const phone = profileQ.data?.mobile || "";
        void trackAppLead({
          type: "course_enroll",
          formId: "app-course-enroll",
          name,
          email: profileQ.data?.gmail || "",
          phone,
          course: courseTitle,
          intent: "certification",
          extra: { courseId: id, enrollmentStatus: res.enrollment?.status },
        });
      }
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Could not enroll.";
      setToast(msg);
    },
  });

  const payM = useMutation({
    mutationFn: async () => {
      if (!hasServerProfile) {
        await ensureDeviceProfileLinked(
          deviceKey,
          cachedUid,
          fetchProfile,
          resumeProfile,
        );
      }
      const start = await startCheckout({
        data: {
          courseId: id,
          deviceKey,
          uniqueId: cachedUid ?? undefined,
          gmail: hints.gmail,
        },
      });
      if (start.alreadyPaid) return start;
      await openRazorpayCheckout({
        keyId: start.keyId,
        orderId: start.orderId,
        amount: start.amount,
        currency: start.currency,
        title: start.title,
        email: start.email,
        name: start.name,
        phone: start.phone,
        onSuccess: async (rz) => {
          try {
            const res = await confirmPay({
              data: {
                courseId: id,
                deviceKey,
                uniqueId: cachedUid ?? undefined,
                gmail: hints.gmail,
                razorpay_order_id: rz.razorpay_order_id,
                razorpay_payment_id: rz.razorpay_payment_id,
                razorpay_signature: rz.razorpay_signature,
              },
            });
            setToast(res.message);
            await qc.refetchQueries({ queryKey: ["course-enroll", id] });
            refetchCoins();
            triggerCoinBurst(Number(res.enrollment?.coins_credited || 0));
            const eid = res.enrollment?.id || start.enrollmentId;
            if (eid) {
              trackMetaPixel(
                "Purchase",
                {
                  content_ids: [id],
                  content_name: courseQ.data?.title || id,
                  content_type: "product",
                  currency: "INR",
                  value: Number(courseQ.data?.price || 0),
                },
                `purchase_${eid}`,
              );
            }
          } catch (err) {
            setToast(
              err instanceof Error
                ? err.message
                : "Payment could not be verified. If money was deducted, contact Syncpedia support.",
            );
          }
        },
        onFailed: () => setToast("Payment failed. Please try again."),
      });
      return start;
    },
    onSuccess: async (start) => {
      await qc.refetchQueries({ queryKey: ["course-enroll", id] });
      if (start.alreadyPaid) {
        setToast("Playlist already unlocked.");
        return;
      }
      setToast("Complete ₹99 payment in Razorpay to unlock classes.");
    },
    onError: (err) => {
      setToast(err instanceof Error ? err.message : "Payment could not be started.");
    },
  });

  const course = courseQ.data;
  if (courseQ.isLoading) {
    return (
      <MobileShell immersive>
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
        </div>
      </MobileShell>
    );
  }
  if (!course) throw notFound();

  const enrollment = enrollQ.data;
  const isFree = course.price <= 0;
  const isConfirmed = enrollment?.status === "confirmed";
  const isPending = enrollment?.status === "pending_payment";
  const classLinks = certificationMeta(course).classLinks;
  const hasClasses = classLinks.length > 0;
  const canOpenClassroom = isConfirmed && hasClasses;

  const openPreview = () => {
    // Stay in Syncpedia — never open the LMS portal / external tabs for preview.
    if (canOpenClassroom) {
      setInClassroom(true);
      return;
    }
    if (isConfirmed && !hasClasses) {
      setToast("Lessons are being added for this certification.");
      return;
    }
    setToast(isFree ? "Enroll free to open this course here." : "Enroll to open this course here.");
  };

  if (inClassroom && canOpenClassroom) {
    return (
      <MobileShell immersive className="class-room-shell">
        <header className="sticky top-0 z-30 border-b border-hairline bg-background/95 backdrop-blur">
          <div className="flex items-center gap-2 px-3 py-2.5 pt-[max(env(safe-area-inset-top),10px)]">
            <button
              type="button"
              onClick={() => setInClassroom(false)}
              className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-surface text-foreground"
              aria-label="Back to course overview"
            >
              <ArrowLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold text-foreground">{course.title}</p>
              <p className="truncate text-[11px] text-ink-muted">Your classroom</p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setToast("Link copied");
              }}
              className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-surface text-foreground"
              aria-label="Share"
            >
              <Share2 strokeWidth={1.75} className="h-4 w-4" />
            </button>
          </div>
        </header>

        <CertificationClassroomView
          course={course}
          coinsCredited={enrollment?.coins_credited ?? 0}
        />

        {toast ? (
          <p className="fixed inset-x-0 bottom-6 z-40 text-center text-[12px] text-white/70">{toast}</p>
        ) : null}
      </MobileShell>
    );
  }

  return (
    <MobileShell immersive>
      <header className="sticky top-0 z-30 border-b border-hairline bg-background/95 backdrop-blur">
        <div className="flex items-center gap-2 px-3 py-2.5 pt-[max(env(safe-area-inset-top),10px)]">
          <Link
            to="/courses"
            search={{ tab: "certifications" }}
            className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-surface text-foreground"
            aria-label="Back"
          >
            <ArrowLeft strokeWidth={1.75} className="h-[18px] w-[18px]" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold text-foreground">{course.title}</p>
            <p className="truncate text-[11px] text-ink-muted">
              {course.program_duration || "Certification"} · c/{course.community_slug}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              setToast("Link copied");
            }}
            className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-surface text-foreground"
            aria-label="Share"
          >
            <Share2 strokeWidth={1.75} className="h-4 w-4" />
          </button>
        </div>
      </header>

      <CertificationDetailView
        course={course}
        enrollment={enrollment}
        isFree={isFree}
        isConfirmed={isConfirmed}
        isPending={isPending}
        onPreviewPlay={openPreview}
      />

      {toast && isProfileSetupError(toast) ? (
        <ActionToast
          message={
            cachedUid
              ? `Still connecting ${cachedUid} to this device. Open Settings and sign in with Google once, then try again.`
              : "You need a Syncpedia profile before enrolling in certifications."
          }
          actionLabel={cachedUid ? "Open settings" : "Set up profile"}
          onAction={() => {
            setToast(null);
            if (cachedUid) {
              window.location.href = "/settings";
            } else {
              openOnboarding();
            }
          }}
          onDismiss={() => setToast(null)}
          variant="profile"
        />
      ) : toast ? (
        <ActionToast message={toast} onDismiss={() => setToast(null)} />
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-7xl max-sm:max-w-[430px] border-t border-hairline bg-background/95 px-5 py-4 backdrop-blur pb-[max(1rem,env(safe-area-inset-bottom))]">
        {!hasServerProfile && !profileQ.isLoading && !isConfirmed ? (
          <div className="mb-3">
            <ProfileRequiredPrompt uniqueId={identity.uniqueId} />
          </div>
        ) : null}
        {!identity.uniqueId && hasServerProfile ? (
          <p className="mb-2 text-center text-[11px] text-ink-muted">Sign in to get class access</p>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-ink-muted">
              {enrollQ.isLoading
                ? "Checking…"
                : isConfirmed
                  ? "Enrolled"
                  : isFree
                    ? "Free"
                    : "Price"}
            </p>
            <p className="text-[20px] font-semibold">
              {isFree ? "₹0" : `₹${course.price.toLocaleString("en-IN")}`}
            </p>
          </div>

          {enrollQ.isLoading ? (
            <button
              type="button"
              disabled
              className="rounded-full bg-orange/40 px-6 py-3 text-[14px] font-semibold text-white"
            >
              …
            </button>
          ) : isConfirmed ? (
            <button
              type="button"
              disabled={!canOpenClassroom}
              onClick={() => canOpenClassroom && setInClassroom(true)}
              className={
                canOpenClassroom
                  ? "rounded-full bg-orange px-6 py-3 text-[14px] font-semibold text-white"
                  : "rounded-full bg-[#243447] px-6 py-3 text-[14px] font-semibold text-white opacity-100"
              }
            >
              {canOpenClassroom ? "Open course" : "Enrolled videos soon"}
            </button>
          ) : isPending ? (
            <button
              type="button"
              disabled={!canTryEnroll || payM.isPending || profileQ.isLoading}
              onClick={() => payM.mutate()}
              className="rounded-full bg-orange px-6 py-3 text-[14px] font-semibold text-white disabled:opacity-40"
            >
              {payM.isPending ? "Opening Razorpay…" : `Pay ₹${course.price.toLocaleString("en-IN")} · +${course.coins} coins`}
            </button>
          ) : (
            <button
              type="button"
              disabled={!canTryEnroll || enrollM.isPending || payM.isPending || profileQ.isLoading}
              onClick={() => (isFree ? enrollM.mutate() : payM.mutate())}
              className="rounded-full bg-orange px-6 py-3 text-[14px] font-semibold text-white disabled:opacity-40"
            >
              {enrollM.isPending || payM.isPending || profileQ.isLoading
                ? "…"
                : isFree
                  ? `Get free access · +${course.coins} coins`
                  : `Pay ₹${course.price.toLocaleString("en-IN")} · +${course.coins} coins`}
            </button>
          )}
        </div>
      </div>
    </MobileShell>
  );
}
