import { products } from "@wix/stores";
import Image from "next/image";
import Link from "next/link";
import sanitizeHtml from "@/lib/sanitizeHtml";
import Price from "./Price";

/**
 * Single product card used both in the product grid and the featured
 * horizontal carousel. `variant` switches layout while keeping price,
 * hover affordance and typography consistent across the site.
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
  const outOfStockBadge = isOutOfStock && (
    <span className="absolute left-2 top-2 z-10 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
      Hết hàng
    </span>
  );

  if (variant === "featured") {
    return (
      <Link href={"/" + product.slug} className="group flex w-full h-full">
        <div className="flex w-full h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-xl">
          <div className="relative w-full aspect-[4/3] overflow-hidden bg-stone-50">
            {outOfStockBadge}
            <Image
              src={imageSrc}
              alt={product.name || "Sản phẩm"}
              fill
              sizes="(max-width: 768px) 66vw, 28vw"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
            />
            {/* Soft overlay to lift the image on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          </div>
          <div className="flex flex-1 flex-col p-4 text-center">
            <h3 className="min-h-[40px] text-sm font-semibold tracking-wide text-gray-800 line-clamp-2 transition-colors group-hover:text-primary">
              {product.name}
            </h3>
            <div className="mt-2 flex justify-center">
              <Price
                price={product.price?.price}
                discountedPrice={product.price?.discountedPrice}
              />
            </div>
            {product.brand && (
              <p className="mt-auto pt-2 text-xs text-gray-500">
                Thương hiệu:{" "}
                <span className="text-primary">{product.brand}</span>
              </p>
            )}
          </div>
        </div>
      </Link>
    );
  }

  const shortDesc = product.additionalInfoSections?.find(
    (section) => section.title === "shortDesc"
  )?.description;

  return (
    <Link
      href={"/" + product.slug}
      className="group w-full flex flex-col gap-4 sm:w-[45%] lg:w-[22%]"
    >
      <div className="relative w-full h-80 overflow-hidden bg-gray-50">
        {outOfStockBadge}
        <Image
          src={imageSrc}
          alt={product.name || "Sản phẩm"}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 45vw, 22vw"
          className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col gap-1 mt-2">
        <h3 className="font-medium transition-colors group-hover:text-primary">
          {product.name}
        </h3>
        <Price
          price={product.price?.price}
          discountedPrice={product.price?.discountedPrice}
        />
        {shortDesc && (
          <div
            className="text-sm text-gray-500"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(shortDesc) }}
          />
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
