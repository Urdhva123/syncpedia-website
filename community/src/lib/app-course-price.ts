/** Fixed checkout price for every course on app.syncpedia.in. */
export const APP_COURSE_PRICE_INR = 99;

/** Coins credited when a member enrolls in a certification. */
export const CERTIFICATION_COIN_REWARD = 200;

export function withAppCoursePrice<T extends { price: number }>(row: T): T {
  return { ...row, price: APP_COURSE_PRICE_INR, coins: CERTIFICATION_COIN_REWARD } as T;
}

/** Slug sent to the Apps API so Razorpay always charges ₹99 for app courses. */
export function appPaymentSlug(courseId: string): string {
  const id = String(courseId || "").trim().slice(0, 80);
  if (id.startsWith("lms_") || id.startsWith("crs_") || id.startsWith("app-course-")) return id;
  return `app-course-${id}`.slice(0, 120);
}
