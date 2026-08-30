"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IoBarChartOutline,
  IoCubeOutline,
  IoFlashOutline,
  IoHomeOutline,
  IoLogOutOutline,
  IoStorefrontOutline,
} from "react-icons/io5";
import { logoutAction } from "@/app/admin/actions";

const LINKS = [
  { href: "/admin/homepage", label: "Trang chủ", icon: IoHomeOutline },
  { href: "/admin/products", label: "Sản phẩm", icon: IoCubeOutline },
  { href: "/admin/flash-sales", label: "Khuyến mãi", icon: IoFlashOutline },
  { href: "/admin/analytics", label: "Thống kê", icon: IoBarChartOutline },
];

const AdminSidebar = () => {
  const pathname = usePathname();

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-stone-200 bg-white">
      <div className="border-b border-stone-200 px-5 py-4">
        <div className="font-serif text-lg tracking-wide text-primary">
          THÁI DƯƠNG
        </div>
        <div className="text-xs uppercase tracking-widest text-gray-400">
          Quản trị
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {LINKS.map((l) => {
          const active = pathname.startsWith(l.href);
          const Icon = l.icon;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary/10 text-primary"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Icon className="text-lg" />
              {l.label}
            </Link>
          );
        })}
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100"
        >
          <IoStorefrontOutline className="text-lg" />
          Xem website
        </a>
      </nav>

      <form action={logoutAction} className="border-t border-stone-200 p-3">
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100"
        >
          <IoLogOutOutline className="text-lg" />
          Đăng xuất
        </button>
      </form>
    </aside>
  );
};

export default AdminSidebar;
