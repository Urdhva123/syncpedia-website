/* Course prices in INR paise for Razorpay (1 INR = 100 paise).
   App courses on app.syncpedia.in (lms_ / crs_ ids) are always Rs 99. */
const COURSE_PRICES = {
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

const APP_COURSE_PRICE_PAISE = 9900;

function isAppCourseSlug(slug) {
  const s = String(slug || "");
  return s.startsWith("lms_") || s.startsWith("crs_") || s.startsWith("app-course-");
}

function isKnownCourseSlug(slug) {
  const s = String(slug || "").trim();
  if (!s) return false;
  if (isAppCourseSlug(s)) return true;
  return Object.prototype.hasOwnProperty.call(COURSE_PRICES, s);
}

function amountPaise(slug) {
  if (isAppCourseSlug(slug)) return APP_COURSE_PRICE_PAISE;
  if (!Object.prototype.hasOwnProperty.call(COURSE_PRICES, slug)) return null;
  return COURSE_PRICES[slug];
}

module.exports = COURSE_PRICES;
module.exports.APP_COURSE_PRICE_PAISE = APP_COURSE_PRICE_PAISE;
module.exports.amountPaise = amountPaise;
module.exports.isAppCourseSlug = isAppCourseSlug;
module.exports.isKnownCourseSlug = isKnownCourseSlug;
