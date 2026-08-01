/**
 * Customer-safe messages. Never show config, env vars, stack traces, or API internals.
 * Technical detail: console only (or server logs).
 */
(function (global) {
  const SAFE = {
    generic: 'Something went wrong. Please try again in a moment.',
    signIn: 'Sign-in is temporarily unavailable. Please try again shortly.',
    network: 'Could not connect. Check your internet and try again.',
    payment: 'Payment could not be started. Please try again shortly.',
    paymentVerify: 'Payment could not be verified. If money was deducted, contact Syncpedia support.',
    unauthorized: 'Please sign in to continue.',
    forbidden: 'You do not have access to do that.',
    notFound: 'We could not find that. Please refresh and try again.',
    apply: 'Could not submit your application. Please try again shortly.',
    save: 'Could not save. Please try again shortly.',
    load: 'Could not load this page. Please refresh and try again.'
  };

  const TECH_HINTS = [
    /client.?id/i,
    /GOOGLE_/i,
    /RAZORPAY_/i,
    /env/i,
    /missing/i,
    /not configured/i,
    /API offline/i,
    /apps:api/i,
    /localhost/i,
    /ECONNREFUSED/i,
    /Failed to fetch/i,
    /NetworkError/i,
    /CORS/i,
    /stack/i,
    /undefined/i,
    /null is not/i,
    /TypeError/i,
    /SyntaxError/i,
    /Internal server/i,
    /ENOENT/i,
    /port \d+/i
  ];

  function isTechnical(msg: unknown) {
    const s = String(msg || '');
    return TECH_HINTS.some((re) => re.test(s));
  }

  /** Map any error / API message to something safe for customers. */
  function friendly(err: unknown, fallback?: string) {
    const fb = fallback || SAFE.generic;
    if (!err) return fb;
    const raw = typeof err === 'string'
      ? err
      : (err && typeof err === 'object'
          ? String((err as { message?: unknown; error?: unknown }).message || (err as { error?: unknown }).error || '')
          : '');
    if (!raw) return fb;
    if (isTechnical(raw)) return fb;
    // Allow short, human messages from our own API (e.g. "Unauthorized email")
    if (raw.length > 120) return fb;
    return raw;
  }

  function setStatus(el: Element | null, message: string, isError?: boolean) {
    if (!el) return;
    el.textContent = message;
    if (isError) el.setAttribute('data-error', '1');
    else el.removeAttribute('data-error');
  }

  function logTech(label: string, err: unknown) {
    try {
      console.warn('[Syncpedia]', label, err);
    } catch { /* ignore */ }
  }

  (global as unknown as Window).SyncSafe = { SAFE, friendly, setStatus, logTech, isTechnical };
})(typeof window !== "undefined" ? window : globalThis);
