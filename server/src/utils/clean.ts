export function clean(str: unknown, max = 200): string {
  return String(str || "").trim().slice(0, max);
}
