import { getEnv } from "../config/env.js";
import { CustomerSafeError, SAFE } from "../utils/customer-safe-error.js";

export type GoogleProfile = {
  email: string;
  name: string;
  picture: string;
  email_verified: boolean;
  aud: string;
};

export async function verifyGoogleIdToken(credential: string): Promise<GoogleProfile> {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
  );
  if (!res.ok) throw new CustomerSafeError("Sign-in failed. Please try again.", 401);
  const g = (await res.json()) as any;
  const email = String(g.email || "").toLowerCase();
  const verified = String(g.email_verified) === "true" || g.email_verified === true;
  return {
    email,
    name: String(g.name || ""),
    picture: String(g.picture || ""),
    email_verified: verified,
    aud: String(g.aud || ""),
  };
}

export function assertGoogleConfigured(): void {
  if (!getEnv().GOOGLE_CLIENT_ID) {
    console.error("Google login blocked: GOOGLE_CLIENT_ID missing");
    throw new CustomerSafeError(SAFE.signIn, 503);
  }
}
