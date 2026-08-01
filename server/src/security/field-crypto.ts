import crypto from "node:crypto";
import { getEnv } from "../config/env.js";

/**
 * Layer 3 — field vault (at-rest encryption for trusted PII).
 * Format: enc:v1:<iv_b64>:<tag_b64>:<cipher_b64>
 * AES-256-GCM with DATA_ENCRYPTION_KEY (32-byte hex or passphrase).
 */
const PREFIX = "enc:v1:";

function keyBytes(): Buffer | null {
  const raw = getEnv().DATA_ENCRYPTION_KEY?.trim();
  if (!raw) return null;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, "hex");
  return crypto.createHash("sha256").update(raw).digest();
}

export function isEncryptedField(value: string): boolean {
  return String(value || "").startsWith(PREFIX);
}

export function sealField(plaintext: string): string {
  const plain = String(plaintext || "");
  if (!plain) return "";
  if (isEncryptedField(plain)) return plain;
  const key = keyBytes();
  if (!key) return plain; // soft: store plaintext until key configured
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${enc.toString("base64url")}`;
}

export function openField(stored: string): string {
  const value = String(stored || "");
  if (!value || !isEncryptedField(value)) return value;
  const key = keyBytes();
  if (!key) {
    console.error("[vault] encrypted field present but DATA_ENCRYPTION_KEY missing");
    return "";
  }
  try {
    const body = value.slice(PREFIX.length);
    const [ivB64, tagB64, dataB64] = body.split(":");
    if (!ivB64 || !tagB64 || !dataB64) return "";
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch (err) {
    console.error("[vault] decrypt failed");
    return "";
  }
}

/** Hash for searchable / duplicate checks without storing raw PII. */
export function fingerprintField(value: string): string {
  const v = String(value || "").trim().toLowerCase();
  if (!v) return "";
  const salt = getEnv().DATA_ENCRYPTION_KEY || "syncpedia-fp";
  return crypto.createHash("sha256").update(`${salt}::${v}`).digest("hex").slice(0, 32);
}

export function vaultStatus(): { enabled: boolean } {
  return { enabled: Boolean(keyBytes()) };
}
