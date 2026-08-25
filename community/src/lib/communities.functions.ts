import { createServerFn } from "@tanstack/react-start";
import { APP_COURSE_PRICE_INR, CERTIFICATION_COIN_REWARD, appPaymentSlug, withAppCoursePrice } from "./app-course-price";
import { MAX_STORED_IMAGE_CHARS } from "./media-limits";

async function adminOnly() {
  const { requireAdmin } = await import("./security.server");
  await requireAdmin();
}

export type DbCommunity = {
  id: string;
  slug: string;
  name: string;
  about: string;
  icon_key: string;
  image_url: string;
  status: "pending" | "approved";
  creator_name: string;
  creator_role: "admin" | "mentor" | "user";
  created_at: string;
  approved_at: string | null;
};

export type DbCourse = {
  id: string;
  community_slug: string;
  title: string;
  description: string;
  url: string;
  price: number;
  coins: number;
  image_url: string;
  category: string;
  program_duration: string;
  subtitle: string;
  lectures_count: number;
  hours_label: string;
  language: string;
  level: string;
  projects_label: string;
  video_url: string;
  class_links: string;
  created_at: string;
};

export type DbInternship = {
  id: string;
  posting_id: string | null;
  applicant_name: string;
  email: string;
  phone: string;
  college: string;
  year: string;
  passing_year: string;
  branch: string;
  linkedin: string;
  role: string;
  community_slug: string | null;
  message: string;
  resume_name: string;
  resume_data: string;
  user_unique_id: string | null;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
};

export type DbEvent = {
  id: string;
  community_slug: string | null;
  title: string;
  description: string;
  image_url: string;
  location: string;
  starts_at: string;
  price: number;
  coins: number;
  hosted_by: string;
  map_url: string;
  created_at: string;
};

export type DbGig = {
  id: string;
  community_slug: string | null;
  title: string;
  poster: string;
  description: string;
  image_url: string;
  location: string;
  duration: string;
  pay: number;
  coins: number;
  created_at: string;
  source?: "local" | "website";
};

export type DbInternshipPosting = {
  id: string;
  community_slug: string | null;
  role: string;
  company: string;
  description: string;
  image_url: string;
  location: string;
  mode: string;
  duration: string;
  stipend: number;
  coins: number;
  created_at: string;
  /** local = app internship_postings; website = admin Jobs board via /api/jobs */
  source?: "local" | "website";
};

const rid = (p: string) => `${p}_` + Math.random().toString(36).slice(2, 10);
const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40);

async function db() {
  const { requireDb } = await import("./db-access.server");
  return requireDb();
}

// ---------------- Communities ----------------

export const listCommunities = createServerFn({ method: "GET" }).handler(async () => {
  const { getDb } = await import("./db-access.server");
  const s = await getDb();
  if (!s) return [] as DbCommunity[];
  const rows = (await s`
    SELECT id, slug, name, about, icon_key,
           COALESCE(image_url, '') AS image_url,
           status, creator_name, creator_role, created_at, approved_at
    FROM communities ORDER BY created_at DESC
  `) as DbCommunity[];
  return rows;
});

export const createCommunity = createServerFn({ method: "POST" })
  .inputValidator((d: {
    name: string;
    about?: string;
    iconKey?: string;
    imageUrl?: string;
    creatorName?: string;
    creatorRole?: "admin" | "mentor" | "user";
  }) => {
    if (!d.name?.trim()) throw new Error("Name required");
    return d;
  })
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    const id = rid("com");
    const slug = slugify(data.name);
    const role = data.creatorRole ?? "user";
    const status = role === "user" ? "pending" : "approved";
    const approved = status === "approved" ? new Date().toISOString() : null;
    await s`
      INSERT INTO communities (id, slug, name, about, icon_key, image_url, status, creator_name, creator_role, approved_at)
      VALUES (${id}, ${slug}, ${data.name.slice(0, 80)}, ${(data.about || "").slice(0, 280)},
        ${data.iconKey || "sparkles"}, ${(data.imageUrl || "").slice(0, 800)},
        ${status}, ${(data.creatorName || "Anonymous").slice(0, 80)},
        ${role}, ${approved})
    `;
    return { id, slug, status };
  });

export const updateCommunityStatus = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string; status: "approved" | "pending" }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    const approved = data.status === "approved" ? new Date().toISOString() : null;
    await s`UPDATE communities SET status = ${data.status}, approved_at = ${approved} WHERE id = ${data.id}`;
    return { ok: true };
  });

export const updateCommunity = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string; name?: string; about?: string; iconKey?: string; imageUrl?: string }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    await s`
      UPDATE communities SET
        name = COALESCE(${data.name ?? null}, name),
        about = COALESCE(${data.about ?? null}, about),
        icon_key = COALESCE(${data.iconKey ?? null}, icon_key),
        image_url = COALESCE(${data.imageUrl ?? null}, image_url)
      WHERE id = ${data.id}
    `;
    return { ok: true };
  });

export const deleteCommunity = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    await s`DELETE FROM communities WHERE id = ${data.id}`;
    return { ok: true };
  });

// ---------------- Courses (Certifications) ----------------

export const listCourses = createServerFn({ method: "GET" }).handler(async () => {
  const { getDb } = await import("./db-access.server");
  const s = await getDb();
  if (!s) return [] as DbCourse[];

  try {
    const { syncLmsCoursesToDb, lmsSyncStale } = await import("./lms-sync.server");
    // Never block Learn listing on LMS sync (avoids SSR/server-fn timeouts).
    void (async () => {
      try {
        const existing = (await s`SELECT count(*)::int AS n FROM courses WHERE id LIKE 'lms_%'`) as {
          n: number;
        }[];
        const withMp4 = (await s`
          SELECT count(*)::int AS n FROM courses
          WHERE id LIKE 'lms_%' AND (
            class_links LIKE '%storage.googleapis.com%'
            OR class_links LIKE '%lmsclasses.com/videos/%'
          )
        `) as { n: number }[];
        const n = existing[0]?.n ?? 0;
        const mp4n = withMp4[0]?.n ?? 0;
        if (n === 0) {
          await syncLmsCoursesToDb(s, { force: true, videos: false });
          await syncLmsCoursesToDb(s, { force: true, videos: true });
        } else if (mp4n === 0 || lmsSyncStale()) {
          await syncLmsCoursesToDb(s, { force: mp4n === 0, videos: true });
        }
      } catch (e) {
        console.error("lms sync:", e);
      }
    })();
  } catch (e) {
    console.error("lms sync:", e);
  }

  const rows = (await s`
    SELECT id, community_slug, title, description, url,
           COALESCE(price, 0)::float AS price,
           COALESCE(coins, 0)::int AS coins,
           COALESCE(image_url, '') AS image_url,
           COALESCE(category, '') AS category,
           COALESCE(program_duration, '') AS program_duration,
           COALESCE(subtitle, '') AS subtitle,
           COALESCE(lectures_count, 0)::int AS lectures_count,
           COALESCE(hours_label, '') AS hours_label,
           COALESCE(language, 'English') AS language,
           COALESCE(level, 'Beginner') AS level,
           COALESCE(projects_label, '') AS projects_label,
           COALESCE(video_url, '') AS video_url,
           COALESCE(class_links, '') AS class_links,
           created_at
    FROM courses ORDER BY
      CASE WHEN id LIKE 'lms_%' THEN 0 ELSE 1 END,
      created_at DESC
  `) as DbCourse[];
  return rows.map(withAppCoursePrice);
});

