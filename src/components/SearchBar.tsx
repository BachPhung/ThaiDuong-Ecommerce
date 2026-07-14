"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { IoSearch } from "react-icons/io5";
import {
  isSearchSuggestion,
  matchesSearch,
  type SearchSuggestion,
} from "@/lib/searchText";
import Price from "./ui/Price";

const MAX_SUGGESTIONS = 6;

/**
 * The product index is fetched on first focus and kept at module level so
 * remounts (e.g. route changes) reuse it. Each keystroke then filters
 * locally — zero network latency while typing. A short TTL re-fetches during
 * long sessions so flash-sale prices in the preview don't go permanently
 * stale (matches the endpoint's Cache-Control max-age).
 */
const INDEX_TTL_MS = 120_000;
let cachedIndex: SearchSuggestion[] | null = null;
let cachedIndexAt = 0;
let pendingIndexFetch: Promise<SearchSuggestion[]> | null = null;

async function fetchSearchIndex(): Promise<SearchSuggestion[]> {
  const res = await fetch("/api/search-index");
  if (!res.ok) throw new Error(`Search index failed: ${res.status}`);
  const body: unknown = await res.json();
  const data =
    typeof body === "object" && body !== null
      ? (body as { data?: unknown }).data
      : null;
  if (!Array.isArray(data)) throw new Error("Search index: unexpected shape");
  return data.filter(isSearchSuggestion);
}

async function loadSearchIndex(): Promise<SearchSuggestion[]> {
  const isFresh = cachedIndex && Date.now() - cachedIndexAt < INDEX_TTL_MS;
  if (isFresh && cachedIndex) return cachedIndex;
  try {
    pendingIndexFetch = pendingIndexFetch ?? fetchSearchIndex();
    const items = await pendingIndexFetch;
    cachedIndex = items;
    cachedIndexAt = Date.now();
    return items;
  } catch (error) {
    // A stale index beats an empty dropdown; only fail with no data at all.
    if (cachedIndex) return cachedIndex;
    throw error;
  } finally {
    pendingIndexFetch = null; // next call after TTL/failure starts a new fetch
  }
}

/**
 * Search box with an instant product-preview dropdown. Matching is
 * diacritic-insensitive ("gach" finds "Gạch ốp lát"). Submitting still
 * navigates to the full /list results page.
 */
const SearchBar = () => {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchSuggestion[] | null>(cachedIndex);
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmedQuery = query.trim();

  const ensureIndexLoaded = useCallback(() => {
    loadSearchIndex()
      .then(setIndex)
      .catch((error) =>
        console.error("Không tải được dữ liệu tìm kiếm:", error)
      );
  }, []);

  const suggestions = useMemo(() => {
    if (!index || trimmedQuery.length === 0) return [];
    return index
      .filter((item) => matchesSearch(item.name, trimmedQuery))
      .slice(0, MAX_SUGGESTIONS);
  }, [index, trimmedQuery]);

  const isLoadingIndex = index === null && trimmedQuery.length > 0;
  const isOpen = isFocused && trimmedQuery.length > 0;

  const closeDropdown = useCallback(() => {
    setIsFocused(false);
    setActiveIndex(-1);
  }, []);

  // Reset keyboard highlight whenever the visible list changes.
  useEffect(() => {
    setActiveIndex(-1);
  }, [trimmedQuery]);

  // Close when clicking anywhere outside the search area.
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        closeDropdown();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [closeDropdown]);

  const goToResults = () => {
    if (!trimmedQuery) return;
    closeDropdown();
    router.push(`/list?name=${encodeURIComponent(trimmedQuery)}`);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      closeDropdown();
      router.push(`/${suggestions[activeIndex].slug}`);
      return;
    }
    goToResults();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Escape") {
      closeDropdown();
    }
  };

  const showEmptyState =
    isOpen && !isLoadingIndex && suggestions.length === 0;

  return (
    <div ref={containerRef} className="relative">
      <form
        role="search"
        className="flex items-center border border-gray-300 rounded-sm overflow-hidden bg-white"
        onSubmit={handleSubmit}
      >
        <input
          type="text"
          name="name"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            ensureIndexLoaded();
          }}
          onFocus={() => {
            setIsFocused(true);
            ensureIndexLoaded();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Từ khóa cần tìm"
          aria-label="Tìm kiếm sản phẩm"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="search-suggestions"
          aria-autocomplete="list"
          autoComplete="off"
          className="flex-1 min-w-0 px-4 py-2.5 text-sm outline-none text-gray-700 placeholder:text-gray-400"
        />
        <button
          type="submit"
          aria-label="Tìm kiếm"
          className="px-4 py-2.5 text-gray-500 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors border-l border-gray-200"
        >
          <IoSearch className="text-lg" />
        </button>
      </form>

      {isOpen && (
        <ul
          id="search-suggestions"
          role="listbox"
          aria-label="Gợi ý sản phẩm"
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-gray-200 bg-white shadow-lg"
        >
          {suggestions.map((item, index) => (
            <li key={item.id} role="option" aria-selected={index === activeIndex}>
              <Link
                href={`/${item.slug}`}
                onClick={closeDropdown}
                className={`flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-beige/60 ${
                  index === activeIndex ? "bg-beige/60" : ""
                }`}
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-gray-50">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt=""
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    <IoSearch className="absolute inset-0 m-auto text-gray-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-800">
                    {item.name}
                  </p>
                  <Price
                    price={item.price}
                    discountedPrice={item.discountedPrice}
                  />
                </div>
              </Link>
            </li>
          ))}

          {isLoadingIndex && (
            <li className="px-3 py-3 text-sm text-gray-500">Đang tải…</li>
          )}

          {showEmptyState && (
            <li className="px-3 py-3 text-sm text-gray-500">
              Không tìm thấy sản phẩm cho “{trimmedQuery}”
            </li>
          )}

          {suggestions.length > 0 && (
            <li className="border-t border-gray-100">
              <button
                type="button"
                onClick={goToResults}
                className="w-full px-3 py-2.5 text-center text-sm font-medium text-primary hover:bg-beige/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors"
              >
                Xem tất cả kết quả cho “{trimmedQuery}”
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

export default SearchBar;
