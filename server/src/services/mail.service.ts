import nodemailer from "nodemailer";
import { getEnv } from "../config/env.js";

export type MailPayload = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

function alertTo(): string {
  const env = getEnv();
  return (
    (env.SECURITY_ALERT_EMAIL || "").trim().toLowerCase() ||
    "bhargavram14a@gmail.com"
  );
}

/** Send operational/security email. Returns false if mail is not configured. */
export async function sendMail(payload: MailPayload): Promise<boolean> {
  const env = getEnv();
  const to = (payload.to || alertTo()).trim();
  if (!to) return false;

  const resendKey = (env.RESEND_API_KEY || "").trim();
  if (resendKey) {
    try {
      const from = (env.MAIL_FROM || "Syncpedia Security <onboarding@resend.dev>").trim();
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: payload.subject,
          text: payload.text,
          html: payload.html || undefined,
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        console.error("[Syncpedia] Resend mail failed", res.status, body.slice(0, 200));
        return false;
      }
      return true;
    } catch (err) {
      console.error("[Syncpedia] Resend mail error", err);
      return false;
    }
  }

  const host = (env.SMTP_HOST || "").trim();
  const user = (env.SMTP_USER || "").trim();
  const pass = (env.SMTP_PASS || "").trim();
  if (!host || !user || !pass) {
    console.warn(
      "[Syncpedia] Mail not configured (set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS). Alert logged only.",
    );
    return false;
  }

  try {
    const port = Number(env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    await transporter.sendMail({
      from: (env.MAIL_FROM || user).trim(),
      to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return true;
  } catch (err) {
    console.error("[Syncpedia] SMTP mail error", err);
    return false;
  }
}

export function securityAlertRecipient(): string {
  return alertTo();
}
