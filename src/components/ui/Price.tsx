const formatVND = (value: number) => `${value.toLocaleString("vi-VN")}₫`;

type PriceProps = {
  price?: number | null;
  discountedPrice?: number | null;
  size?: "sm" | "lg";
  showDiscountBadge?: boolean;
  contactLabel?: string;
};

/**
 * Unified price display used across product cards and the product detail page.
 * Keeps the currency symbol (₫), discount styling and "Liên hệ" fallback
 * consistent everywhere.
 */
const Price = ({
  price,
  discountedPrice,
  size = "sm",
  showDiscountBadge = false,
  contactLabel = "Liên hệ",
}: PriceProps) => {
  const currentClass =
    size === "lg"
      ? "font-semibold text-3xl text-primary"
      : "font-semibold text-primary";
  const originalClass =
    size === "lg" ? "text-lg text-gray-500 line-through" : "text-sm text-gray-500 line-through";

  if (!price) {
    return <span className={currentClass}>{contactLabel}</span>;
  }

  const hasDiscount = discountedPrice != null && discountedPrice < price;
  const current = hasDiscount ? discountedPrice : price;

  return (
    <div className="flex items-center gap-3">
      {hasDiscount && <span className={originalClass}>{formatVND(price)}</span>}
      <span className={currentClass}>{formatVND(current)}</span>
      {hasDiscount && showDiscountBadge && (
        <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">
          GIẢM GIÁ
        </span>
      )}
    </div>
  );
};

export default Price;
