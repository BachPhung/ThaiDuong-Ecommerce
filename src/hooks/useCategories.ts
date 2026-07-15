"use client";

import { useContext, useEffect, useState } from "react";
import { WixClientContext } from "@/context/wixContext";
import { categories as categoriesModule } from "@wix/categories";

export interface SubCategory {
  id: string;
  name: string;
  slug: string;
}

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  subcategories: SubCategory[];
}

const toSubCategory = (cat: categoriesModule.Category): SubCategory => ({
  id: cat._id || "",
  name: cat.name || "",
  slug: cat.slug || "",
});

const buildRootCategories = (
  allCategories: categoriesModule.Category[]
): StoreCategory[] => {
  const childrenMap = new Map<string, SubCategory[]>();
  allCategories.forEach((cat) => {
    const parentId = cat.parentCategory?._id;
    if (parentId) {
      childrenMap.set(parentId, [
        ...(childrenMap.get(parentId) || []),
        toSubCategory(cat),
      ]);
    }
  });

  const roots = allCategories
    .filter((cat) => !cat.parentCategory?._id)
    .map((cat) => ({
      ...toSubCategory(cat),
      subcategories: childrenMap.get(cat._id || "") || [],
    }));

  // "Tất cả sản phẩm" first
  return [...roots].sort((a, b) => {
    if (a.name === "Tất cả sản phẩm") return -1;
    if (b.name === "Tất cả sản phẩm") return 1;
    return 0;
  });
};

/**
 * Store category tree (roots with their subcategories, "Tất cả sản phẩm"
 * first). Shared by the desktop CategoryNav, the mobile drawer Menu and the
 * mobile category strip so the fetch + tree building lives in one place.
 */
export function useCategories() {
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const wixClient = useContext(WixClientContext);

  useEffect(() => {
    const fetchCategories = async () => {
      setIsLoading(true);
      try {
        const res = await wixClient.categories.searchCategories(
          {},
          { treeReference: { appNamespace: "@wix/stores" } }
        );
        setCategories(buildRootCategories(res.categories || []));
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCategories();
  }, [wixClient]);

  return { categories, isLoading };
}
