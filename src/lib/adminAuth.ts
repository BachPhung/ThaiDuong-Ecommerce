/**
 * Minimal password-session auth for the admin area.
 *
 * A session token is `admin.<issuedAtMs>.<hmacHex>` signed with
 * ADMIN_COOKIE_SECRET using HMAC-SHA256 via Web Crypto — so the SAME code runs
 * in the Edge middleware and in Node server actions. No JWT/crypto library.
 */

export const ADMIN_COOKIE_NAME = "admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8; // 8 hours (seconds)

const encoder = new TextEncoder();

function getSecret(): string {
  const secret = process.env.ADMIN_COOKIE_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "Thiếu ADMIN_COOKIE_SECRET (>= 16 ký tự) trong .env.local để ký phiên admin"
    );
  }
  return secret;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacHex(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return toHex(signature);
}

/** Constant-time comparison of two equal-length hex/ASCII strings. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

/** Create a signed session token stamped with the current time. */
export async function createSessionToken(): Promise<string> {
  const payload = `admin.${Date.now()}`;
  const signature = await hmacHex(payload, getSecret());
  return `${payload}.${signature}`;
}

/** Verify a session token's signature and expiry. */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<boolean> {
  if (!token) return false;

  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) return false;

  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);

  const expected = await hmacHex(payload, getSecret());
  if (!safeEqual(signature, expected)) return false;

  const issuedAt = Number(payload.split(".")[1]);
  if (!Number.isFinite(issuedAt)) return false;
  if (Date.now() - issuedAt > ADMIN_SESSION_MAX_AGE * 1000) return false;

  return true;
}

/** Verify a submitted admin password against ADMIN_PASSWORD (constant-time). */
export function verifyAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    throw new Error("Thiếu ADMIN_PASSWORD trong .env.local");
  }
  return safeEqual(password, expected);
}
