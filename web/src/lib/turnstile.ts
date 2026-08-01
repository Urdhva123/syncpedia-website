/**
 * Cloudflare Turnstile helpers for Next.js forms.
 * Site key is public; secret stays on Express API only.
 */
export function turnstileSiteKey(): string {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
}

export function turnstileEnabled(): boolean {
  return Boolean(turnstileSiteKey());
}
