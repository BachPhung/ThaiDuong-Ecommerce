import { redirect } from "next/navigation";

export const runtime = "edge";

/**
 * /admin has no page of its own — the homepage-rails config moved into the
 * (dashboard) group so it shares the admin sidebar. Send /admin there.
 */
export default function AdminIndexPage() {
  redirect("/admin/homepage");
}
