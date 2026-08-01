/* Syncpedia session helper - client gate + hashed token for API calls.
   Shared across *.syncpedia.in via cookie so students portal and website stay in sync. */
(() => {
  const KEY = "syncpedia_session_v1";

  const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));

  const sha256 = async (text: string) => {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return toB64(hash);
  };

  const cookieOpts = () => {
    if (!location.hostname.endsWith("syncpedia.in")) return "";
    return "; Domain=.syncpedia.in; Secure; SameSite=Lax";
  };

  const readCookie = () => {
    const match = document.cookie.match(new RegExp(`(?:^|; )${KEY}=([^;]*)`));
    if (!match) return null;
    try {
      return JSON.parse(decodeURIComponent(match[1]));
    } catch {
      return null;
    }
  };

  const read = () => {
    try {
      const local = JSON.parse(localStorage.getItem(KEY) || "null");
      if (local && local.email && local.token) return local;
    } catch (_) {}
    return readCookie();
  };

  const write = (session: any) => {
    localStorage.setItem(KEY, JSON.stringify(session));
    const payload = encodeURIComponent(JSON.stringify(session));
    document.cookie = `${KEY}=${payload}; Path=/; Max-Age=2592000${cookieOpts()}`;
  };

  const clear = () => {
    localStorage.removeItem(KEY);
    document.cookie = `${KEY}=; Path=/; Max-Age=0${cookieOpts()}`;
  };

  const requireAuth = (redirectTo = "login.html") => {
    const session = read();
    if (!session || !session.email || !session.token) {
      const next = encodeURIComponent(location.pathname.split("/").pop() + location.search);
      location.href = `${redirectTo}?next=${next}`;
      return null;
    }
    return session;
  };

  const saveFromForm = async (form: HTMLFormElement, extra: Record<string, any> = {}) => {
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim().toLowerCase();
    const phone = String(data.get("phone") || "").trim();
    const password = String(data.get("password") || "");
    if (!email || !password) throw new Error("Email and password are required.");
    const token = await sha256(`${email}::${password}::syncpedia`);
    const session = {
      name: name || email.split("@")[0],
      email,
      phone,
      token,
      role: "student",
      createdAt: new Date().toISOString(),
      ...extra
    };
    write(session);
    return session;
  };

  window.SyncpediaAuth = { read, write, clear, requireAuth, saveFromForm, sha256 };
})();
