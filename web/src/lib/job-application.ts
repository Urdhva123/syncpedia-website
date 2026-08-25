/** Shared job-application draft shape + step validators (client). */

export type JobApplicationDraft = {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  dob: string;
  gender: string;
  qualification: string;
  college: string;
  fieldOfStudy: string;
  experienceLevel: string;
  salesBd: string; // "yes" | "no" | ""
  salesBdNotes: string;
  resumeName: string;
  resumeBase64: string;
  resumeMime: string;
  portfolio: string;
  motivation: string;
  officeOk: string; // "yes" | "no" | ""
  joiningDate: string;
  expectedPay: string;
  hearAbout: string;
  consent: boolean;
};

export const EMPTY_DRAFT: JobApplicationDraft = {
  fullName: "",
  phone: "",
  email: "",
  city: "",
  dob: "",
  gender: "",
  qualification: "",
  college: "",
  fieldOfStudy: "",
  experienceLevel: "",
  salesBd: "",
  salesBdNotes: "",
  resumeName: "",
  resumeBase64: "",
  resumeMime: "",
  portfolio: "",
  motivation: "",
  officeOk: "",
  joiningDate: "",
  expectedPay: "",
  hearAbout: "",
  consent: false,
};

export const QUALIFICATIONS = ["10th", "12th", "Diploma", "Graduate", "Postgraduate"] as const;
export const EXPERIENCE_LEVELS = ["Fresher", "<1 year", "1-3 years", "3+ years"] as const;
export const HEAR_ABOUT = [
  "Syncpedia website",
  "Referral",
  "LinkedIn",
  "Instagram",
  "Other",
] as const;
export const GENDERS = ["Male", "Female", "Other", "Prefer not to say"] as const;

export type FieldErrors = Partial<Record<keyof JobApplicationDraft, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/.+/i;

export function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function isAdult(dob: string, minAge = 18): boolean {
  if (!dob) return false;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= minAge;
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function validateStep1(d: JobApplicationDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (!d.fullName.trim()) errors.fullName = "Enter your full name";
  const phone = normalizeIndianPhone(d.phone);
  if (!phone) errors.phone = "Enter your phone number";
  else if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = "Enter a valid 10-digit phone number";
  if (!d.email.trim()) errors.email = "Enter your email";
  else if (!EMAIL_RE.test(d.email.trim())) errors.email = "Enter a valid email address";
  if (!d.city.trim()) errors.city = "Enter your city / location";
  if (!d.dob) errors.dob = "Enter your date of birth";
  else if (!isAdult(d.dob)) errors.dob = "You must be at least 18 years old for this role";
  return errors;
}

export function validateStep2(d: JobApplicationDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (!d.qualification) errors.qualification = "Select your highest qualification";
  if (d.college.trim().length < 2) errors.college = "Enter your college name";
  if (!d.experienceLevel) errors.experienceLevel = "Select your work experience";
  if (!d.salesBd) errors.salesBd = "Select yes or no";
  else if (d.salesBd === "yes" && d.salesBdNotes.trim().length < 10) {
    errors.salesBdNotes = "Briefly describe your sales / BD experience";
  }
  if (!d.resumeBase64 || !d.resumeName) errors.resumeName = "Upload your resume (PDF / DOC / DOCX)";
  if (d.portfolio.trim() && !URL_RE.test(d.portfolio.trim())) {
    errors.portfolio = "Enter a valid URL starting with https://";
  }
  return errors;
}

export function validateStep3(d: JobApplicationDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (d.motivation.trim().length < 30) {
    errors.motivation = "Please write at least 30 characters";
  }
  if (d.officeOk !== "yes" && d.officeOk !== "no") {
    errors.officeOk = "Please answer yes or no";
  }
  if (!d.joiningDate) errors.joiningDate = "Select your preferred joining date";
  else if (d.joiningDate < todayIsoDate()) {
    errors.joiningDate = "Joining date must be today or later";
  }
  if (d.expectedPay.trim() && !/^\d{3,8}$/.test(d.expectedPay.trim())) {
    errors.expectedPay = "Enter a whole number in INR (optional)";
  }
  if (!d.hearAbout) errors.hearAbout = "Tell us how you heard about this role";
  if (!d.consent) errors.consent = "Confirm the details above are accurate";
  return errors;
}

export function draftStorageKey(jobId: string) {
  return `syncpedia_job_apply_draft:${jobId}`;
}

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const ALLOWED_RESUME_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
