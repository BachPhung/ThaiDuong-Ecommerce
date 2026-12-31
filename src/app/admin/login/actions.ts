"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createSessionToken,
  verifyAdminPassword,
} from "@/lib/adminAuth";
import {
  clearLoginFailures,
  clientKeyFromIp,
  loginRetryAfterMs,
  recordLoginFailure,
} from "@/lib/loginRateLimit";

// Cloudflare sets this header itself, so a client cannot forge it. Requests
// without it (local dev) share one bucket.
const CLIENT_IP_HEADER = "cf-connecting-ip";
const UNKNOWN_CLIENT = "unknown";
const MS_PER_MINUTE = 60_000;

function tooManyAttemptsMessage(waitMs: number): string {
  const minutes = Math.ceil(waitMs / MS_PER_MINUTE);
  return `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${minutes} phút.`;
}

const schema = z.object({
  password: z.string().min(1),
  from: z.string().optional(),
});

export async function loginAction(
  _prev: { error?: string },
  formData: FormData
): Promise<{ error?: string }> {
  const parsed = schema.safeParse({
    password: formData.get("password"),
    from: formData.get("from"),
  });
  if (!parsed.success) return { error: "Vui lòng nhập mật khẩu" };

  const clientIp = headers().get(CLIENT_IP_HEADER);
  const clientKey = clientIp ? clientKeyFromIp(clientIp) : UNKNOWN_CLIENT;
  const waitMs = loginRetryAfterMs(clientKey);
  if (waitMs > 0) return { error: tooManyAttemptsMessage(waitMs) };

  if (!verifyAdminPassword(parsed.data.password)) {
    recordLoginFailure(clientKey);
    return { error: "Mật khẩu không đúng" };
  }
  clearLoginFailures(clientKey);

  const token = await createSessionToken();
  cookies().set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });

  const from = parsed.data.from;
  const dest =
    from && from.startsWith("/admin") && from !== "/admin/login"
      ? from
      : "/admin/products";
  redirect(dest);
}
