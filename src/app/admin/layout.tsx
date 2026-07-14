import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata: Metadata = {
  // absolute: opt out of the root layout's "%s — Thái Dương" template,
  // which would otherwise double the suffix.
  title: { absolute: "Quản trị — Thái Dương" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ToastProvider>
      <div className="min-h-screen bg-stone-100 text-gray-800">{children}</div>
    </ToastProvider>
  );
}