export const getCourse = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => {
    if (!d.id?.trim()) throw new Error("id required");
    return { id: d.id.trim().slice(0, 80) };
  })
  .handler(async ({ data }) => {
    const s = await db();
    const rows = (await s`
      SELECT id, community_slug, title, description, url,
             COALESCE(price, 0)::float AS price,
             COALESCE(coins, 0)::int AS coins,
             COALESCE(image_url, '') AS image_url,
             COALESCE(category, '') AS category,
             COALESCE(program_duration, '') AS program_duration,
             COALESCE(subtitle, '') AS subtitle,
             COALESCE(lectures_count, 0)::int AS lectures_count,
             COALESCE(hours_label, '') AS hours_label,
             COALESCE(language, 'English') AS language,
             COALESCE(level, 'Beginner') AS level,
             COALESCE(projects_label, '') AS projects_label,
             COALESCE(video_url, '') AS video_url,
             COALESCE(class_links, '') AS class_links,
             created_at
      FROM courses WHERE id = ${data.id} LIMIT 1
    `) as DbCourse[];
    if (!rows[0]) return null;
    // Never block the course page on LMS recordings (that call can take 20s).
    void import("./lms-sync.server")
      .then(({ ensureCourseClassLinks }) => ensureCourseClassLinks(s, rows[0]!))
      .catch((e) => console.error("course video hydrate:", e));
    return withAppCoursePrice(rows[0]);
  });

export type CourseEnrollment = {
  id: string;
  course_id: string;
  user_unique_id: string;
  status: "confirmed" | "pending_payment";
  price_snapshot: number;
  coins_credited: number;
  created_at: string;
};

async function resolveCourse(s: Awaited<ReturnType<typeof db>>, courseId: string): Promise<DbCourse | null> {
  const rows = (await s`
    SELECT id, community_slug, title, description, url,
           COALESCE(price, 0)::float AS price,
           COALESCE(coins, 0)::int AS coins,
           COALESCE(image_url, '') AS image_url,
           COALESCE(category, '') AS category,
           COALESCE(program_duration, '') AS program_duration,
           COALESCE(subtitle, '') AS subtitle,
           COALESCE(lectures_count, 0)::int AS lectures_count,
           COALESCE(hours_label, '') AS hours_label,
           COALESCE(language, 'English') AS language,
           COALESCE(level, 'Beginner') AS level,
           COALESCE(projects_label, '') AS projects_label,
           COALESCE(video_url, '') AS video_url,
           COALESCE(class_links, '') AS class_links,
           created_at
    FROM courses WHERE id = ${courseId} LIMIT 1
  `) as DbCourse[];
  if (rows[0]) return withAppCoursePrice(rows[0]);
  return null;
}

export const getMyCourseEnrollment = createServerFn({ method: "POST" })
  .inputValidator((d: { courseId: string; deviceKey: string; uniqueId?: string; gmail?: string }) => d)
  .handler(async ({ data }) => {
    const { isValidDeviceKey } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) return null;
    const s = await db();
    const { resolveProfileForDevice } = await import("./profile-auth.server");
    const profile = await resolveProfileForDevice(
      s,
      data.deviceKey,
      data.uniqueId,
      data.gmail,
    );
    if (!profile) return null;
    const rows = (await s`
      SELECT id, course_id, user_unique_id, status, price_snapshot, coins_credited, created_at
      FROM course_enrollments
      WHERE course_id = ${data.courseId} AND user_unique_id = ${profile.unique_id}
      LIMIT 1
    `) as CourseEnrollment[];
    return rows[0] ?? null;
  });

