import { isValidUniqueId } from "./profile-ids";

export const REFERRAL_STORAGE_KEY = "syncpedia_referral";

/** Normalize a Syncpedia referral / member ID. */
export function normalizeReferralId(raw: string | null | undefined): string | null {
  const id = String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/^@/, "");
  if (!id || !isValidUniqueId(id)) return null;
  return id;
}

/** Persist referral from `?ref=` (or `?referral=`) so signup can credit both members. */
export function captureReferralFromUrl(search?: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const q = new URLSearchParams(search ?? window.location.search);
    const raw = q.get("ref") || q.get("referral") || "";
    const id = normalizeReferralId(raw);
    if (!id) return readStoredReferral();
    window.localStorage.setItem(REFERRAL_STORAGE_KEY, id);
    return id;
  } catch {
    return readStoredReferral();
  }
}

export function readStoredReferral(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return normalizeReferralId(window.localStorage.getItem(REFERRAL_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function clearStoredReferral() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function writeStoredReferral(raw: string) {
  const id = normalizeReferralId(raw);
  if (typeof window === "undefined" || !id) return null;
  try {
    window.localStorage.setItem(REFERRAL_STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
  return id;
}

/** Invite link that lands on home with ?ref= so onboarding picks it up. */
export function inviteSharePath(uniqueId: string): string {
  const id = normalizeReferralId(uniqueId) || uniqueId.trim();
  if (typeof window === "undefined") {
    return `/?ref=${encodeURIComponent(id)}`;
  }
  return `${window.location.origin}/?ref=${encodeURIComponent(id)}`;
}
