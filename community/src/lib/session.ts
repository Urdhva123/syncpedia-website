/** Client session keys — keep in sync with onboarding + settings. */
export const DEVICE_KEY = "syncpedia_device_key";
export const PROFILE_CACHE = "syncpedia_profile";
export const IDENTITY_KEY = "syncpedia:identity";
export const VERIFIED_GMAIL_KEY = "syncpedia_verified_gmail";
export const VERIFIED_MOBILE_KEY = "syncpedia_verified_mobile";
export const INTERESTS_KEY = "syncpedia_interests";
export const SIGNED_OUT_KEY = "syncpedia_signed_out";
export const PROFILE_SYNCED_EVENT = "syncpedia:profile-synced";

export function isSignedOut(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(SIGNED_OUT_KEY) === "1";
}

export function clearSignedOutFlag() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SIGNED_OUT_KEY);
}

export function getOrCreateDeviceKey(): string {
  if (typeof window === "undefined") return "";
  let k = localStorage.getItem(DEVICE_KEY);
  if (!k) {
    k = "dev_" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    localStorage.setItem(DEVICE_KEY, k);
  }
  return k;
}

export function readDeviceKey(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(DEVICE_KEY) ?? "";
}

/** Wipe local sign-in state so onboarding can show again. */
export function clearLocalSession() {
  if (typeof window === "undefined") return;
  localStorage.setItem(SIGNED_OUT_KEY, "1");
  localStorage.removeItem(PROFILE_CACHE);
  try { sessionStorage.removeItem(PROFILE_CACHE); } catch { /* ignore */ }
  localStorage.removeItem(IDENTITY_KEY);
  localStorage.removeItem(VERIFIED_GMAIL_KEY);
  localStorage.removeItem(VERIFIED_MOBILE_KEY);
  localStorage.removeItem(DEVICE_KEY);
  localStorage.removeItem(INTERESTS_KEY);
  localStorage.removeItem("syncpedia_push_endpoint");
}

export const SIGNED_OUT_EVENT = "syncpedia:signed-out";
export const OPEN_ONBOARDING_EVENT = "syncpedia:open-onboarding";
export const FORCE_ONBOARDING_KEY = "syncpedia:force-onboarding";

/** Re-open signup when an action needs a server-side profile. */
export function openOnboarding() {
  if (typeof window === "undefined") return;
  clearSignedOutFlag();
  sessionStorage.setItem(FORCE_ONBOARDING_KEY, "1");
  window.dispatchEvent(new CustomEvent(OPEN_ONBOARDING_EVENT));
}

export function consumeForceOnboarding(): boolean {
  if (typeof window === "undefined") return false;
  if (sessionStorage.getItem(FORCE_ONBOARDING_KEY) !== "1") return false;
  sessionStorage.removeItem(FORCE_ONBOARDING_KEY);
  return true;
}

/** Instant client sign-out — dispatches event so UI updates without a full reload. */
export function signOutLocally() {
  clearLocalSession();
  window.dispatchEvent(new CustomEvent(SIGNED_OUT_EVENT));
}

function readCachedProfile(): import("./profiles.functions").DbProfile | null {
  if (typeof window === "undefined" || isSignedOut()) return null;
  try {
    const raw =
      localStorage.getItem(PROFILE_CACHE) || sessionStorage.getItem(PROFILE_CACHE);
    return raw ? (JSON.parse(raw) as import("./profiles.functions").DbProfile) : null;
  } catch {
    return null;
  }
}

export function hasCachedProfile(): boolean {
  return readCachedProfile() != null;
}

export function readVerifiedGmail(): string | null {
  if (typeof window === "undefined" || isSignedOut()) return null;
  const fromProfile = readCachedProfile()?.gmail?.trim();
  if (fromProfile) return fromProfile.toLowerCase();
  const stored = localStorage.getItem(VERIFIED_GMAIL_KEY)?.trim();
  return stored ? stored.toLowerCase() : null;
}

export function writeVerifiedGmail(gmail: string) {
  if (typeof window === "undefined") return;
  const norm = gmail.trim().toLowerCase();
  if (norm) localStorage.setItem(VERIFIED_GMAIL_KEY, norm);
}

export function readVerifiedMobile(): string | null {
  if (typeof window === "undefined" || isSignedOut()) return null;
  const fromProfile = readCachedProfile()?.mobile?.trim();
  if (fromProfile) return fromProfile.replace(/\D/g, "");
  const stored = localStorage.getItem(VERIFIED_MOBILE_KEY)?.trim();
  return stored ? stored.replace(/\D/g, "") : null;
}

export function writeVerifiedMobile(mobile: string) {
  if (typeof window === "undefined") return;
  const norm = mobile.replace(/\D/g, "");
  if (norm) localStorage.setItem(VERIFIED_MOBILE_KEY, norm);
}

/** Persist profile + notify identity layer (avatar, unique id) to refresh. */
export function persistProfileCache(profile: import("./profiles.functions").DbProfile) {
  if (typeof window === "undefined") return;
  clearSignedOutFlag();
  const raw = JSON.stringify(profile);
  try {
    localStorage.setItem(PROFILE_CACHE, raw);
  } catch {
    /* quota / private mode */
  }
  try {
    sessionStorage.setItem(PROFILE_CACHE, raw);
  } catch {
    /* ignore */
  }
  if (profile.device_key) {
    try {
      localStorage.setItem(DEVICE_KEY, profile.device_key);
    } catch {
      /* ignore */
    }
  }
  if (profile.mobile?.trim()) writeVerifiedMobile(profile.mobile);
  if (profile.gmail?.trim()) writeVerifiedGmail(profile.gmail);
  window.dispatchEvent(new CustomEvent(PROFILE_SYNCED_EVENT, { detail: profile }));
}

export { readCachedProfile };