export const enrollInCourse = createServerFn({ method: "POST" })
  .inputValidator((d: { courseId: string; deviceKey: string; uniqueId?: string; gmail?: string }) => {
    if (!d.courseId?.trim()) throw new Error("courseId required");
    return {
      courseId: d.courseId.trim().slice(0, 80),
      deviceKey: d.deviceKey,
      uniqueId: d.uniqueId?.trim().toUpperCase(),
      gmail: d.gmail?.trim(),
    };
  })
  .handler(async ({ data }) => {
    const { isValidDeviceKey, rateLimit } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Invalid session");
    rateLimit(`course-enroll:${data.deviceKey}`, 8, 60_000);

    const s = await db();
    const { resolveProfileForDevice } = await import("./profile-auth.server");
    const profile = await resolveProfileForDevice(
      s,
      data.deviceKey,
      data.uniqueId,
      data.gmail,
    );
    if (!profile) {
      throw new Error(
        "We could not find your Syncpedia profile on this device. Open Settings and sign in with Google, then try again.",
      );
    }

    const course = await resolveCourse(s, data.courseId);
    if (!course) throw new Error("Course not found.");

    const existing = (await s`
      SELECT id, status, price_snapshot, coins_credited, created_at
      FROM course_enrollments
      WHERE course_id = ${data.courseId} AND user_unique_id = ${profile.unique_id}
      LIMIT 1
    `) as CourseEnrollment[];
    if (existing[0]) {
      return {
        alreadyEnrolled: true as const,
        enrollment: existing[0],
        message: "You are already enrolled in this course.",
      };
    }

    const price = APP_COURSE_PRICE_INR;
    const coinReward = CERTIFICATION_COIN_REWARD;
    const regId = `crsreg_${data.courseId.slice(0, 16)}_${profile.unique_id.replace(/[^A-Z0-9]/gi, "").slice(0, 12)}`;

    if (price > 0) {
      await s`
        INSERT INTO course_enrollments (id, course_id, user_unique_id, device_key, price_snapshot, status, coins_credited)
        VALUES (${regId}, ${data.courseId}, ${profile.unique_id}, ${data.deviceKey}, ${price}, 'pending_payment', 0)
      `;
      try {
        const { trackMeta } = await import("./meta-capi.server");
        const email = String(data.gmail || "").trim();
        const phone = String(profile.mobile || "").trim();
        trackMeta({
          eventName: "InitiateCheckout",
          eventId: `checkout_${regId}`,
          eventSourceUrl: `https://app.syncpedia.in/courses/${encodeURIComponent(data.courseId)}`,
          email,
          phone,
          externalId: profile.unique_id,
          value: price,
          currency: "INR",
          customData: {
            content_ids: [data.courseId],
            content_name: course.title,
            content_type: "product",
          },
        });
        trackMeta({
          eventName: "AddPaymentInfo",
          eventId: `payinfo_${regId}`,
          eventSourceUrl: `https://app.syncpedia.in/courses/${encodeURIComponent(data.courseId)}`,
          email,
          phone,
          externalId: profile.unique_id,
          value: price,
          currency: "INR",
        });
      } catch {
        /* optional */
      }
      return {
        alreadyEnrolled: false as const,
        enrollment: {
          id: regId,
          course_id: data.courseId,
          user_unique_id: profile.unique_id,
          status: "pending_payment" as const,
          price_snapshot: price,
          coins_credited: 0,
          created_at: new Date().toISOString(),
        },
        message: `Pay ₹${price.toLocaleString("en-IN")} to unlock all classes.`,
        coinsPending: coinReward > 0,
        coinReward,
      };
    }

    let coinsCredited = 0;
    if (coinReward > 0) {
      const actionKey = `course:${data.courseId}`;
      const inserted = (await s`
        INSERT INTO coin_ledger (user_unique_id, action_key, amount)
        VALUES (${profile.unique_id}, ${actionKey}, ${coinReward})
        ON CONFLICT (user_unique_id, action_key) DO NOTHING
        RETURNING amount
      `) as { amount: number }[];
      coinsCredited = inserted[0]?.amount ?? 0;
    }

    await s`
      INSERT INTO course_enrollments (id, course_id, user_unique_id, device_key, price_snapshot, status, coins_credited)
      VALUES (${regId}, ${data.courseId}, ${profile.unique_id}, ${data.deviceKey}, 0, 'confirmed', ${coinsCredited})
    `;

    try {
      const { tryDailyMission, syncDailyMissions, tryDailyCompleteBonus } = await import("./engagement.server");
      await tryDailyMission(s, profile.unique_id, "certify");
      await syncDailyMissions(s, profile.unique_id);
      await tryDailyCompleteBonus(s, profile.unique_id);
    } catch {
      /* optional */
    }

    void (async () => {
      try {
        const mobile = String(profile.mobile || "").trim();
        if (!mobile) return;
        const { notifyAppEnrollCongrats } = await import("./whatsapp-notify.server");
        await notifyAppEnrollCongrats({
          mobile,
          name: String(profile.name || profile.unique_id || ""),
          course: course.title,
        });
      } catch (err) {
        console.error("[Syncpedia] enroll WhatsApp congrats", err);
      }
    })();

    try {
      const { trackMeta } = await import("./meta-capi.server");
      trackMeta({
        eventName: "StartTrial",
        eventId: `enroll_${regId}`,
        eventSourceUrl: `https://app.syncpedia.in/courses/${encodeURIComponent(data.courseId)}`,
        email: String(data.gmail || ""),
        phone: String(profile.mobile || ""),
        externalId: profile.unique_id,
        customData: { content_ids: [data.courseId], content_name: course.title },
      });
      trackMeta({
        eventName: "ViewContent",
        eventId: `vc_enroll_${regId}`,
        eventSourceUrl: `https://app.syncpedia.in/courses/${encodeURIComponent(data.courseId)}`,
        email: String(data.gmail || ""),
        phone: String(profile.mobile || ""),
        externalId: profile.unique_id,
        customData: { content_name: course.title, content_category: "course" },
      });
    } catch {
      /* optional */
    }

    return {
      alreadyEnrolled: false as const,
      enrollment: {
        id: regId,
        course_id: data.courseId,
        user_unique_id: profile.unique_id,
        status: "confirmed" as const,
        price_snapshot: 0,
        coins_credited: coinsCredited,
        created_at: new Date().toISOString(),
      },
      message:
        coinsCredited > 0
          ? `You're in! +${coinsCredited} coins added. Open the course to start.`
          : "You're enrolled! Open the course to start.",
      coinsPending: false,
      coinReward: coinsCredited,
    };
  });

export const startCourseCheckout = createServerFn({ method: "POST" })
  .inputValidator((d: { courseId: string; deviceKey: string; uniqueId?: string; gmail?: string }) => {
    if (!d.courseId?.trim()) throw new Error("courseId required");
    return {
      courseId: d.courseId.trim().slice(0, 80),
      deviceKey: d.deviceKey,
      uniqueId: d.uniqueId?.trim().toUpperCase(),
      gmail: d.gmail?.trim(),
    };
  })
  .handler(async ({ data }) => {
    const { isValidDeviceKey, rateLimit } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Invalid session");
    rateLimit(`course-checkout:${data.deviceKey}`, 8, 60_000);

    const s = await db();
    const { resolveProfileForDevice } = await import("./profile-auth.server");
    const profile = await resolveProfileForDevice(
      s,
      data.deviceKey,
      data.uniqueId,
      data.gmail,
    );
    if (!profile) {
      throw new Error(
        "We could not find your Syncpedia profile on this device. Open Settings and sign in with Google, then try again.",
      );
    }

    const course = await resolveCourse(s, data.courseId);
    if (!course) throw new Error("Course not found.");

    let enrollment = (
      (await s`
        SELECT id, course_id, user_unique_id, status, price_snapshot, coins_credited, created_at
        FROM course_enrollments
        WHERE course_id = ${data.courseId} AND user_unique_id = ${profile.unique_id}
        LIMIT 1
      `) as CourseEnrollment[]
    )[0];

    if (enrollment?.status === "confirmed") {
      return { alreadyPaid: true as const, enrollment };
    }

    const price = APP_COURSE_PRICE_INR;
    if (!enrollment) {
      const regId = `crsreg_${data.courseId.slice(0, 16)}_${profile.unique_id.replace(/[^A-Z0-9]/gi, "").slice(0, 12)}`;
      await s`
        INSERT INTO course_enrollments (id, course_id, user_unique_id, device_key, price_snapshot, status, coins_credited)
        VALUES (${regId}, ${data.courseId}, ${profile.unique_id}, ${data.deviceKey}, ${price}, 'pending_payment', 0)
      `;
      enrollment = {
        id: regId,
        course_id: data.courseId,
        user_unique_id: profile.unique_id,
        status: "pending_payment",
        price_snapshot: price,
        coins_credited: 0,
        created_at: new Date().toISOString(),
      };
    }

    const gmailRows = (await s`
      SELECT COALESCE(gmail, '') AS gmail FROM profiles WHERE unique_id = ${profile.unique_id} LIMIT 1
    `) as { gmail: string }[];
    const { appsPaymentConfig, appsCreateOrder, checkoutEmail } = await import("./apps-payments.server");
    const email = checkoutEmail(profile.unique_id, data.gmail || gmailRows[0]?.gmail);
    const [cfg, order] = await Promise.all([
      appsPaymentConfig(),
      appsCreateOrder({
        slug: appPaymentSlug(data.courseId),
        title: course.title,
        email,
        name: profile.unique_id,
        phone: profile.mobile,
        eventSourceUrl: `https://app.syncpedia.in/courses/${encodeURIComponent(data.courseId)}`,
      }),
    ]);

    await s`
      UPDATE course_enrollments
      SET razorpay_order_id = ${order.orderId}, payer_email = ${email}, price_snapshot = ${price}
      WHERE id = ${enrollment.id}
    `;

    return {
      alreadyPaid: false as const,
      keyId: cfg.keyId,
      orderId: order.orderId,
      amount: order.amount,
      currency: order.currency,
      email,
      title: course.title,
      name: profile.unique_id,
      phone: profile.mobile || "",
      enrollmentId: enrollment.id,
    };
  });

