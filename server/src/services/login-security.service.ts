import fs from "node:fs";
import path from "node:path";
import type { Request } from "express";
import { ROOT } from "../config/env.js";
import { createLead, newId } from "../repositories/prisma-store.js";
import { clean } from "../utils/clean.js";
import { extractClientIp } from "../utils/client-ip.js";
import { securityAlertRecipient, sendMail } from "./mail.service.js";

type LoginIpRecord = {
  ips: string[];
  lastSeen: Record<string, string>;
  recent: { ip: string; at: string }[];
};

type LoginIpStore = {
  updatedAt: string;
  accounts: Record<string, LoginIpRecord>;
};

const STORE_PATH = (() => {
  const override = (process.env.LOGIN_IP_STORE_PATH || "").trim();
  if (override) return override;
  // Prefer durable shared volume on VPS when present
  const shared = "/var/www/syncpedia/shared/login-ips.json";
  try {
    if (fs.existsSync("/var/www/syncpedia/shared")) return shared;
  } catch {
    /* ignore */
  }
  return path.join(ROOT, "data", "private", "login-ips.json");
})();
const MAX_RECENT = 40;
const MAX_IPS = 30;

function readStore(): LoginIpStore {
  try {
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as LoginIpStore;
    if (!parsed || typeof parsed !== "object") throw new Error("bad store");
    return {
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      accounts: parsed.accounts && typeof parsed.accounts === "object" ? parsed.accounts : {},
    };
  } catch {
    return { updatedAt: new Date().toISOString(), accounts: {} };
  }
}

function writeStore(store: LoginIpStore): void {
  try {
    fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
    store.updatedAt = new Date().toISOString();
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2) + "\n", "utf8");
  } catch (err) {
    console.error("[Syncpedia] login-ip store write failed", err);
  }
}

function normalizeIp(ip: string): string {
  const s = String(ip || "").trim().toLowerCase();
  if (!s) return "unknown";
  // Strip IPv6-mapped IPv4
  if (s.startsWith("::ffff:")) return s.slice(7);
  return s.slice(0, 80);
}

