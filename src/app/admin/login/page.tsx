"use client";

import Image from "next/image";
import { Suspense } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { useSearchParams } from "next/navigation";
import { loginAction } from "./actions";
import Button from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? "Đang đăng nhập…" : "Đăng nhập"}
    </Button>
  );
}

function LoginForm() {
  const [state, formAction] = useFormState(loginAction, {});
  const from = useSearchParams().get("from") ?? "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-stone-100 to-white px-4">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="h-1.5 w-full bg-accent-gold" />
        <div className="p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <Image
              src="/logo.png"
              alt="Thái Dương"
              width={56}
              height={56}
              className="h-14 w-auto object-contain"
            />
            <h1 className="mt-3 font-serif text-2xl tracking-wide text-primary">
              THÁI DƯƠNG
            </h1>
            <p className="text-xs uppercase tracking-widest text-gray-400">
              Trang quản trị
            </p>
          </div>

          <form action={formAction} className="flex flex-col gap-4">
            <input type="hidden" name="from" value={from} />
            <Field label="Mật khẩu" htmlFor="password" required>
              <Input
                id="password"
                name="password"
                type="password"
                autoFocus
                autoComplete="current-password"
                placeholder="Nhập mật khẩu quản trị"
              />
            </Field>

            {state?.error && (
              <p className="text-sm text-red-600" role="alert">
                {state.error}
              </p>
            )}

            <SubmitButton />
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