export const confirmCoursePayment = createServerFn({ method: "POST" })
  .inputValidator((d: {
    courseId: string;
    deviceKey: string;
    uniqueId?: string;
    gmail?: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    if (!d.courseId?.trim()) throw new Error("courseId required");
    const orderId = String(d.razorpay_order_id || "").trim().slice(0, 80);
    const paymentId = String(d.razorpay_payment_id || "").trim().slice(0, 80);
    const signature = String(d.razorpay_signature || "").trim().slice(0, 200);
    if (!orderId || !paymentId || !signature) {
      throw new Error("Payment could not be verified. If money was deducted, contact Syncpedia support.");
    }
    return {
      courseId: d.courseId.trim().slice(0, 80),
      deviceKey: d.deviceKey,
      uniqueId: d.uniqueId?.trim().toUpperCase(),
      gmail: d.gmail?.trim(),
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    };
  })
  .handler(async ({ data }) => {
    const { isValidDeviceKey, rateLimit } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Invalid session");
    rateLimit(`course-pay:${data.deviceKey}`, 6, 60_000);

    const s = await db();
    const { resolveProfileForDevice } = await import("./profile-auth.server");
    const profile = await resolveProfileForDevice(
      s,
      data.deviceKey,
      data.uniqueId,
      data.gmail,
    );
    if (!profile) throw new Error("Profile required.");

    const course = await resolveCourse(s, data.courseId);
    if (!course) throw new Error("Course not found.");

    const rows = (await s`
      SELECT id, status, price_snapshot, coins_credited, razorpay_order_id, payer_email
      FROM course_enrollments
      WHERE course_id = ${data.courseId} AND user_unique_id = ${profile.unique_id}
      LIMIT 1
    `) as (CourseEnrollment & { razorpay_order_id?: string; payer_email?: string })[];
    const enrollment = rows[0];
    if (!enrollment) throw new Error("Enroll first before confirming payment.");
    if (enrollment.status === "confirmed") {
      return { ok: true as const, message: "Playlist already unlocked.", enrollment };
    }

    const storedOrder = String(enrollment.razorpay_order_id || "").trim();
    if (storedOrder && storedOrder !== data.razorpay_order_id) {
      throw new Error("Payment could not be verified. If money was deducted, contact Syncpedia support.");
    }

    const { appsVerifyPayment, checkoutEmail } = await import("./apps-payments.server");
    const email = checkoutEmail(profile.unique_id, data.gmail || enrollment.payer_email);
    await appsVerifyPayment({
      slug: appPaymentSlug(data.courseId),
      title: course.title,
      email,
      name: profile.unique_id,
      phone: profile.mobile,
      razorpay_order_id: data.razorpay_order_id,
      razorpay_payment_id: data.razorpay_payment_id,
      razorpay_signature: data.razorpay_signature,
      eventSourceUrl: `https://app.syncpedia.in/courses/${encodeURIComponent(data.courseId)}`,
    });

    const coinReward = CERTIFICATION_COIN_REWARD;
    let coinsCredited = 0;
    if (coinReward > 0) {
      const actionKey = `course:${data.courseId}`;
      const inserted = (await s`
        INSERT INTO coin_ledger (user_unique_id, action_key, amount)
        VALUES (${profile.unique_id}, ${actionKey}, ${coinReward})
        ON CONFLICT (user_unique_id, action_key) DO NOTHING
        RETURNING amount
      `) as { amount: number }[];
      coinsCredited = inserted[0]?.amount ?? 0;
    }

    await s`
      UPDATE course_enrollments
      SET status = 'confirmed',
          coins_credited = ${coinsCredited},
          razorpay_order_id = ${data.razorpay_order_id},
          payment_id = ${data.razorpay_payment_id}
      WHERE id = ${enrollment.id}
    `;

    try {
      const { tryDailyMission, syncDailyMissions, tryDailyCompleteBonus } = await import("./engagement.server");
      await tryDailyMission(s, profile.unique_id, "certify");
      await syncDailyMissions(s, profile.unique_id);
      await tryDailyCompleteBonus(s, profile.unique_id);
    } catch {
      /* optional */
    }

    void (async () => {
      try {
        const mobile = String(profile.mobile || "").trim();
        if (!mobile) return;
        const { notifyAppEnrollCongrats } = await import("./whatsapp-notify.server");
        await notifyAppEnrollCongrats({
          mobile,
          name: String(profile.name || profile.unique_id || ""),
          course: course.title,
        });
      } catch (err) {
        console.error("[Syncpedia] pay-confirm WhatsApp congrats", err);
      }
    })();

    try {
      const { trackMeta } = await import("./meta-capi.server");
      const price = Math.max(0, Math.floor(Number(enrollment.price_snapshot) || Number(course.price) || 0));
      trackMeta({
        eventName: "Purchase",
        eventId: `purchase_${enrollment.id}`,
        eventSourceUrl: `https://app.syncpedia.in/courses/${encodeURIComponent(data.courseId)}`,
        phone: String(profile.mobile || ""),
        externalId: profile.unique_id,
        value: price,
        currency: "INR",
        customData: {
          content_ids: [data.courseId],
          content_name: course.title,
          content_type: "product",
        },
      });
    } catch {
      /* optional */
    }

    return {
      ok: true as const,
      message:
        coinsCredited > 0
          ? `Payment recorded. Playlist unlocked! +${coinsCredited} coins added.`
          : "Payment confirmed. All class links are now unlocked.",
      enrollment: {
        ...enrollment,
        status: "confirmed" as const,
        coins_credited: coinsCredited,
      },
    };
  });

export const syncLmsCourses = createServerFn({ method: "POST" }).handler(async () => {
  await adminOnly();
  const s = await db();
  const { syncLmsCoursesToDb } = await import("./lms-sync.server");
  return syncLmsCoursesToDb(s, { force: true, videos: true });
});

export const createCourse = createServerFn({ method: "POST" })
  .inputValidator((d: {
    communitySlug: string;
    title: string;
    description?: string;
    url?: string;
    price?: number;
    coins?: number;
    imageUrl?: string;
    category?: string;
    programDuration?: string;
    subtitle?: string;
    lecturesCount?: number;
    hoursLabel?: string;
    language?: string;
    level?: string;
    projectsLabel?: string;
    videoUrl?: string;
    classLinks?: string;
  }) => {
    if (!d.title?.trim()) throw new Error("Title required");
    if (!d.communitySlug?.trim()) throw new Error("Community required");
    return d;
  })
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    const id = rid("crs");
    await s`
      INSERT INTO courses (
        id, community_slug, title, description, url, price, coins, image_url,
        category, program_duration, subtitle, lectures_count, hours_label,
        language, level, projects_label, video_url, class_links
      )
      VALUES (
        ${id}, ${data.communitySlug}, ${data.title.slice(0, 200)},
        ${(data.description || "").slice(0, 2000)}, ${(data.url || "").slice(0, 500)},
        ${APP_COURSE_PRICE_INR},
        ${CERTIFICATION_COIN_REWARD},
        ${(data.imageUrl || "").slice(0, MAX_STORED_IMAGE_CHARS)},
        ${(data.category || "").slice(0, 80)},
        ${(data.programDuration || "").slice(0, 80)},
        ${(data.subtitle || "").slice(0, 120)},
        ${Math.max(0, Math.floor(Number(data.lecturesCount) || 0))},
        ${(data.hoursLabel || "").slice(0, 80)},
        ${(data.language || "English").slice(0, 40)},
        ${(data.level || "").slice(0, 40)},
        ${(data.projectsLabel || "").slice(0, 80)},
        ${(data.videoUrl || "").slice(0, 800)},
        ${(data.classLinks || "").slice(0, 12_000)}
      )
    `;
    return { id };
  });

