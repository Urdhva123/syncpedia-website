export type StudentSession = {
  name: string;
  email: string;
  phone?: string;
  token: string;
  picture?: string;
  /** Permanent Syncpedia student ID (SYNC-XXXXXXXX) — unique forever. */
  studentId?: string;
  role: "student";
  provider?: string;
  createdAt?: string;
};

const KEY = "syncpedia_session_v1";

export function readStudentSession(): StudentSession | null {
  if (typeof window === "undefined") return null;
  try {
    const local = JSON.parse(localStorage.getItem(KEY) || "null") as StudentSession | null;
    if (local?.email && local?.token) return local;
  } catch {
    /* ignore */
  }
  return null;
}

export function writeStudentSession(session: StudentSession) {
  localStorage.setItem(KEY, JSON.stringify(session));
  const payload = encodeURIComponent(JSON.stringify(session));
  let cookie = `${KEY}=${payload}; Path=/; Max-Age=2592000; SameSite=Lax`;
  if (typeof location !== "undefined" && location.hostname.endsWith("syncpedia.in")) {
    cookie += "; Domain=.syncpedia.in; Secure";
  }
  document.cookie = cookie;
}

export function clearStudentSession() {
  localStorage.removeItem(KEY);
  let cookie = `${KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
  if (typeof location !== "undefined" && location.hostname.endsWith("syncpedia.in")) {
    cookie += "; Domain=.syncpedia.in; Secure";
  }
  document.cookie = cookie;
}

const ADMIN_TOKEN = "syncpedia_admin_token";
const ADMIN_EMAIL = "syncpedia_admin_email";

export function readAdminSession(): { token: string; email: string } | null {
  if (typeof window === "undefined") return null;
  const token = sessionStorage.getItem(ADMIN_TOKEN);
  const email = sessionStorage.getItem(ADMIN_EMAIL) || "";
  if (!token) return null;
  return { token, email };
}

export function writeAdminSession(token: string, email: string) {
  sessionStorage.setItem(ADMIN_TOKEN, token);
  sessionStorage.setItem(ADMIN_EMAIL, email);
}

export function clearAdminSession() {
  sessionStorage.removeItem(ADMIN_TOKEN);
  sessionStorage.removeItem(ADMIN_EMAIL);
}
