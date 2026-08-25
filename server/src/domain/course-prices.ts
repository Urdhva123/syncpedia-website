/** Course prices in INR paise for Razorpay (1 INR = 100 paise). App courses (lms_ / crs_) are always ₹99. */
export const APP_COURSE_PRICE_INR = 99;
export const APP_COURSE_PRICE_PAISE = APP_COURSE_PRICE_INR * 100;

export function isAppCourseSlug(slug: string): boolean {
  const s = String(slug || "");
  return s.startsWith("lms_") || s.startsWith("crs_") || s.startsWith("app-course-");
}

export const COURSE_PRICES: Record<string, number> = {
  "artificial-intelligence": 2481700,
  "machine-learning": 2315700,
  "data-science": 2398700,
  "data-analysis": 1568700,
  "data-science-analytics": 2647700,
  "python-programming": 1236700,
  "java-programming": 1319700,
  "full-stack-web": 2730700,
  "android-development": 2149700,
  "ui-ux-design": 1651700,
  "graphic-design": 1402700,
  "software-testing": 1485700,
  "cybersecurity-ethical-hacking-pro": 3599900,
  "cybersecurity-ethical-hacking-pro-foundation": 3599900,
  "cybersecurity-ethical-hacking-pro-cehp": 3899900,
};

/** Reject unknown slugs — never invent a fallback price (stops order-flood phishing). */
export function isKnownCourseSlug(slug: string): boolean {
  const s = String(slug || "").trim();
  if (!s) return false;
  if (isAppCourseSlug(s)) return true;
  return Object.prototype.hasOwnProperty.call(COURSE_PRICES, s);
}

export function amountPaise(slug: string): number | null {
  if (isAppCourseSlug(slug)) return APP_COURSE_PRICE_PAISE;
  const price = COURSE_PRICES[slug];
  return typeof price === "number" ? price : null;
}
