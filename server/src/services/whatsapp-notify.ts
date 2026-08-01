/**
 * Meta WhatsApp Cloud API — template notifications (interest ack, enroll congrats, admin alert).
 * Never throws to callers; logs and returns false on failure.
 *
 * Env (same tokens as community OTP):
 *   WHATSAPP_ACCESS_TOKEN
 *   WHATSAPP_PHONE_NUMBER_ID
 *   WHATSAPP_NOTIFY_TEMPLATE_LANG (default en)
 *   WHATSAPP_INTEREST_TEMPLATE_NAME  — body params: name, course
 *   WHATSAPP_ENROLL_TEMPLATE_NAME    — body params: name, course
 *   WHATSAPP_ADMIN_ALERT_TEMPLATE_NAME — body params: name, phone, course (optional)
 *   WHATSAPP_ADMIN_ALERT_MOBILE — admissions number to alert (optional, e.g. 9032452123)
 *   WHATSAPP_NOTIFY_TEMPLATE_NAME — fallback template for interest + enroll (params: name, course)
 */

const GRAPH_VERSION = "v21.0";

function normalizeMobile(mobile: string): string {
  let d = String(mobile || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("91") && d.length === 12) d = d.slice(2);
  return d.slice(0, 15);
}

export function toWhatsAppRecipient(mobile: string): string {
  const d = normalizeMobile(mobile);
  if (d.length === 10) return `91${d}`;
  return d;
}

export function isValidWhatsAppMobile(mobile: string): boolean {
  const d = normalizeMobile(mobile);
  return /^\d{10}$/.test(d) || /^\d{11,15}$/.test(d);
}

function cloudConfig(): { token: string; phoneNumberId: string; lang: string } | null {
  const token = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();
  const lang = (process.env.WHATSAPP_NOTIFY_TEMPLATE_LANG || process.env.WHATSAPP_OTP_TEMPLATE_LANG || "en").trim() || "en";
  if (!token || !phoneNumberId) return null;
  return { token, phoneNumberId, lang };
}

async function postTemplate(
  token: string,
  phoneNumberId: string,
  to: string,
  templateName: string,
  lang: string,
  bodyParams: string[],
): Promise<boolean> {
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: templateName,
      language: { code: lang },
      components: [
        {
          type: "body",
          parameters: bodyParams.map((text) => ({
            type: "text",
            text: String(text || "-").slice(0, 1024),
          })),
        },
      ],
    },
  };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) return true;
    const text = await res.text().catch(() => "");
    console.error("[Syncpedia] WhatsApp template failed", templateName, text.slice(0, 300));
    return false;
  } catch (err) {
    console.error("[Syncpedia] WhatsApp template error", err);
    return false;
  }
}

async function sendNamedTemplate(
  mobile: string,
  templateName: string | undefined,
  bodyParams: string[],
): Promise<boolean> {
  const name = (templateName || "").trim();
  if (!name) return false;
  if (!isValidWhatsAppMobile(mobile)) return false;
  const cfg = cloudConfig();
  if (!cfg) return false;
  return postTemplate(cfg.token, cfg.phoneNumberId, toWhatsAppRecipient(mobile), name, cfg.lang, bodyParams);
}

/** Acknowledge a course-interest lead to the student. */
export async function notifyCourseInterestWhatsApp(input: {
  mobile: string;
  name: string;
  course: string;
}): Promise<boolean> {
  const template =
    process.env.WHATSAPP_INTEREST_TEMPLATE_NAME || process.env.WHATSAPP_NOTIFY_TEMPLATE_NAME || "";
  const ok = await sendNamedTemplate(input.mobile, template, [
    input.name || "there",
    input.course || "Syncpedia program",
  ]);
  await notifyAdminWhatsAppAlert({
    name: input.name,
    phone: input.mobile,
    course: input.course,
    kind: "interest",
  });
  return ok;
}

/** Congratulations after enroll / purchase. */
export async function notifyEnrollCongratsWhatsApp(input: {
  mobile: string;
  name: string;
  course: string;
}): Promise<boolean> {
  const template =
    process.env.WHATSAPP_ENROLL_TEMPLATE_NAME || process.env.WHATSAPP_NOTIFY_TEMPLATE_NAME || "";
  return sendNamedTemplate(input.mobile, template, [
    input.name || "there",
    input.course || "your Syncpedia program",
  ]);
}

/** Alert admissions so they can call immediately. */
export async function notifyAdminWhatsAppAlert(input: {
  name: string;
  phone: string;
  course: string;
  kind: "interest" | "enroll";
}): Promise<boolean> {
  const adminMobile = (process.env.WHATSAPP_ADMIN_ALERT_MOBILE || "").trim();
  const template = (process.env.WHATSAPP_ADMIN_ALERT_TEMPLATE_NAME || "").trim();
  if (!adminMobile || !template) return false;
  const label = input.kind === "enroll" ? "ENROLLED" : "INTEREST";
  return sendNamedTemplate(adminMobile, template, [
    `${label}: ${input.name || "Lead"}`,
    input.phone || "-",
    input.course || "-",
  ]);
}
