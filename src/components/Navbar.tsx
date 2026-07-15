"use client";

import Link from "next/link";
import Menu from "./Menu";
import Image from "next/image";
import SearchBar from "./SearchBar";
import CategoryNav from "./CategoryNav";
import MobileCategoryStrip from "./MobileCategoryStrip";
import Container from "./ui/Container";
import { FaPhoneAlt, FaClock } from "react-icons/fa";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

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
      {/* MOBILE - Fixed: logo row + always-visible search row */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-100 shadow-sm">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link
            href="/"
            aria-label="Thái Dương - Trang chủ"
            className="flex min-w-0 items-center gap-2"
          >
            <Image src="/logo.png" alt="" width={40} height={40} />
            <span className="truncate text-base font-serif text-primary">
              THÁI DƯƠNG
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <a
              href="tel:+84964662298"
              className="flex h-11 w-11 items-center justify-center text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="Gọi hotline 0964 66 22 98"
            >
              <FaPhoneAlt className="text-base" />
            </a>
            <Menu />
          </div>
        </div>
        <div className="flex h-14 items-center px-4">
          <div className="min-w-0 flex-1">
            <SearchBar />
          </div>
        </div>
      </div>
      {/* Mobile spacer (h-28 = the two h-14 fixed header rows) */}
      <div className="md:hidden h-28" />
      {/* Mobile quick category access (scrolls with the page) */}
      <MobileCategoryStrip />

      {/* DESKTOP - Fixed Header */}
      <div className="hidden md:block fixed top-0 left-0 right-0 z-50">
        {/* Top Header - Collapses when scrolled */}
        <div
          className={`bg-beige border-b shadow-[0_4px_12px_rgba(120,113,108,0.3)] transition-all duration-300 ${
            isScrolled
              ? "max-h-0 opacity-0 overflow-hidden"
              : "max-h-32 opacity-100"
          }`}
        >
          <Container className="py-2">
            <div className="flex items-center justify-between gap-8">
              {/* Logo */}
              <Link
                href="/"
                aria-label="Thái Dương - Trang chủ"
                className="flex items-center gap-3 shrink-0"
              >
                <Image
                  src="/logo.png"
                  alt=""
                  width={56}
                  height={56}
                  className="h-[56px] w-auto object-contain"
                />
                <div className="hidden lg:block">
                  <div className="text-2xl font-serif tracking-wider text-primary">
                    THÁI DƯƠNG
                  </div>
                  <div className="text-xs text-gray-500 tracking-wide">
                    GẠCH ỐP LÁT · THIẾT BỊ VỆ SINH · VẬT LIỆU XÂY DỰNG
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
                <a href="tel:+84964662298" className="flex items-center gap-3">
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
                </a>
              </div>
            </div>
          </Container>
        </div>

        {/* Navigation Bar - Always visible */}
        <div
          className={`bg-beige transition-shadow duration-300 ${
            isScrolled ? "shadow-md" : "shadow-sm"
          }`}
        >
          <Container>
            <div className="flex items-center">
              {/* Mini Logo - Show when scrolled */}
              {isScrolled && (
                <Link
                  href="/"
                  aria-label="Thái Dương - Trang chủ"
                  className="flex items-center gap-2 mr-4 shrink-0"
                >
                  <Image
                    src="/logo.png"
                    alt=""
                    width={40}
                    height={40}
                    className="h-[40px] w-auto object-contain"
                  />
                  <span className="text-lg font-serif text-primary hidden xl:block">
                    THÁI DƯƠNG
                  </span>
                </Link>
              )}

              {/* Horizontal category + content navigation */}
              <CategoryNav />
            </div>
          </Container>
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
