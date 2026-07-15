"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Pagination rendered as real links (crawlable + middle-click friendly);
 * disabled states render as inert spans.
 */
const Pagination = ({
  currentPage,
  totalPages,
}: {
  currentPage: number;
  totalPages: number;
}) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const pageHref = (pageNumber: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", pageNumber.toString());
    return `${pathname}?${params.toString()}`;
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages + 2) {
      for (let i = 0; i < totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(0);

      if (currentPage <= 2) {
        for (let i = 1; i <= 3; i++) {
          pages.push(i);
        }
        pages.push("...");
      } else if (currentPage >= totalPages - 3) {
        pages.push("...");
        for (let i = totalPages - 4; i < totalPages - 1; i++) {
          pages.push(i);
        }
      } else {
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push("...");
      }

      pages.push(totalPages - 1);
    }

    return pages;
  };

  const pageNumbers = getPageNumbers();
  const hasPrev = currentPage > 0;
  const hasNext = currentPage < totalPages - 1;

  const navClass =
    "inline-flex min-h-[44px] items-center px-3 py-2 text-sm rounded border border-gray-300 hover:bg-gray-100";
  const disabledClass =
    "inline-flex min-h-[44px] items-center px-3 py-2 text-sm rounded border border-gray-300 opacity-50 cursor-not-allowed";

  return (
    <div className="mt-12 flex flex-wrap justify-center items-center gap-2 w-full">
      {hasPrev ? (
        <Link href={pageHref(currentPage - 1)} replace className={navClass}>
          ← Trước
        </Link>
      ) : (
        <span aria-disabled className={disabledClass}>
          ← Trước
        </span>
      )}

      {/* Mobile: compact current/total indicator instead of page numbers */}
      <span className="px-2 text-sm tabular-nums text-gray-600 md:hidden">
        {currentPage + 1}/{totalPages}
      </span>

      <div className="hidden items-center gap-1 md:flex">
        {pageNumbers.map((page, index) =>
          page === "..." ? (
            <span key={`ellipsis-${index}`} className="px-2 py-2 text-gray-400">
              ...
            </span>
          ) : (
            <Link
              key={page}
              href={pageHref(page as number)}
              replace
              aria-current={currentPage === page ? "page" : undefined}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-3 text-sm rounded border transition-colors ${
                currentPage === page
                  ? "bg-primary text-white border-primary"
                  : "border-gray-300 hover:bg-gray-100"
              }`}
            >
              {(page as number) + 1}
            </Link>
          )
        )}
      </div>

      {hasNext ? (
        <Link href={pageHref(currentPage + 1)} replace className={navClass}>
          Sau →
        </Link>
      ) : (
        <span aria-disabled className={disabledClass}>
          Sau →
        </span>
      )}

      {totalPages > 1 && (
        <div className="hidden md:block">
          {currentPage === totalPages - 1 ? (
            <span aria-disabled className={disabledClass}>
              Cuối trang
            </span>
          ) : (
            <Link href={pageHref(totalPages - 1)} replace className={navClass}>
              Cuối trang
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

export default Pagination;
