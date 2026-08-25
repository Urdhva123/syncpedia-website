/** Fire the 3D coin rain anywhere coins are credited. */
export const COIN_BURST_EVENT = "syncpedia:coins-added";

export function triggerCoinBurst(amount: number) {
  if (typeof window === "undefined") return;
  const n = Math.floor(Number(amount) || 0);
  if (n <= 0) return;
  window.dispatchEvent(new CustomEvent(COIN_BURST_EVENT, { detail: { amount: n } }));
}
