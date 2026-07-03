"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createSessionToken,
  verifyAdminPassword,
} from "@/lib/adminAuth";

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

  if (!verifyAdminPassword(parsed.data.password)) {
    return { error: "Mật khẩu không đúng" };
  }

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