export const updateCourse = createServerFn({ method: "POST" })
  .inputValidator((d: {
    id: string;
    title?: string;
    description?: string;
    url?: string;
    communitySlug?: string;
    price?: number;
    coins?: number;
    imageUrl?: string;
    category?: string;
    programDuration?: string;
    subtitle?: string;
    lecturesCount?: number;
    hoursLabel?: string;
    language?: string;
    level?: string;
    projectsLabel?: string;
    videoUrl?: string;
    classLinks?: string;
  }) => {
    d.price = APP_COURSE_PRICE_INR;
    d.coins = CERTIFICATION_COIN_REWARD;
    if (d.lecturesCount != null) d.lecturesCount = Math.max(0, Math.floor(Number(d.lecturesCount) || 0));
    return d;
  })
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    const imageUrl =
      data.imageUrl != null ? data.imageUrl.slice(0, MAX_STORED_IMAGE_CHARS) : null;
    await s`
      UPDATE courses SET
        title = COALESCE(${data.title ?? null}, title),
        description = COALESCE(${data.description ?? null}, description),
        url = COALESCE(${data.url ?? null}, url),
        community_slug = COALESCE(${data.communitySlug ?? null}, community_slug),
        price = COALESCE(${data.price ?? null}, price),
        coins = COALESCE(${data.coins ?? null}, coins),
        image_url = COALESCE(${imageUrl}, image_url),
        category = COALESCE(${data.category ?? null}, category),
        program_duration = COALESCE(${data.programDuration ?? null}, program_duration),
        subtitle = COALESCE(${data.subtitle ?? null}, subtitle),
        lectures_count = COALESCE(${data.lecturesCount ?? null}, lectures_count),
        hours_label = COALESCE(${data.hoursLabel ?? null}, hours_label),
        language = COALESCE(${data.language ?? null}, language),
        level = COALESCE(${data.level ?? null}, level),
        projects_label = COALESCE(${data.projectsLabel ?? null}, projects_label),
        video_url = COALESCE(${data.videoUrl ?? null}, video_url),
        class_links = COALESCE(${data.classLinks ?? null}, class_links)
      WHERE id = ${data.id}
    `;
    return { ok: true };
  });

export const deleteCourse = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    await s`DELETE FROM courses WHERE id = ${data.id}`;
    return { ok: true };
  });

// ---------------- Internship Applications ----------------

export const listInternships = createServerFn({ method: "GET" }).handler(async () => {
  await adminOnly();
  const s = await db();
  const rows = (await s`
    SELECT id, posting_id, applicant_name, email,
           COALESCE(phone, '') AS phone,
           COALESCE(college, '') AS college,
           COALESCE(year, '') AS year,
           COALESCE(passing_year, '') AS passing_year,
           COALESCE(branch, '') AS branch,
           COALESCE(linkedin, '') AS linkedin,
           role, community_slug, message,
           COALESCE(resume_name, '') AS resume_name,
           COALESCE(resume_data, '') AS resume_data,
           user_unique_id, status, created_at
    FROM internship_applications ORDER BY created_at DESC
  `) as DbInternship[];
  return rows;
});

export type AdminCourseEnrollmentLead = {
  id: string;
  course_id: string;
  course_title: string;
  community_slug: string | null;
  user_unique_id: string;
  user_name: string;
  email: string;
  mobile: string;
  college: string;
  year: string;
  branch: string;
  status: string;
  price_snapshot: number;
  coins_credited: number;
  created_at: string;
};

export type AdminEventRegistrationLead = {
  id: string;
  event_id: string;
  event_title: string;
  community_slug: string | null;
  user_unique_id: string;
  user_name: string;
  email: string;
  mobile: string;
  college: string;
  year: string;
  branch: string;
  status: string;
  price_snapshot: number;
  coins_credited: number;
  created_at: string;
};

export const listAdminCourseEnrollments = createServerFn({ method: "GET" }).handler(async () => {
  await adminOnly();
  const s = await db();
  const rows = (await s`
    SELECT ce.id, ce.course_id,
           COALESCE(c.title, ce.course_id) AS course_title,
           c.community_slug,
           ce.user_unique_id,
           COALESCE(p.name, '') AS user_name,
           COALESCE(p.gmail, '') AS email,
           COALESCE(p.mobile, '') AS mobile,
           COALESCE(p.college, '') AS college,
           COALESCE(p.year, '') AS year,
           COALESCE(p.branch, '') AS branch,
           ce.status,
           COALESCE(ce.price_snapshot, 0)::float AS price_snapshot,
           COALESCE(ce.coins_credited, 0)::int AS coins_credited,
           ce.created_at
    FROM course_enrollments ce
    LEFT JOIN courses c ON c.id = ce.course_id
    LEFT JOIN profiles p ON p.unique_id = ce.user_unique_id
    ORDER BY ce.created_at DESC
  `) as AdminCourseEnrollmentLead[];
  return rows;
});

export const listAdminEventRegistrations = createServerFn({ method: "GET" }).handler(async () => {
  await adminOnly();
  const s = await db();
  const rows = (await s`
    SELECT er.id, er.event_id,
           COALESCE(e.title, er.event_id) AS event_title,
           e.community_slug,
           er.user_unique_id,
           COALESCE(p.name, '') AS user_name,
           COALESCE(p.gmail, '') AS email,
           COALESCE(p.mobile, '') AS mobile,
           COALESCE(p.college, '') AS college,
           COALESCE(p.year, '') AS year,
           COALESCE(p.branch, '') AS branch,
           er.status,
           COALESCE(er.price_snapshot, 0)::float AS price_snapshot,
           COALESCE(er.coins_credited, 0)::int AS coins_credited,
           er.created_at
    FROM event_registrations er
    LEFT JOIN events e ON e.id = er.event_id
    LEFT JOIN profiles p ON p.unique_id = er.user_unique_id
    ORDER BY er.created_at DESC
  `) as AdminEventRegistrationLead[];
  return rows;
});

