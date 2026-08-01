/* Lightweight mail sender for Syncpedia admin OTP.
   Prefers Resend API. Falls back to SMTP JSON webhook or console log. */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const LOG_FILE = path.join(ROOT, "data", "private", "admin-otp-log.json");

async function sendEmail({ to, subject, text, html }) {
  const from = process.env.MAIL_FROM || "Syncpedia Admin <onboarding@resend.dev>";
  const resendKey = process.env.RESEND_API_KEY || "";

  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ from, to: [to], subject, text, html: html || text })
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Resend failed: ${err.slice(0, 200)}`);
    }
    return { ok: true, provider: "resend" };
  }

  const webhook = process.env.MAIL_WEBHOOK_URL || "";
  if (webhook) {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, subject, text, html, from })
    });
    if (!res.ok) throw new Error(`Mail webhook failed (${res.status})`);
    return { ok: true, provider: "webhook" };
  }

  // Dev / bootstrap: log OTP so server operator can unlock admin until Resend is set.
  const allowLog = String(process.env.ADMIN_OTP_LOG || "1") !== "0";
  if (allowLog) {
    fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
    fs.writeFileSync(
      LOG_FILE,
      JSON.stringify({ to, subject, text, at: new Date().toISOString() }, null, 2)
    );
    console.log(`[admin-otp] ${to} :: ${text}`);
    return { ok: true, provider: "log" };
  }

  throw new Error("Mail not configured. Set RESEND_API_KEY or MAIL_WEBHOOK_URL.");
}

module.exports = { sendEmail };
