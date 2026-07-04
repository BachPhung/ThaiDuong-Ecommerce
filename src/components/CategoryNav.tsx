"use client";

import { useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { IoChevronDown } from "react-icons/io5";
import { WixClientContext } from "@/context/wixContext";
import { categories as categoriesModule } from "@wix/categories";

type Sub = { id: string; name: string; slug: string };
type Cat = { id: string; name: string; slug: string; subcategories: Sub[] };

const HOME_LINK = { name: "TRANG CHỦ", href: "/" };
const CONTENT_LINKS = [
  { name: "DỰ ÁN", href: "/du-an" },
  { name: "ĐỐI TÁC", href: "/doi-tac" },
  { name: "LIÊN HỆ", href: "/lien-he" },
];

const itemBase =
  "inline-flex items-center gap-1 whitespace-nowrap rounded-t border-b-2 px-3 py-4 text-xs font-semibold uppercase tracking-wide transition-colors xl:text-sm";
const active = "border-accent-gold text-primary";
const inactive =
  "border-transparent text-primary hover:bg-primary/5 hover:text-primary-dark";

const CategoryNav = () => {
  const [categories, setCategories] = useState<Cat[]>([]);
  const wixClient = useContext(WixClientContext);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategorySlug = pathname === "/list" ? searchParams.get("category") : null;

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await wixClient.categories.searchCategories(
          {},
          { treeReference: { appNamespace: "@wix/stores" } }
        );
        const all = res.categories || [];
        const childrenMap = new Map<string, Sub[]>();
        all.forEach((cat: categoriesModule.Category) => {
          const parentId = cat.parentCategory?._id;
          if (parentId) {
            const list = childrenMap.get(parentId) || [];
            list.push({ id: cat._id || "", name: cat.name || "", slug: cat.slug || "" });
            childrenMap.set(parentId, list);
          }
        });
        const roots = all
          .filter((cat: categoriesModule.Category) => !cat.parentCategory?._id)
          .map((cat: categoriesModule.Category) => ({
            id: cat._id || "",
            name: cat.name || "",
            slug: cat.slug || "",
            subcategories: childrenMap.get(cat._id || "") || [],
          }));
        // "Tất cả sản phẩm" first
        roots.sort((a, b) => {
          if (a.name === "Tất cả sản phẩm") return -1;
          if (b.name === "Tất cả sản phẩm") return 1;
          return 0;
        });
        setCategories(roots);
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    };
    fetchCategories();
  }, [wixClient]);

  // A category is active if its slug or one of its subcategory slugs matches.
  const isCategoryActive = useMemo(
    () => (cat: Cat) =>
      activeCategorySlug === cat.slug ||
      cat.subcategories.some((s) => s.slug === activeCategorySlug),
    [activeCategorySlug]
  );

  return (
    <nav className="flex-1">
      <ul className="flex flex-wrap items-center justify-center gap-x-1 xl:gap-x-2">
        <li>
          <Link
            href={HOME_LINK.href}
            className={`${itemBase} ${pathname === "/" ? active : inactive}`}
          >
            {HOME_LINK.name}
          </Link>
        </li>

        {categories.map((cat) => {
          const hasSubs = cat.subcategories.length > 0;
          return (
            <li key={cat.id} className="group relative">
              <Link
                href={`/list?category=${cat.slug}`}
                className={`${itemBase} ${isCategoryActive(cat) ? active : inactive}`}
              >
                {cat.name}
                {hasSubs && (
                  <IoChevronDown className="text-xs transition-transform group-hover:rotate-180" />
                )}
              </Link>

              {hasSubs && (
                <div className="invisible absolute left-0 top-full z-50 min-w-[220px] translate-y-1 rounded-md border border-stone-100 bg-white py-2 opacity-0 shadow-xl transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  {cat.subcategories.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/list?category=${sub.slug}`}
                      className={`block px-4 py-2 text-sm transition-colors hover:bg-stone-50 hover:text-primary ${
                        activeCategorySlug === sub.slug
                          ? "text-primary"
                          : "text-gray-700"
                      }`}
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              )}
            </li>
          );
        })}

        {CONTENT_LINKS.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className={`${itemBase} ${pathname === link.href ? active : inactive}`}
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default CategoryNav;
