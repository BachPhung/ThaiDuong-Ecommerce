"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import MegaMenu from "./MegaMenu";

const LINKS = [
  { name: "TRANG CHỦ", href: "/" },
  { name: "KHUYẾN MÃI", href: "/list?category=tat-ca-san-pham" },
  { name: "GIỚI THIỆU", href: "/gioi-thieu" },
  { name: "LIÊN HỆ", href: "/lien-he" },
];

const itemBase =
  "inline-flex items-center gap-1 whitespace-nowrap rounded-t border-b-2 px-3 py-4 text-xs font-semibold uppercase tracking-wide transition-colors xl:text-sm";
const active = "border-accent-gold text-primary";
const inactive =
  "border-transparent text-primary hover:bg-primary/5 hover:text-primary-dark";

const CategoryNav = () => {
  const pathname = usePathname();
  const cls = (href: string) =>
    `${itemBase} ${pathname === href ? active : inactive}`;

  return (
    <nav className="flex-1">
      <ul className="flex flex-wrap items-center justify-center gap-x-1 xl:gap-x-2">
        <li>
          <Link href="/" className={cls("/")}>
            TRANG CHỦ
          </Link>
        </li>

        <MegaMenu itemClass={itemBase} activeClass={active} inactiveClass={inactive} />

        {LINKS.slice(1).map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={cls(link.href)}>
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default CategoryNav;