export const createInternship = createServerFn({ method: "POST" })
  .inputValidator((d: {
    applicantName: string;
    email: string;
    role: string;
    communitySlug?: string;
    message?: string;
  }) => {
    if (!d.applicantName?.trim()) throw new Error("Name required");
    if (!d.email?.trim()) throw new Error("Email required");
    if (!d.role?.trim()) throw new Error("Role required");
    return d;
  })
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    const id = rid("int");
    await s`
      INSERT INTO internship_applications (id, applicant_name, email, role, community_slug, message)
      VALUES (${id}, ${data.applicantName.slice(0, 80)}, ${data.email.slice(0, 120)},
        ${data.role.slice(0, 80)}, ${data.communitySlug || null},
        ${(data.message || "").slice(0, 2000)})
    `;
    return { id };
  });

export const updateInternshipStatus = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string; status: "pending" | "accepted" | "rejected" }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    await s`UPDATE internship_applications SET status = ${data.status} WHERE id = ${data.id}`;
    return { ok: true };
  });

export const deleteInternship = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    await s`DELETE FROM internship_applications WHERE id = ${data.id}`;
    return { ok: true };
  });

// ---------------- Events ----------------

export const listEvents = createServerFn({ method: "GET" }).handler(async () => {
  const { getDb } = await import("./db-access.server");
  const s = await getDb();
  if (!s) return [] as DbEvent[];
  const rows = (await s`
    SELECT id, community_slug, title, description, image_url, location, starts_at,
           COALESCE(price, 0)::float AS price,
           COALESCE(coins, 0)::int AS coins,
           COALESCE(hosted_by, '') AS hosted_by,
           COALESCE(map_url, '') AS map_url,
           created_at
    FROM events ORDER BY created_at DESC
  `) as DbEvent[];
  return rows;
});

export const createEvent = createServerFn({ method: "POST" })
  .inputValidator((d: {
    title: string;
    communitySlug?: string;
    description?: string;
    imageUrl?: string;
    location?: string;
    startsAt?: string;
    hostedBy?: string;
    mapUrl?: string;
    price?: number;
    coins?: number;
  }) => {
    if (!d.title?.trim()) throw new Error("Title required");
    return d;
  })
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    const id = rid("evt");
    await s`
      INSERT INTO events (id, community_slug, title, description, image_url, location, starts_at, price, coins, hosted_by, map_url)
      VALUES (${id}, ${data.communitySlug || null}, ${data.title.slice(0, 200)},
        ${(data.description || "").slice(0, 8000)}, ${(data.imageUrl || "").slice(0, 800)},
        ${(data.location || "").slice(0, 300)}, ${(data.startsAt || "").slice(0, 120)},
        ${Math.max(0, Math.floor(Number(data.price) || 0))},
        ${Math.max(0, Math.floor(Number(data.coins) || 0))},
        ${(data.hostedBy || "").slice(0, 120)}, ${(data.mapUrl || "").slice(0, 500)})
    `;
    try {
      const { sendPushToAll } = await import("./push.server");
      await sendPushToAll({
        title: "New event on Syncpedia",
        body: data.title.slice(0, 120),
        url: `/events/${id}`,
        tag: `evt-${id}`,
      });
    } catch {}
    return { id };
  });

export const deleteEvent = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    await s`DELETE FROM events WHERE id = ${data.id}`;
    return { ok: true };
  });

export const getEvent = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => {
    if (!d.id?.trim()) throw new Error("id required");
    return { id: d.id.trim().slice(0, 80) };
  })
  .handler(async ({ data }) => {
    const s = await db();
    const rows = (await s`
      SELECT id, community_slug, title, description, image_url, location, starts_at,
             COALESCE(price, 0)::float AS price,
             COALESCE(coins, 0)::int AS coins,
             COALESCE(hosted_by, '') AS hosted_by,
             COALESCE(map_url, '') AS map_url,
             created_at
      FROM events WHERE id = ${data.id} LIMIT 1
    `) as DbEvent[];
    return rows[0] ?? null;
  });

export type EventRegistration = {
  id: string;
  event_id: string;
  user_unique_id: string;
  status: "confirmed" | "pending_payment";
  price_snapshot: number;
  coins_credited: number;
  created_at: string;
};

export const getMyEventRegistration = createServerFn({ method: "POST" })
  .inputValidator((d: { eventId: string; deviceKey: string }) => d)
  .handler(async ({ data }) => {
    const { isValidDeviceKey } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) return null;
    const s = await db();
    const profiles = (await s`
      SELECT unique_id FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { unique_id: string }[];
    const uid = profiles[0]?.unique_id;
    if (!uid) return null;
    const rows = (await s`
      SELECT id, event_id, user_unique_id, status, price_snapshot, coins_credited, created_at
      FROM event_registrations
      WHERE event_id = ${data.eventId} AND user_unique_id = ${uid}
      LIMIT 1
    `) as EventRegistration[];
    return rows[0] ?? null;
  });

export const registerForEvent = createServerFn({ method: "POST" })
  .inputValidator((d: { eventId: string; deviceKey: string }) => {
    if (!d.eventId?.trim()) throw new Error("eventId required");
    return { eventId: d.eventId.trim().slice(0, 80), deviceKey: d.deviceKey };
  })
  .handler(async ({ data }) => {
    const { isValidDeviceKey, rateLimit } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Invalid session");
    rateLimit(`event-rsvp:${data.deviceKey}`, 8, 60_000);

    const s = await db();
    const profiles = (await s`
      SELECT unique_id, name FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { unique_id: string; name: string }[];
    const profile = profiles[0];
    if (!profile) throw new Error("Create your Syncpedia profile before RSVPing.");

    const events = (await s`
      SELECT id, title, starts_at, COALESCE(price, 0)::float AS price, COALESCE(coins, 0)::int AS coins
      FROM events WHERE id = ${data.eventId} LIMIT 1
    `) as { id: string; title: string; starts_at: string; price: number; coins: number }[];
    const event = events[0];
    if (!event) throw new Error("Event not found.");

    const { isEventPast } = await import("./event-time");
    if (isEventPast(event.starts_at || "")) {
      throw new Error("This event has already ended.");
    }

    const existing = (await s`
      SELECT id, status, price_snapshot, coins_credited, created_at
      FROM event_registrations
      WHERE event_id = ${data.eventId} AND user_unique_id = ${profile.unique_id}
      LIMIT 1
    `) as EventRegistration[];
    if (existing[0]) {
      return {
        alreadyRegistered: true as const,
        registration: existing[0],
        message: "You are already registered for this event.",
      };
    }

    const price = Math.max(0, Math.floor(Number(event.price) || 0));
    const coinReward = Math.min(Math.max(0, Math.floor(Number(event.coins) || 0)), 10_000);
    const regId = `evreg_${data.eventId.slice(0, 20)}_${profile.unique_id.replace(/[^A-Z0-9]/gi, "").slice(0, 12)}`;

    if (price > 0) {
      await s`
        INSERT INTO event_registrations (id, event_id, user_unique_id, device_key, price_snapshot, status, coins_credited)
        VALUES (${regId}, ${data.eventId}, ${profile.unique_id}, ${data.deviceKey}, ${price}, 'pending_payment', 0)
      `;
      return {
        alreadyRegistered: false as const,
        registration: {
          id: regId,
          event_id: data.eventId,
          user_unique_id: profile.unique_id,
          status: "pending_payment" as const,
          price_snapshot: price,
          coins_credited: 0,
          created_at: new Date().toISOString(),
        },
        message: `Spot reserved. Pay ₹${price.toLocaleString("en-IN")} to confirm your seat.`,
        coinsPending: coinReward > 0,
        coinReward,
      };
    }

    let coinsCredited = 0;
    if (coinReward > 0) {
      const actionKey = `event:${data.eventId}`;
      const inserted = (await s`
        INSERT INTO coin_ledger (user_unique_id, action_key, amount)
        VALUES (${profile.unique_id}, ${actionKey}, ${coinReward})
        ON CONFLICT (user_unique_id, action_key) DO NOTHING
        RETURNING amount
      `) as { amount: number }[];
      coinsCredited = inserted[0]?.amount ?? 0;
    }

    await s`
      INSERT INTO event_registrations (id, event_id, user_unique_id, device_key, price_snapshot, status, coins_credited)
      VALUES (${regId}, ${data.eventId}, ${profile.unique_id}, ${data.deviceKey}, 0, 'confirmed', ${coinsCredited})
    `;

    try {
      const { tryDailyMission } = await import("./engagement.server");
      await tryDailyMission(s, profile.unique_id, "event");
    } catch {
      /* optional */
    }

    return {
      alreadyRegistered: false as const,
      registration: {
        id: regId,
        event_id: data.eventId,
        user_unique_id: profile.unique_id,
        status: "confirmed" as const,
        price_snapshot: 0,
        coins_credited: coinsCredited,
        created_at: new Date().toISOString(),
      },
      message:
        coinsCredited > 0
          ? `You're registered! +${coinsCredited} coins added to your wallet.`
          : "You're registered for this free event.",
      coinsPending: false,
      coinReward: coinsCredited,
    };
  });

