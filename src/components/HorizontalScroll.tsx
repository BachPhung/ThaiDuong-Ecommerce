"use client";

import {
  useRef,
  useState,
  useEffect,
  useCallback,
  ReactNode,
  Children,
} from "react";

const GAP = 12;
const ITEMS_DESKTOP = 4.5;
const ITEMS_MOBILE = 2.5;
const BREAKPOINT_MD = 768;

const HorizontalScroll = ({ children }: { children: ReactNode }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [itemWidth, setItemWidth] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [thumbWidth, setThumbWidth] = useState(100);
  const [itemsPerView, setItemsPerView] = useState(ITEMS_DESKTOP);

  const getItemsPerView = () => {
    if (typeof window === "undefined") return ITEMS_DESKTOP;
    return window.innerWidth < BREAKPOINT_MD ? ITEMS_MOBILE : ITEMS_DESKTOP;
  };

  const calculateItemWidth = useCallback(() => {
    if (!containerRef.current) return;
    const currentItemsPerView = getItemsPerView();
    setItemsPerView(currentItemsPerView);
    const containerWidth = containerRef.current.clientWidth;
    const totalGaps =
      GAP *
      (Math.floor(currentItemsPerView) -
        1 +
        (currentItemsPerView % 1 > 0 ? 1 : 0));
    const width = (containerWidth - totalGaps) / currentItemsPerView;
    setItemWidth(width);
  }, []);

  const checkScrollPosition = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);

    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll > 0) {
      const progress = (scrollLeft / maxScroll) * 100;
      setScrollProgress(progress);
      const visibleRatio = (clientWidth / scrollWidth) * 100;
      setThumbWidth(Math.max(visibleRatio, 20));
    } else {
      setScrollProgress(0);
      setThumbWidth(100);
    }
  };

  useEffect(() => {
    calculateItemWidth();
    checkScrollPosition();
    const scrollElement = scrollRef.current;
    scrollElement?.addEventListener("scroll", checkScrollPosition);
    const handleResize = () => {
      calculateItemWidth();
      checkScrollPosition();
    };
    window.addEventListener("resize", handleResize);
    return () => {
      scrollElement?.removeEventListener("scroll", checkScrollPosition);
      window.removeEventListener("resize", handleResize);
    };
  }, [calculateItemWidth]);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const scrollAmount = itemWidth + GAP;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrollRef.current) return;
    const track = e.currentTarget;
    const rect = track.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const trackWidth = rect.width;
    const clickRatio = clickX / trackWidth;
    const { scrollWidth, clientWidth } = scrollRef.current;
    const maxScroll = scrollWidth - clientWidth;
    scrollRef.current.scrollTo({
      left: clickRatio * maxScroll,
      behavior: "smooth",
    });
  };

  const childArray = Children.toArray(children);
  const showScrollbar = thumbWidth < 100;

  return (
    <div ref={containerRef} className="relative">
      {/* Left Arrow */}
      <button
        onClick={() => scroll("left")}
        className={`absolute left-0 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-12 md:h-12 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:bg-primary hover:text-white hover:border-primary ${
          canScrollLeft
            ? "opacity-100 translate-x-0"
            : "opacity-0 -translate-x-4 pointer-events-none"
        }`}
        aria-label="Xem sản phẩm trước"
      >
        <svg
          className="w-4 h-4 md:w-5 md:h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>

      {/* Scrollable Container */}
      <div
        ref={scrollRef}
        className="flex overflow-x-auto scrollbar-hide scroll-smooth py-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none", gap: GAP }}
      >
        {childArray.map((child, index) => (
          <div
            key={index}
            className="flex-shrink-0"
            style={{
              width: itemWidth > 0 ? itemWidth : undefined,
            }}
          >
            {child}
          </div>
        ))}
      </div>

      {/* Right Arrow */}
      <button
        onClick={() => scroll("right")}
        className={`absolute right-0 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-12 md:h-12 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:bg-primary hover:text-white hover:border-primary ${
          canScrollRight
            ? "opacity-100 translate-x-0"
            : "opacity-0 translate-x-4 pointer-events-none"
        }`}
        aria-label="Xem sản phẩm tiếp"
      >
        <svg
          className="w-4 h-4 md:w-5 md:h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>

      {/* Custom Scrollbar */}
      {showScrollbar && (
        <div className="mt-4 md:mt-6 flex justify-center">
          <div
            className="relative w-1/2 md:w-1/3 h-1.5 md:h-1 bg-gray-200 rounded-full cursor-pointer"
            onClick={handleTrackClick}
          >
            <div
              className="absolute top-0 h-full bg-primary rounded-full transition-all duration-150"
              style={{
                width: `${thumbWidth}%`,
                left: `${(scrollProgress / 100) * (100 - thumbWidth)}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default HorizontalScroll;
