/** Course prices in INR paise for Razorpay (1 INR = 100 paise). */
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
  default: 1600000,
};

export function amountPaise(slug: string): number {
  return COURSE_PRICES[slug] || COURSE_PRICES.default;
}
