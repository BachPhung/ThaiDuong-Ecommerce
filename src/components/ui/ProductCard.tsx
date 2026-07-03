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
  const featured = variant === "featured";

  const shortDesc = product.additionalInfoSections?.find(
    (section) => section.title === "shortDesc"
  )?.description;

  return (
    <Link
      href={"/" + product.slug}
      className={
        featured
          ? "group flex flex-col w-full"
          : "group w-full flex flex-col gap-4 sm:w-[45%] lg:w-[22%]"
      }
    >
      <div
        className={`relative overflow-hidden ${
          featured ? "w-full aspect-[1/0.7]" : "w-full h-80 bg-gray-50"
        }`}
      >
        <Image
          src={product.media?.mainMedia?.image?.url || "/product.png"}
          alt={product.name || "Sản phẩm"}
          fill
          sizes={
            featured
              ? "(max-width: 768px) 40vw, 22vw"
              : "(max-width: 640px) 100vw, (max-width: 1024px) 45vw, 22vw"
          }
          className={`object-contain transition-transform duration-500 group-hover:scale-105 ${
            featured ? "p-2" : "p-4"
          }`}
        />
      </div>

      {featured ? (
        <div className="mt-4 px-2 text-center">
          <h3 className="font-semibold text-sm tracking-wide text-gray-800 line-clamp-2 min-h-[40px] transition-colors group-hover:text-primary">
            {product.name}
          </h3>
          <div className="mt-2 flex justify-center">
            <Price
              price={product.price?.price}
              discountedPrice={product.price?.discountedPrice}
            />
          </div>
          <div className="mt-1 min-h-[44px] text-sm text-gray-500">
            {product.sku && <p>MS: {product.sku}</p>}
            {product.brand && (
              <p>
                Thương hiệu:{" "}
                <span className="text-primary">{product.brand}</span>
              </p>
            )}
          </div>
        </div>
      ) : (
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
      )}
    </Link>
  );
};

export default ProductCard;
