"use client";

import { useContext, useEffect, useState } from "react";
import { HiOutlineMenuAlt2 } from "react-icons/hi";
import { IoChevronForward } from "react-icons/io5";
import Link from "next/link";
import Image from "next/image";
import { WixClientContext } from "@/context/wixContext";
import { categories as categoriesModule } from "@wix/categories";

interface SubCategory {
  id: string;
  name: string;
  slug: string;
  image?: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  subcategories?: SubCategory[];
}

function convertWixImageUrl(wixUrl: string | undefined): string | undefined {
  if (!wixUrl) return undefined;

  if (wixUrl.startsWith("wix:image://")) {
    const match = wixUrl.match(/wix:image:\/\/v1\/([^/]+)\//);
    if (match && match[1]) {
      return `https://static.wixstatic.com/media/${match[1]}`;
    }
  }

  if (wixUrl.startsWith("http://") || wixUrl.startsWith("https://")) {
    return wixUrl;
  }

  return undefined;
}

const CategoryDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const wixClient = useContext(WixClientContext);

  useEffect(() => {
    const fetchCategories = async () => {
      setIsLoading(true);
      try {
        const res = await wixClient.categories.searchCategories(
          {},
          { treeReference: { appNamespace: "@wix/stores" } }
        );

        const allCategories = res.categories || [];

        // Build hierarchical structure
        const rootCategories: Category[] = [];
        const childrenMap = new Map<string, SubCategory[]>();

        // First pass: identify children
        allCategories.forEach((cat: categoriesModule.Category) => {
          if (cat.parentCategory?._id) {
            const parentId = cat.parentCategory._id;
            const children = childrenMap.get(parentId) || [];
            children.push({
              id: cat._id || "",
              name: cat.name || "",
              slug: cat.slug || "",
              image: convertWixImageUrl(cat.image),
            });
            childrenMap.set(parentId, children);
          }
        });

        // Second pass: build root categories with their children
        allCategories.forEach((cat: categoriesModule.Category) => {
          if (!cat.parentCategory?._id) {
            rootCategories.push({
              id: cat._id || "",
              name: cat.name || "",
              slug: cat.slug || "",
              subcategories: childrenMap.get(cat._id || ""),
            });
          }
        });

        // Prioritize "Tất cả sản phẩm" to be first
        rootCategories.sort((a, b) => {
          if (a.name === "Tất cả sản phẩm") return -1;
          if (b.name === "Tất cả sản phẩm") return 1;
          return 0;
        });

        setCategories(rootCategories);
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCategories();
  }, [wixClient]);

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => {
        setIsOpen(false);
        setActiveCategory(null);
      }}
    >
      {/* Trigger Button */}
      <button className="flex items-center gap-3 bg-primary text-white px-6 py-3 font-medium hover:bg-primary-dark transition-colors">
        <HiOutlineMenuAlt2 className="text-xl" />
        <span className="text-sm tracking-wide">DANH MỤC SẢN PHẨM</span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 z-50 flex shadow-2xl">
          {/* Main Categories */}
          <div className="w-72 bg-white border-r border-gray-100 max-h-[70vh] overflow-y-auto">
            {isLoading ? (
              <div className="px-5 py-3 text-sm text-gray-500">Đang tải...</div>
            ) : categories.length === 0 ? (
              <div className="px-5 py-3 text-sm text-gray-500">
                Không có danh mục
              </div>
            ) : (
              categories.map((category, index) => (
                <div
                  key={category.id}
                  className={`relative ${
                    activeCategory === index ? "bg-gray-50" : ""
                  }`}
                  onMouseEnter={() => setActiveCategory(index)}
                >
                  <Link
                    href={`/list?category=${category.slug}`}
                    className={`flex items-center justify-between px-5 py-3 text-sm text-gray-700 hover:text-primary hover:bg-gray-50 transition-colors border-l-2 ${
                      activeCategory === index
                        ? "border-primary text-primary bg-gray-50"
                        : "border-transparent"
                    }`}
                  >
                    <span>{category.name}</span>
                    {category.subcategories &&
                      category.subcategories.length > 0 && (
                        <IoChevronForward className="text-gray-400" />
                      )}
                  </Link>
                </div>
              ))
            )}
          </div>

          {/* Subcategories Panel */}
          {activeCategory !== null &&
            categories[activeCategory]?.subcategories &&
            categories[activeCategory].subcategories!.length > 0 && (
              <div className="w-[700px] bg-white p-6 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-3 gap-6">
                  {categories[activeCategory].subcategories?.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/list?category=${sub.slug}`}
                      className="group"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-gray-100 mb-3">
                        {sub.image ? (
                          <Image
                            src={sub.image}
                            alt={sub.name}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Image
                              src="/category.png"
                              alt={sub.name}
                              width={64}
                              height={64}
                              className="opacity-30"
                            />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                      </div>
                      <p className="text-sm text-gray-700 text-center group-hover:text-primary transition-colors">
                        {sub.name}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default CategoryDropdown;
