import { products } from "@wix/stores";
import Image from "next/image";
import Link from "next/link";
import Price, { isDiscounted } from "./Price";

/**
 * Single product card shared by the product grid and the featured carousel.
 * Both variants use the same visual language; `featured` only stretches the
 * card to fill the carousel item height.
 */
const ProductCard = ({
  product,
  variant = "grid",
}: {
  product: products.Product;
  variant?: "grid" | "featured";
}) => {
  const imageSrc = product.media?.mainMedia?.image?.url || "/product.png";
  const isOutOfStock = product.stock?.inventoryStatus === "OUT_OF_STOCK";
  // Flash-sale cards show two prices; the brand yields its slot to keep the
  // bottom row on a single line.
  const hasDiscount = isDiscounted(
    product.price?.price,
    product.price?.discountedPrice
  );
  const outOfStockBadge = isOutOfStock && (
    <span className="absolute left-2 top-2 z-10 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
      Hết hàng
    </span>
  );

  return (
    <Link
      href={"/" + product.slug}
      className={`group flex w-full ${variant === "featured" ? "h-full" : ""}`}
    >
      <div className="flex w-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-lg">
        <div className="relative aspect-square w-full overflow-hidden bg-stone-50">
          {outOfStockBadge}
          <Image
            src={imageSrc}
            alt={product.name || "Sản phẩm"}
            fill
            sizes={
              variant === "featured"
                ? "(max-width: 768px) 66vw, 28vw"
                : "(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            }
            className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="flex flex-1 flex-col p-3 md:p-4">
          <h3 className="min-h-[2.5rem] text-sm font-semibold leading-5 text-gray-800 line-clamp-2 transition-colors group-hover:text-primary">
            {product.name}
          </h3>
          {/* One bottom row: price left, brand right — pinned so bottoms
              align across cards in the carousel. */}
          <div className="mt-auto flex min-w-0 items-baseline justify-between gap-x-2 pt-1.5">
            <Price
              price={product.price?.price}
              discountedPrice={product.price?.discountedPrice}
            />
            {product.brand && !hasDiscount && (
              // aria-label instead of a nested sr-only span: sr-only is
              // position:absolute with no positioned ancestor here, so it
              // anchors to <html>, escapes the carousel's overflow clipping,
              // and stretched the page (horizontal scroll on mobile).
              <span
                className="min-w-0 truncate text-xs font-medium text-gray-500"
                aria-label={`Thương hiệu: ${product.brand}`}
              >
                {product.brand}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
