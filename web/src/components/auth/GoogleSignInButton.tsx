"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { appsApiBase } from "@/lib/api";
import { useTurnstileToken } from "@/components/contact/useTurnstileToken";

type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (opts: Record<string, unknown>) => void;
      renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleAccounts;
  }
}

const SAFE_SIGNIN = "Sign-in is temporarily unavailable. Please try again shortly.";

export function GoogleSignInButton({
  configPath,
  authPath,
  turnstileAction,
  onSuccess,
  buttonWidth = 360,
  statusClassName = "admin-status auth-google-status",
}: {
  configPath: string;
  authPath: string;
  turnstileAction: string;
  onSuccess: (data: Record<string, unknown>) => void;
  buttonWidth?: number;
  statusClassName?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Loading Google sign-in…");
  const { Host, getToken, enabled, ready: turnstileReady } = useTurnstileToken();
  const booted = useRef(false);

  const handleCredential = useCallback(
    async (response: { credential: string }) => {
      setStatus("Signing in…");
      try {
        let turnstileToken: string | null = null;
        if (enabled) {
          try {
            turnstileToken = await getToken(turnstileAction);
          } catch {
            console.error("[Syncpedia] turnstile", turnstileAction);
            setStatus(SAFE_SIGNIN);
            return;
          }
        }
        const body: Record<string, string> = { credential: response.credential };
        if (turnstileToken) body.turnstileToken = turnstileToken;
        const res = await fetch(`${appsApiBase()}${authPath}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
          error?: string;
        };
        if (!res.ok) {
          console.error("[Syncpedia] google auth", data);
          setStatus(SAFE_SIGNIN);
          return;
        }
        onSuccess(data);
      } catch {
        console.error("[Syncpedia] google auth");
        setStatus(SAFE_SIGNIN);
      }
    },
    [authPath, enabled, getToken, onSuccess, turnstileAction],
  );

  useEffect(() => {
    if (!turnstileReady || booted.current) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`${appsApiBase()}${configPath}`);
        const data = (await res.json().catch(() => ({}))) as { googleClientId?: string };
        if (!res.ok || !data.googleClientId) {
          console.error("[Syncpedia] auth-config");
          if (!cancelled) setStatus(SAFE_SIGNIN);
          return;
        }

        const waitGoogle = () =>
          new Promise<void>((resolve) => {
            const tick = () => {
              if (window.google?.accounts?.id) resolve();
              else setTimeout(tick, 80);
            };
            tick();
          });

        await waitGoogle();
        if (cancelled || !wrapRef.current) return;
        booted.current = true;
        window.google!.accounts.id.initialize({
          client_id: data.googleClientId,
          callback: handleCredential,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        wrapRef.current.innerHTML = "";
        window.google!.accounts.id.renderButton(wrapRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          width: buttonWidth,
        });
        setStatus("");
      } catch {
        console.error("[Syncpedia] auth boot");
        if (!cancelled) setStatus(SAFE_SIGNIN);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [buttonWidth, configPath, handleCredential, turnstileReady]);

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      {Host}
      <div ref={wrapRef} className="google-btn-wrap" />
      {status ? (
        <p className={statusClassName} role="status">
          {status}
        </p>
      ) : null}
    </>
  );
}
