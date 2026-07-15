"use client";

import Link from "next/link";
import { useState } from "react";
import { IoChevronDown, IoChevronUp, IoClose, IoMenu } from "react-icons/io5";
import { useCategories } from "@/hooks/useCategories";

const navLinks = [
  { name: "TRANG CHỦ", href: "/" },
  { name: "GIỚI THIỆU", href: "/gioi-thieu" },
  { name: "LIÊN HỆ", href: "/lien-he" },
];

const Menu = () => {
  const [open, setOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  // Categories are the primary mobile navigation — visible as soon as the
  // drawer opens instead of hidden behind an extra tap.
  const [showCategories, setShowCategories] = useState(true);
  const { categories, isLoading } = useCategories();

  const toggleCategory = (id: string) => {
    setExpandedCategory(expandedCategory === id ? null : id);
  };

  return (
    <div>
      <button
        type="button"
        aria-label="Mở menu"
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 cursor-pointer items-center justify-center text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <IoMenu className="text-3xl" />
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Slide-in Menu */}
      <div
        className={`fixed top-0 right-0 h-full w-80 bg-white z-50 transform transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-primary">
          <span className="text-white font-medium">Menu</span>
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={() => setOpen(false)}
            className="text-white"
          >
            <IoClose className="text-2xl" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto h-[calc(100%-60px)]">
          {/* Product Categories */}
          <div className="border-b border-gray-100">
            <button
              onClick={() => setShowCategories(!showCategories)}
              className="flex items-center justify-between w-full px-4 py-3 text-sm font-semibold text-primary bg-gray-50"
            >
              <span>DANH MỤC SẢN PHẨM</span>
              {showCategories ? <IoChevronUp /> : <IoChevronDown />}
            </button>

            {showCategories && (
              <div className="bg-white">
                {isLoading ? (
                  <div className="px-6 py-4 text-sm text-gray-500">
                    Đang tải...
                  </div>
                ) : categories.length === 0 ? (
                  <div className="px-6 py-4 text-sm text-gray-500">
                    Không có danh mục
                  </div>
                ) : (
                  categories.map((category) => (
                    <div key={category.id} className="border-t border-gray-50">
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/list?category=${category.slug}`}
                          className="flex-1 px-6 py-3 text-sm text-gray-700 hover:text-primary"
                          onClick={() => setOpen(false)}
                        >
                          {category.name}
                        </Link>
                        {category.subcategories &&
                          category.subcategories.length > 0 && (
                            <button
                              onClick={() => toggleCategory(category.id)}
                              className="px-4 py-3 text-gray-400"
                            >
                              {expandedCategory === category.id ? (
                                <IoChevronUp />
                              ) : (
                                <IoChevronDown />
                              )}
                            </button>
                          )}
                      </div>

                      {/* Subcategories */}
                      {expandedCategory === category.id &&
                        category.subcategories && (
                          <div className="bg-gray-50">
                            {category.subcategories.map((sub) => (
                              <Link
                                key={sub.id}
                                href={`/list?category=${sub.slug}`}
                                className="block px-10 py-2 text-sm text-gray-600 hover:text-primary border-t border-gray-100"
                                onClick={() => setOpen(false)}
                              >
                                {sub.name}
                              </Link>
                            ))}
                          </div>
                        )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <div className="py-2">
            {navLinks.map((link, index) => (
              <Link
                key={index}
                href={link.href}
                className="block px-4 py-3 text-sm text-gray-700 hover:text-primary hover:bg-gray-50 transition-colors"
                onClick={() => setOpen(false)}
              >
                {link.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Menu;
