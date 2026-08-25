import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata.goog",
  "instance-data",
]);

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return -1;
  }
  return ((parts[0]! << 24) >>> 0) + (parts[1]! << 16) + (parts[2]! << 8) + parts[3]!;
}

/** Block loopback, link-local, RFC1918, CGNAT, and cloud metadata ranges. */
export function isBlockedIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const n = ipv4ToInt(ip);
    if (n < 0) return true;
    if ((n & 0xff000000) === 0x7f000000) return true; // 127.0.0.0/8
    if ((n & 0xffff0000) === 0xa9fe0000) return true; // 169.254.0.0/16
    if ((n & 0xff000000) === 0x0a000000) return true; // 10.0.0.0/8
    if ((n & 0xfff00000) === 0xac100000) return true; // 172.16.0.0/12
    if ((n & 0xffff0000) === 0xc0a80000) return true; // 192.168.0.0/16
    if ((n & 0xffc00000) === 0x64400000) return true; // 100.64.0.0/10 CGNAT
    if ((n & 0xff000000) === 0x00000000) return true; // 0.0.0.0/8
    return false;
  }
  if (v === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::1") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // ULA
    if (lower.startsWith("fe80:")) return true;
    if (lower.startsWith("::ffff:")) {
      const mapped = lower.slice(7);
      if (isIP(mapped) === 4) return isBlockedIp(mapped);
    }
    return false;
  }
  return true;
}

export async function assertSafePublicHttpsUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }
  if (url.protocol !== "https:") throw new Error("Only HTTPS URLs are allowed");
  if (url.username || url.password) throw new Error("Credentials in URL are not allowed");
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || BLOCKED_HOSTS.has(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Blocked host");
  }
  if (isIP(host)) {
    if (isBlockedIp(host)) throw new Error("Blocked IP");
    return url;
  }
  const records = await lookup(host, { all: true, verbatim: true });
  if (!records.length) throw new Error("Host did not resolve");
  for (const rec of records) {
    if (isBlockedIp(rec.address)) throw new Error("Blocked IP");
  }
  return url;
}
