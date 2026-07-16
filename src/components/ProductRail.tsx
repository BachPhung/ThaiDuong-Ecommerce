"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { products } from "@wix/stores";
import { IoChevronBack, IoChevronForward } from "react-icons/io5";
import ProductCard from "./ui/ProductCard";

/**
 * Horizontally-scrolling product rail used on the homepage. Reuses the unified
 * ProductCard. Arrows page by one viewport; snap-scroll on touch; the next card
 * peeks on mobile.
 */
const ProductRail = ({
  title,
  viewAllHref,
  products: items,
}: {
  title: string;
  viewAllHref: string;
  products: products.Product[];
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateArrows();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      window.removeEventListener("resize", updateArrows);
    };
  }, [updateArrows]);

  const scrollByViewport = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  if (items.length === 0) return null;

  const arrowBase =
    "flex h-9 w-9 items-center justify-center rounded-full border border-stone-300 text-primary transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <section className="py-6">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-3 font-serif text-xl font-semibold text-green md:text-2xl">
          <span className="h-6 w-1 rounded-full bg-accent-gold" aria-hidden />
          {title}
        </h2>
        <div className="flex items-center gap-3">
          <Link
            href={viewAllHref}
            className="whitespace-nowrap text-sm font-semibold text-primary hover:text-primary-dark"
          >
            Xem tất cả →
          </Link>
          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              aria-label="Sản phẩm trước"
              onClick={() => scrollByViewport(-1)}
              disabled={!canPrev}
              className={arrowBase}
            >
              <IoChevronBack />
            </button>
            <button
              type="button"
              aria-label="Sản phẩm tiếp theo"
              onClick={() => scrollByViewport(1)}
              disabled={!canNext}
              className={arrowBase}
            >
              <IoChevronForward />
            </button>
          </div>
        </div>
      </div>

      {/* Track */}
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((product) => (
          <div
            key={product._id}
            className="shrink-0 basis-[42vw] snap-start sm:basis-[220px] md:basis-[264px]"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default ProductRail;