function isPrivateOrLocal(ip: string): boolean {
  if (ip === "unknown" || ip === "::1" || ip === "127.0.0.1") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("127.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  return false;
}

export type LoginSecurityInput = {
  surface: "admin" | "students";
  event: "login" | "login_denied";
  email: string;
  name?: string;
  userAgent?: string;
  ip?: string;
};

export type SuspicionResult = {
  suspicious: boolean;
  reasons: string[];
  ip: string;
  knownIps: string[];
};

export function assessLoginSuspicion(input: LoginSecurityInput & { ip: string }): SuspicionResult {
  const email = clean(input.email, 120).toLowerCase();
  const ip = normalizeIp(input.ip);
  const store = readStore();
  const account = store.accounts[email] || { ips: [], lastSeen: {}, recent: [] };
  const knownIps = account.ips.map(normalizeIp).filter(Boolean);
  const reasons: string[] = [];

  if (input.event === "login_denied") {
    reasons.push("unauthorized_or_failed_login");
  }

  if (ip === "unknown") {
    reasons.push("missing_client_ip");
  }

  const isNewIp = ip !== "unknown" && !knownIps.includes(ip);
  if (isNewIp) {
    if (input.surface === "admin") {
      reasons.push("admin_login_from_new_ip");
    } else if (knownIps.length > 0) {
      reasons.push("account_login_from_new_ip");
    } else {
      // First-ever IP for a student — record only, not suspicious by itself
    }
  }

  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const recentUnique = new Set(
    (account.recent || [])
      .filter((r) => {
        const t = Date.parse(r.at);
        return Number.isFinite(t) && t >= dayAgo;
      })
      .map((r) => normalizeIp(r.ip))
      .filter((x) => x && x !== "unknown"),
  );
  if (ip !== "unknown") recentUnique.add(ip);
  if (recentUnique.size >= 3) {
    reasons.push("multiple_ips_within_24h");
  }

  // Admin logins from non-local new IPs are always treated as noteworthy
  if (input.surface === "admin" && input.event === "login" && isNewIp && !isPrivateOrLocal(ip)) {
    if (!reasons.includes("admin_login_from_new_ip")) reasons.push("admin_login_from_new_ip");
  }

  return {
    suspicious: reasons.length > 0,
    reasons: [...new Set(reasons)],
    ip,
    knownIps,
  };
}

function rememberIp(email: string, ip: string): void {
  if (!email || ip === "unknown") return;
  const store = readStore();
  const account = store.accounts[email] || { ips: [], lastSeen: {}, recent: [] };
  const now = new Date().toISOString();
  if (!account.ips.includes(ip)) {
    account.ips = [ip, ...account.ips].slice(0, MAX_IPS);
  }
  account.lastSeen[ip] = now;
  account.recent = [{ ip, at: now }, ...(account.recent || [])].slice(0, MAX_RECENT);
  store.accounts[email] = account;
  writeStore(store);
}

async function persistSecurityLead(opts: {
  email: string;
  name: string;
  surface: string;
  event: string;
  ip: string;
  reasons: string[];
  userAgent: string;
  knownIps: string[];
}): Promise<void> {
  try {
    await createLead({
      id: newId(),
      type: "security_alert",
      name: opts.name || opts.email.split("@")[0] || "alert",
      email: opts.email,
      phone: "",
      source: "security-monitor",
      details: {
        clientIp: opts.ip,
        surface: opts.surface,
        event: opts.event,
        reasons: opts.reasons,
        knownIps: opts.knownIps.slice(0, 10),
        formId: "login-security",
      },
      referrer: "",
      userAgent: opts.userAgent,
      status: "alerted",
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[Syncpedia] security alert lead failed", err);
  }
}

async function emailSecurityAlert(opts: {
  email: string;
  name: string;
  surface: string;
  event: string;
  ip: string;
  reasons: string[];
  userAgent: string;
  knownIps: string[];
}): Promise<void> {
  const to = securityAlertRecipient();
  const when = new Date().toISOString();
  const subject = `[Syncpedia] Suspicious ${opts.surface} ${opts.event}: ${opts.email}`;
  const text = [
    "Suspicious Syncpedia login activity detected.",
    "",
    `Time (UTC): ${when}`,
    `Surface: ${opts.surface}`,
    `Event: ${opts.event}`,
    `Account: ${opts.email}`,
    `Name: ${opts.name || "—"}`,
    `IP: ${opts.ip}`,
    `Reasons: ${opts.reasons.join(", ")}`,
    `Previously known IPs: ${opts.knownIps.length ? opts.knownIps.join(", ") : "(none)"}`,
    `User-Agent: ${opts.userAgent || "—"}`,
    "",
    "If this was you, you can ignore this mail.",
    "If not, revoke sessions and change Google account recovery options.",
    "",
    "— Syncpedia security monitor",
  ].join("\n");

  const html = `<pre style="font-family:ui-monospace,Menlo,monospace;font-size:13px;line-height:1.45">${text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")}</pre>`;

  const sent = await sendMail({ to, subject, text, html });
  console.log(
    `[Syncpedia] security alert → ${to} | ${opts.email} @ ${opts.ip} | ${opts.reasons.join(",")} | mailed=${sent}`,
  );
}

/**
 * Record login IP; if suspicious, email SECURITY_ALERT_EMAIL and store a security_alert lead.
 * Never throws to callers.
 */
export async function trackLoginAndAlert(
  req: Request,
  input: Omit<LoginSecurityInput, "ip" | "userAgent"> & { ip?: string; userAgent?: string },
): Promise<SuspicionResult | null> {
  try {
    const email = clean(input.email, 120).toLowerCase();
    if (!email) return null;
    const ip = normalizeIp(input.ip || extractClientIp(req));
    const userAgent = clean(input.userAgent || String(req.headers["user-agent"] || ""), 300);
    const name = clean(input.name || "", 80);

    const result = assessLoginSuspicion({
      ...input,
      email,
      ip,
    });

    // Always remember successful login IPs (after assessment so "new" is correct)
    if (input.event === "login") {
      rememberIp(email, ip);
    }

    if (!result.suspicious) return result;

    await persistSecurityLead({
      email,
      name,
      surface: input.surface,
      event: input.event,
      ip: result.ip,
      reasons: result.reasons,
      userAgent,
      knownIps: result.knownIps,
    });

    await emailSecurityAlert({
      email,
      name,
      surface: input.surface,
      event: input.event,
      ip: result.ip,
      reasons: result.reasons,
      userAgent,
      knownIps: result.knownIps,
    });

    return result;
  } catch (err) {
    console.error("[Syncpedia] trackLoginAndAlert failed", err);
    return null;
  }
}
