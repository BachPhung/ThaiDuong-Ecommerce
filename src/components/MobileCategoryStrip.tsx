"use client";

import Link from "next/link";
import { useCategories } from "@/hooks/useCategories";

/**
 * Horizontally-scrollable category pills under the mobile header so top
 * categories are reachable in one tap (desktop shows CategoryNav instead).
 */
const MobileCategoryStrip = () => {
  const { categories, isLoading } = useCategories();

  if (isLoading || categories.length === 0) return null;

  return (
    <nav
      aria-label="Danh mục sản phẩm"
      className="overflow-x-auto scrollbar-hide border-b border-gray-100 bg-white md:hidden"
    >
      <ul className="flex w-max gap-2 px-4 py-2">
        {categories.map((cat) => (
          <li key={cat.id}>
            <Link
              href={`/list?category=${cat.slug}`}
              className="flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-primary/20 bg-primary/5 px-4 text-sm font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {cat.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default MobileCategoryStrip;
