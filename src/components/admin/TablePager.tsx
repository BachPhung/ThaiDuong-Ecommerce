"use client";

import { IoChevronBack, IoChevronForward } from "react-icons/io5";

/**
 * Controlled pager for a client-side paginated table. Renders nothing when the
 * data fits on a single page. `page` is 1-based.
 */
const TablePager = ({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) => {
  if (totalPages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  const arrowClass =
    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-300 text-gray-600 transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-4 py-3 text-sm text-gray-600">
      <span>
        Hiển thị{" "}
        <span className="font-medium tabular-nums text-gray-800">
          {from}–{to}
        </span>{" "}
        trên{" "}
        <span className="font-medium tabular-nums text-gray-800">
          {totalItems}
        </span>{" "}
        sản phẩm
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Trang trước"
          className={arrowClass}
        >
          <IoChevronBack />
        </button>
        <span className="px-2 tabular-nums">
          Trang {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Trang sau"
          className={arrowClass}
        >
          <IoChevronForward />
        </button>
      </div>
    </div>
  );
};

export default TablePager;
