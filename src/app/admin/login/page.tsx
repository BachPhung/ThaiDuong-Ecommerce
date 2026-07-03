"use client";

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

export default function AdminLoginPage() {
  const [state, formAction] = useFormState(loginAction, {});
  const from = useSearchParams().get("from") ?? "";

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        action={formAction}
        className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 shadow-sm"
      >
        <h1 className="font-serif text-2xl text-primary">Quản trị</h1>
        <p className="mb-6 mt-1 text-sm text-gray-500">Thái Dương — Đăng nhập</p>

        <input type="hidden" name="from" value={from} />
        <Field label="Mật khẩu" htmlFor="password" required>
          <Input
            id="password"
            name="password"
            type="password"
            autoFocus
            autoComplete="current-password"
          />
        </Field>

        {state?.error && (
          <p className="mt-2 text-sm text-red-600" role="alert">
            {state.error}
          </p>
        )}

        <div className="mt-6">
          <SubmitButton />
        </div>
      </form>
    </div>
  );
}
