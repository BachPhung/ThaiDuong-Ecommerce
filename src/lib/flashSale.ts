import type { DiscountType, FlashSaleStatus } from "@/app/admin/types";

/**
 * Pure flash-sale helpers shared by both server (overlay, actions) and client
 * (admin table badges). No side effects, no Wix/server-only imports — safe to
 * import anywhere.
 */

export const FLASH_SALE_STATUS_LABEL: Record<FlashSaleStatus, string> = {
  UPCOMING: "Sắp diễn ra",
  ONGOING: "Đang diễn ra",
  EXPIRED: "Đã kết thúc",
};

/** Status derived from the campaign window relative to `now`. */
export function computeStatus(
  startISO: string,
  endISO: string,
  now: Date = new Date()
): FlashSaleStatus {
  const start = new Date(startISO).getTime();
  const end = new Date(endISO).getTime();
  const t = now.getTime();
  if (t < start) return "UPCOMING";
  if (t > end) return "EXPIRED";
  return "ONGOING";
}

/** Selling price after applying a discount; never negative. */
export function computeSalePrice(
  price: number,
  type: DiscountType,
  value: number
): number {
  if (!(value > 0)) return price;
  const sale =
    type === "PERCENT"
      ? Math.round(price * (1 - value / 100))
      : price - value;
  return Math.max(0, sale);
}

/** Human label for the discount amount, e.g. "20%" or "50.000₫". */
export function formatDiscount(type: DiscountType, value: number): string {
  return type === "PERCENT"
    ? `${value}%`
    : `${value.toLocaleString("vi-VN")}₫`;
}

/** Vietnamese datetime, e.g. "03/07/2026 16:37". Empty string if invalid. */
export function formatDateVN(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
