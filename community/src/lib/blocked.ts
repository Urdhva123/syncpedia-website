/** Device-local block list (settings + feed filter). */
export const BLOCKED_KEY = "syncpedia_blocked";

export function loadBlocked(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BLOCKED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveBlocked(ids: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(BLOCKED_KEY, JSON.stringify(ids));
}

export function isBlocked(uniqueId: string): boolean {
  const id = uniqueId.trim();
  if (!id) return false;
  return loadBlocked().includes(id);
}

export function blockUser(uniqueId: string) {
  const id = uniqueId.trim().slice(0, 32);
  if (!id) return;
  const next = [...new Set([...loadBlocked(), id])];
  saveBlocked(next);
}

export function unblockUser(uniqueId: string) {
  saveBlocked(loadBlocked().filter((x) => x !== uniqueId));
}
