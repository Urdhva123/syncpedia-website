/* Student + shared Google (Gmail) sign-in for Syncpedia */
(() => {
  const API = () =>
    window.SYNCPEDIA_TRACKING?.appsApi ||
    window.SYNCPEDIA_APPS_API ||
    (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://localhost:8790" : "https://api.syncpedia.in");

  const S = () => window.SyncSafe;
  const statusEl = () => document.getElementById("auth-status");
  const setStatus = (msg: string) => {
    const el = statusEl();
    if (el) el.textContent = msg;
  };

  const nextPath = () => {
    const params = new URLSearchParams(location.search);
    const next = params.get("next");
    if (next && !next.startsWith("http") && !next.includes("://")) return next;
    return "dashboard.html";
  };

  async function finishStudent(data: Record<string, any>) {
    window.SyncpediaAuth!.write({
      name: data.name || data.email.split("@")[0],
      email: data.email,
      phone: data.phone || "",
      token: data.token,
      picture: data.picture || "",
      role: "student",
      provider: "google",
      createdAt: new Date().toISOString()
    });
    location.href = nextPath();
  }

  async function handleStudentGoogle(response: { credential: string }) {
    setStatus("Signing in with Gmail…");
    try {
      let turnstileToken: string | null = null;
      try {
        turnstileToken = (await window.SyncpediaTurnstile?.getToken?.("student_google")) ?? null;
      } catch (err) {
        S()?.logTech?.("student turnstile", err);
        setStatus(S()?.SAFE?.signIn || "Sign-in is temporarily unavailable. Please try again shortly.");
        return;
      }
      const body: Record<string, string> = { credential: response.credential };
      if (turnstileToken) body.turnstileToken = turnstileToken;
      const res = await fetch(`${API()}/api/students/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gmail login failed");
      await finishStudent(data);
    } catch (err) {
      S()?.logTech?.("student google login", err);
      setStatus(S()?.friendly?.(err, S()?.SAFE?.signIn) || "Sign-in is temporarily unavailable. Please try again shortly.");
    }
  }

  window.handleStudentGoogle = handleStudentGoogle;

  async function bootStudentGoogle(buttonMountId = "google-btn-wrap"): Promise<void> {
    const mount = document.getElementById(buttonMountId);
    if (!mount) return;

    setStatus("Loading Google sign-in…");
    try {
      const res = await fetch(`${API()}/api/students/auth-config`);
      const data = await res.json();
      if (!res.ok || !data.googleClientId) {
        S()?.logTech?.("student auth-config", { status: res.status, data });
        setStatus(S()?.SAFE?.signIn || "Sign-in is temporarily unavailable. Please try again shortly.");
        return;
      }

      const ready = () => {
        if (!window.google?.accounts?.id) {
          setTimeout(ready, 120);
          return;
        }
        window.google!.accounts!.id!.initialize({
          client_id: data.googleClientId,
          callback: handleStudentGoogle,
          auto_select: false,
          cancel_on_tap_outside: true
        });
        window.google!.accounts!.id!.renderButton(mount, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          width: 320
        });
        setStatus("Continue with your Gmail to enter the student portal.");
      };
      ready();
    } catch (err) {
      S()?.logTech?.("student google boot", err);
      setStatus(S()?.SAFE?.signIn || "Sign-in is temporarily unavailable. Please try again shortly.");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => bootStudentGoogle());
  } else {
    bootStudentGoogle();
  }

  window.SyncpediaStudentGoogle = { bootStudentGoogle, handleStudentGoogle };
})();
