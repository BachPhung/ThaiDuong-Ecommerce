const formatVND = (value: number) => `${value.toLocaleString("vi-VN")}₫`;

/** Single source of truth for "this product shows a flash-sale price". */
export const isDiscounted = (
  price?: number | null,
  discountedPrice?: number | null
) => price != null && discountedPrice != null && discountedPrice < price;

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
      : "shrink-0 whitespace-nowrap text-sm font-semibold text-primary md:text-base";

  if (!price) {
    return <span className={currentClass}>{contactLabel}</span>;
  }

  const hasDiscount = isDiscounted(price, discountedPrice);
  const current = hasDiscount && discountedPrice != null ? discountedPrice : price;

  if (size === "lg") {
    return (
      <div className="flex items-center gap-3">
        {hasDiscount && (
          <span className="text-lg text-gray-500 line-through">
            {formatVND(price)}
          </span>
        )}
        <span className={currentClass}>{formatVND(current)}</span>
        {hasDiscount && showDiscountBadge && (
          <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">
            GIẢM GIÁ
          </span>
        )}
      </div>
    );
  }

  // sm (cards): current price leads so scanning hits the actionable number
  // first; the struck-through original gives way first when space is tight.
  return (
    <div className="flex min-w-0 items-baseline gap-1.5">
      <span className={currentClass}>{formatVND(current)}</span>
      {hasDiscount && (
        <span className="min-w-0 truncate text-xs text-gray-500 line-through">
          {formatVND(price)}
        </span>
      )}
    </div>
  );
};

export default Price;