// ---------------- Gigs ----------------

export const listGigs = createServerFn({ method: "GET" }).handler(async () => {
  const { fetchWebsiteGigs } = await import("./website-gigs.server");
  const remote = await fetchWebsiteGigs();

  let local: DbGig[] = [];
  try {
    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (s) {
      local = (await s`
        SELECT id, community_slug, title, poster, description, image_url, location, duration,
               COALESCE(pay, 0)::float AS pay,
               COALESCE(coins, 0)::int AS coins, created_at
        FROM gigs ORDER BY created_at DESC
      `) as DbGig[];
    }
  } catch {
    local = [];
  }

  const seen = new Set(remote.map((g) => g.id));
  return [...remote, ...local.filter((g) => !seen.has(g.id))];
});

export const getGig = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => {
    if (!d.id?.trim()) throw new Error("id required");
    return { id: d.id.trim().slice(0, 80) };
  })
  .handler(async ({ data }) => {
    const { fetchWebsiteGig } = await import("./website-gigs.server");
    const remote = await fetchWebsiteGig(data.id);
    if (remote) return remote;

    const s = await db();
    const rows = (await s`
      SELECT id, community_slug, title, poster, description, image_url, location, duration,
             COALESCE(pay, 0)::float AS pay,
             COALESCE(coins, 0)::int AS coins, created_at
      FROM gigs WHERE id = ${data.id} LIMIT 1
    `) as DbGig[];
    return rows[0] ?? null;
  });

export const createGig = createServerFn({ method: "POST" })
  .inputValidator((d: {
    title: string;
    poster?: string;
    communitySlug?: string;
    description?: string;
    imageUrl?: string;
    location?: string;
    duration?: string;
    pay?: number;
    coins?: number;
  }) => {
    if (!d.title?.trim()) throw new Error("Title required");
    return d;
  })
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    const id = rid("gig");
    await s`
      INSERT INTO gigs (id, community_slug, title, poster, description, image_url, location, duration, pay, coins)
      VALUES (${id}, ${data.communitySlug || null}, ${data.title.slice(0, 200)},
        ${(data.poster || "").slice(0, 120)}, ${(data.description || "").slice(0, 2000)},
        ${(data.imageUrl || "").slice(0, 800)}, ${(data.location || "").slice(0, 120)},
        ${(data.duration || "").slice(0, 80)},
        ${Math.max(0, Math.floor(Number(data.pay) || 0))}, ${Math.max(0, Math.floor(Number(data.coins) || 0))})
    `;
    try {
      const { sendPushToAll } = await import("./push.server");
      await sendPushToAll({
        title: "New earning opportunity",
        body: data.title.slice(0, 120),
        url: "/quizzes?tab=earnings",
        tag: `gig-${id}`,
      });
    } catch {}
    return { id };
  });

export const deleteGig = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    await s`DELETE FROM gigs WHERE id = ${data.id}`;
    return { ok: true };
  });

// ---------------- Job / internship postings ----------------

/** Student Jobs tab — only website Admin Jobs board (no seed / fake local postings). */
export const listInternshipPostings = createServerFn({ method: "GET" }).handler(async () => {
  const { fetchWebsiteInternshipPostings } = await import("./website-jobs.server");
  return fetchWebsiteInternshipPostings();
});

/** App-admin local rows only (legacy). Prefer website Admin → Jobs for live openings. */
export const listLocalInternshipPostings = createServerFn({ method: "GET" }).handler(async () => {
  const { getDb } = await import("./db-access.server");
  const s = await getDb();
  if (!s) return [] as DbInternshipPosting[];
  const rows = (await s`
    SELECT id, community_slug, role, company, description, image_url, location, mode, duration,
           COALESCE(stipend, 0)::float AS stipend,
           COALESCE(coins, 0)::int AS coins, created_at
    FROM internship_postings
    WHERE id NOT LIKE 'seed_ipt_%'
    ORDER BY created_at DESC
  `) as DbInternshipPosting[];
  return rows.map((p) => ({ ...p, source: "local" as const }));
});

export const getInternshipPosting = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => {
    if (!d.id?.trim()) throw new Error("id required");
    return { id: d.id.trim().slice(0, 80) };
  })
  .handler(async ({ data }) => {
    const s = await db();
    const rows = (await s`
      SELECT id, community_slug, role, company, description, image_url, location, mode, duration,
             COALESCE(stipend, 0)::float AS stipend,
             COALESCE(coins, 0)::int AS coins, created_at
      FROM internship_postings WHERE id = ${data.id} LIMIT 1
    `) as DbInternshipPosting[];
    if (rows[0]) return { ...rows[0], source: "local" as const };
    const { fetchWebsiteInternshipPosting } = await import("./website-jobs.server");
    return fetchWebsiteInternshipPosting(data.id);
  });

