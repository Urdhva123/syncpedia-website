import { NextRequest, NextResponse } from "next/server";

/**
 * Honeypot beacon — logs scanner activity server-side only.
 * Never returns stack traces or config details to the client.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const ua = req.headers.get("user-agent") || "";
  const portal = String(body.portal || "unknown").slice(0, 40);
  const action = String(body.action || "hit").slice(0, 80);
  const path = String(body.path || "").slice(0, 200);

  console.info(
    `[honeypot] portal=${portal} action=${action} path=${path} ip=${ip} ua=${ua.slice(0, 160)}`,
  );

  // Cute fake success payloads to keep scanners busy
  return NextResponse.json({
    ok: true,
    ticket: `HP-${Date.now().toString(36).toUpperCase()}`,
    message: "Queued for review",
    records: 10000,
    next: "/honey/admin?page=2",
  });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    users: 10000,
    sessions: 4281,
    revenue: "₹4,28,19,999",
    note: "demo vault",
  });
}
