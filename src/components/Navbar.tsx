"use client";

import Link from "next/link";
import Menu from "./Menu";
import Image from "next/image";
import SearchBar from "./SearchBar";
import CategoryDropdown from "./CategoryDropdown";
import { FaPhoneAlt, FaClock } from "react-icons/fa";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const navLinks = [
  { name: "TRANG CHỦ", href: "/" },
  { name: "VỀ CHÚNG TÔI", href: "/ve-chung-toi" },
  { name: "DỰ ÁN", href: "/du-an" },
  { name: "ĐỐI TÁC", href: "/doi-tac" },
  { name: "BỘ SƯU TẬP", href: "/bo-suu-tap" },
  { name: "CATALOGUE", href: "/catalogue" },
  { name: "TIN TỨC", href: "/tin-tuc" },
  { name: "TUYỂN DỤNG", href: "/tuyen-dung" },
  { name: "LIÊN HỆ", href: "/lien-he" },
];

const TOP_HEADER_HEIGHT = 60;
const NAV_HEIGHT = 56;

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  // Don't preserve space in landing page, otherwise the page will be shifted down
  const preserveSpace = !(usePathname() === "/");

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > TOP_HEADER_HEIGHT);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* MOBILE - Fixed */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50">
        <div className="h-16 px-4 bg-white flex items-center justify-between border-b border-gray-100 shadow-sm">
          <Link href="/" className="flex items-center gap-2">
            <Image 
              src="/logo.png" 
              alt="Logo" 
              width={40} 
              height={40}
            />
            <span className="text-base font-serif text-primary">THÁI DƯƠNG</span>
          </Link>
          <div className="flex items-center gap-2 text-primary">
            <FaPhoneAlt className="text-sm" />
            <span className="text-sm font-medium">0964662298</span>
          </div>
          <Menu />
        </div>
      </div>
      {/* Mobile spacer */}
      <div className="md:hidden h-16" />

      {/* DESKTOP - Fixed Header */}
      <div className="hidden md:block fixed top-0 left-0 right-0 z-50">
        {/* Top Header - Collapses when scrolled */}
        <div
          className={`bg-beige border-b shadow-[0_4px_12px_rgba(120,113,108,0.3)] transition-all duration-300 overflow-hidden ${
            isScrolled ? "max-h-0 opacity-0" : "max-h-32 opacity-100"
          }`}
        >
          <div className="px-4 md:px-8 lg:px-16 xl:px-24 2xl:px-32 py-2">
            <div className="flex items-center justify-between gap-8">
              {/* Logo */}
              <Link href="/" className="flex items-center gap-3 shrink-0">
                <Image 
                  src="/logo.png" 
                  alt="Logo" 
                  width={56} 
                  height={56}
                  className="h-[56px] w-auto object-contain"
                />
                <div className="hidden lg:block">
                  <div className="text-2xl font-serif tracking-wider text-primary">
                    THÁI DƯƠNG
                  </div>
                  <div className="text-xs text-gray-500 tracking-widest">
                    NỘI THẤT CAO CẤP
                  </div>
                </div>
              </Link>

              {/* Search Bar */}
              <div className="flex-1 max-w-xl">
                <SearchBar />
              </div>

              {/* Contact Info */}
              <div className="hidden lg:flex items-center gap-8">
                {/* Opening Hours */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border-2 border-primary flex items-center justify-center">
                    <FaClock className="text-primary" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wide">
                      Giờ mở cửa
                    </div>
                    <div className="text-sm font-semibold text-gray-800">
                      7:00 - 17:00
                    </div>
                  </div>
                </div>

                {/* Hotline */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border-2 border-primary flex items-center justify-center">
                    <FaPhoneAlt className="text-primary" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wide">
                      Hotline
                    </div>
                    <div className="text-sm font-semibold text-primary">
                      0964 66 22 98
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Bar - Always visible */}
        <div
          className={`bg-beige transition-shadow duration-300 ${
            isScrolled ? "shadow-md" : "shadow-sm"
          }`}
        >
          <div className="px-4 md:px-8 lg:px-16 xl:px-24 2xl:px-32">
            <div className="flex items-center">
              {/* Mini Logo - Show when scrolled */}
              {isScrolled && (
                <Link href="/" className="flex items-center gap-2 mr-4 shrink-0">
                  <Image 
                    src="/logo.png" 
                    alt="Logo" 
                    width={40} 
                    height={40}
                    className="h-[40px] w-auto object-contain"
                  />
                  <span className="text-lg font-serif text-primary hidden xl:block">
                    THÁI DƯƠNG
                  </span>
                </Link>
              )}

              {/* Category Dropdown */}
              <CategoryDropdown />

              {/* Navigation Links */}
              <nav className="flex-1">
                <ul className="flex items-center justify-center gap-1 xl:gap-2">
                  {navLinks.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className="px-3 py-4 text-xs xl:text-sm font-medium text-gray-700 hover:text-primary transition-colors whitespace-nowrap"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>
      {/* Desktop spacer - reserves space for fixed header */}

      {preserveSpace && (
        <div
          className="hidden md:block"
          style={{ height: TOP_HEADER_HEIGHT + NAV_HEIGHT }}
        />
      )}
    </>
  );
};

export default Navbar;
