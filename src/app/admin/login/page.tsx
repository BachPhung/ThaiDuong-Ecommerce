import { Suspense } from "react";
import LoginForm from "@/components/admin/LoginForm";

// Runs on the worker (not a static asset) so the login Server Action POST
// is handled instead of returning 405 on Cloudflare Pages.
export const runtime = "edge";
export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
