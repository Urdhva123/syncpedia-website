/**
 * Meta WhatsApp Cloud API template notifications for the community app.
 * Reuses WHATSAPP_ACCESS_TOKEN + WHATSAPP_PHONE_NUMBER_ID from OTP setup.
 */

const GRAPH_VERSION = "v21.0";

function normalizeMobile(mobile: string): string {
  let d = String(mobile || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("91") && d.length === 12) d = d.slice(2);
  return d.slice(0, 15);
}

function toRecipient(mobile: string): string {
  const d = normalizeMobile(mobile);
  if (d.length === 10) return `91${d}`;
  return d;
}

function isValid(mobile: string): boolean {
  const d = normalizeMobile(mobile);
  return /^\d{10}$/.test(d) || /^\d{11,15}$/.test(d);
}

function cloudConfig(): { token: string; phoneNumberId: string; lang: string } | null {
  const token = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();
  const lang =
    (process.env.WHATSAPP_NOTIFY_TEMPLATE_LANG || process.env.WHATSAPP_OTP_TEMPLATE_LANG || "en").trim() ||
    "en";
  if (!token || !phoneNumberId) return null;
  return { token, phoneNumberId, lang };
}

async function postTemplate(
  to: string,
  templateName: string,
  bodyParams: string[],
): Promise<boolean> {
  const cfg = cloudConfig();
  if (!cfg) return false;
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${cfg.phoneNumberId}/messages`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: templateName,
          language: { code: cfg.lang },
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
      }),
    });
    if (res.ok) return true;
    const text = await res.text().catch(() => "");
    console.error("[Syncpedia] app WhatsApp template failed", templateName, text.slice(0, 300));
    return false;
  } catch (err) {
    console.error("[Syncpedia] app WhatsApp template error", err);
    return false;
  }
}

/** Congrats after community-app course enroll. */
export async function notifyAppEnrollCongrats(input: {
  mobile: string;
  name: string;
  course: string;
}): Promise<boolean> {
  if (!isValid(input.mobile)) return false;
  const template = (
    process.env.WHATSAPP_ENROLL_TEMPLATE_NAME ||
    process.env.WHATSAPP_NOTIFY_TEMPLATE_NAME ||
    ""
  ).trim();
  if (!template) return false;
  return postTemplate(toRecipient(input.mobile), template, [
    input.name || "there",
    input.course || "your Syncpedia program",
  ]);
}