export const getMyInternshipApplication = createServerFn({ method: "POST" })
  .inputValidator((d: { postingId: string; deviceKey: string }) => d)
  .handler(async ({ data }) => {
    const { isValidDeviceKey } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) return null;
    const s = await db();
    const profiles = (await s`
      SELECT unique_id FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { unique_id: string }[];
    const uid = profiles[0]?.unique_id;
    if (!uid) return null;
    const rows = (await s`
      SELECT id, posting_id, applicant_name, email,
             COALESCE(phone, '') AS phone,
             COALESCE(college, '') AS college,
             COALESCE(year, '') AS year,
             COALESCE(passing_year, '') AS passing_year,
             COALESCE(branch, '') AS branch,
             COALESCE(linkedin, '') AS linkedin,
             role, community_slug, message,
             COALESCE(resume_name, '') AS resume_name,
             COALESCE(resume_data, '') AS resume_data,
             user_unique_id, status, created_at
      FROM internship_applications
      WHERE posting_id = ${data.postingId} AND user_unique_id = ${uid}
      LIMIT 1
    `) as DbInternship[];
    return rows[0] ?? null;
  });

export const submitInternshipApplication = createServerFn({ method: "POST" })
  .inputValidator((d: {
    postingId: string;
    deviceKey: string;
    applicantName: string;
    email: string;
    phone?: string;
    college?: string;
    year?: string;
    passingYear?: string;
    branch?: string;
    linkedin?: string;
    message?: string;
    resumeName?: string;
    resumeData?: string;
  }) => {
    if (!d.postingId?.trim()) throw new Error("postingId required");
    if (!d.applicantName?.trim()) throw new Error("Name required");
    if (!d.email?.trim()) throw new Error("Email required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) throw new Error("Valid email required");
    if (!d.college?.trim() || d.college.trim().length < 2) throw new Error("College required");
    if (!d.year?.trim()) throw new Error("Academic year required");
    if (!d.passingYear?.trim() || !/^\d{4}$/.test(d.passingYear.trim())) {
      throw new Error("Passing year required");
    }
    if (!d.branch?.trim()) throw new Error("Branch required");
    if (d.resumeData && d.resumeData.length > 600_000) throw new Error("Resume file is too large (max ~400KB)");
    return d;
  })
  .handler(async ({ data }) => {
    const { isValidDeviceKey, rateLimit } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Invalid session");
    rateLimit(`internship-apply:${data.deviceKey}`, 5, 120_000);

    const s = await db();
    const profiles = (await s`
      SELECT unique_id, name, gmail FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { unique_id: string; name: string; gmail: string | null }[];
    const profile = profiles[0];
    if (!profile) throw new Error("Create your Syncpedia profile before applying.");

    const postings = (await s`
      SELECT id, role, community_slug, company
      FROM internship_postings WHERE id = ${data.postingId} LIMIT 1
    `) as { id: string; role: string; community_slug: string | null; company: string }[];
    let posting = postings[0];
    if (!posting) {
      const { fetchWebsiteInternshipPosting } = await import("./website-jobs.server");
      const web = await fetchWebsiteInternshipPosting(data.postingId);
      if (web) {
        posting = {
          id: web.id,
          role: web.role,
          community_slug: web.community_slug,
          company: web.company,
        };
      }
    }
    if (!posting) throw new Error("Job not found.");

    const existing = (await s`
      SELECT id, status FROM internship_applications
      WHERE posting_id = ${data.postingId} AND user_unique_id = ${profile.unique_id}
      LIMIT 1
    `) as { id: string; status: string }[];
    if (existing[0]) {
      return {
        alreadyApplied: true as const,
        id: existing[0].id,
        message: "You already applied for this role.",
      };
    }

    const id = rid("int");
    await s`
      INSERT INTO internship_applications (
        id, posting_id, applicant_name, email, phone, college, year, passing_year, branch, linkedin,
        role, community_slug, message, resume_name, resume_data, user_unique_id, status
      )
      VALUES (
        ${id}, ${data.postingId},
        ${data.applicantName.slice(0, 80)},
        ${data.email.trim().slice(0, 120)},
        ${(data.phone || "").slice(0, 20)},
        ${(data.college || "").trim().slice(0, 120)},
        ${(data.year || "").slice(0, 40)},
        ${(data.passingYear || "").trim().slice(0, 10)},
        ${(data.branch || "").slice(0, 80)},
        ${(data.linkedin || "").slice(0, 200)},
        ${posting.role.slice(0, 120)},
        ${posting.community_slug || null},
        ${(data.message || "").slice(0, 2000)},
        ${(data.resumeName || "").slice(0, 120)},
        ${(data.resumeData || "").slice(0, 600_000)},
        ${profile.unique_id},
        'pending'
      )
    `;

    const coinReward = 0;
    if (coinReward > 0) {
      const actionKey = `internship:${data.postingId}`;
      await s`
        INSERT INTO coin_ledger (user_unique_id, action_key, amount)
        VALUES (${profile.unique_id}, ${actionKey}, ${coinReward})
        ON CONFLICT (user_unique_id, action_key) DO NOTHING
      `;
    }

    try {
      const { trackMeta } = await import("./meta-capi.server");
      trackMeta({
        eventName: "SubmitApplication",
        eventId: `app_${id}`,
        eventSourceUrl: `https://app.syncpedia.in/internships/${encodeURIComponent(data.postingId)}`,
        email: data.email.trim(),
        phone: data.phone || "",
        externalId: profile.unique_id,
        customData: {
          content_name: posting.role,
          content_category: "internship",
        },
      });
      trackMeta({
        eventName: "Lead",
        eventId: `lead_int_${id}`,
        eventSourceUrl: `https://app.syncpedia.in/internships/${encodeURIComponent(data.postingId)}`,
        email: data.email.trim(),
        phone: data.phone || "",
        externalId: profile.unique_id,
      });
    } catch {
      /* optional */
    }

    return {
      alreadyApplied: false as const,
      id,
      message: "Application submitted! The team will review your profile soon.",
    };
  });

export const createInternshipPosting = createServerFn({ method: "POST" })
  .inputValidator((d: {
    role: string;
    company?: string;
    communitySlug?: string;
    description?: string;
    imageUrl?: string;
    location?: string;
    mode?: string;
    duration?: string;
    stipend?: number;
    coins?: number;
  }) => {
    if (!d.role?.trim()) throw new Error("Role required");
    return d;
  })
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    const id = rid("ipt");
    await s`
      INSERT INTO internship_postings (id, community_slug, role, company, description, image_url, location, mode, duration, stipend, coins)
      VALUES (${id}, ${data.communitySlug || null}, ${data.role.slice(0, 120)},
        ${(data.company || "").slice(0, 120)}, ${(data.description || "").slice(0, 2000)},
        ${(data.imageUrl || "").slice(0, 800)}, ${(data.location || "").slice(0, 120)},
        ${(data.mode || "Remote").slice(0, 30)}, ${(data.duration || "").slice(0, 80)},
        ${Math.max(0, Math.floor(Number(data.stipend) || 0))}, ${Math.max(0, Math.floor(Number(data.coins) || 0))})
    `;
    try {
      const { sendPushToAll } = await import("./push.server");
      await sendPushToAll({
        title: "New internship posted",
        body: `${data.role}${data.company ? " · " + data.company : ""}`.slice(0, 120),
        url: "/courses?tab=internship",
        tag: `ipt-${id}`,
      });
    } catch {}
    return { id };
  });

export const deleteInternshipPosting = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    await adminOnly();
    const s = await db();
    await s`DELETE FROM internship_postings WHERE id = ${data.id}`;
    return { ok: true };
  });
