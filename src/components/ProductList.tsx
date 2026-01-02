import { products } from "@wix/stores";
import Image from "next/image";
import Link from "next/link";
import sanitizeHtml from "@/lib/sanitizeHtml";
import Pagination from "./Pagination";
import { wixClientServer } from "@/lib/wixClientServer";
import HorizontalScroll from "./HorizontalScroll";

const PRODUCT_PER_PAGE = 8;
const MAX_LIMIT = 100;

const ProductList = async ({
  categoryId,
  limit,
  searchParams,
  title,
  horizontalScroll = false,
}: {
  categoryId?: string;
  limit?: number;
  searchParams?: any;
  title?: string;
  horizontalScroll?: boolean;
}) => {
  const wixClient = await wixClientServer();
  const pageSize = limit || PRODUCT_PER_PAGE;
  const currentPage = searchParams?.page ? parseInt(searchParams.page) : 0;

  let productItems: products.Product[] = [];
  let hasNext = false;
  let hasPrev = currentPage > 0;
  let totalPages = 1;

  if (categoryId) {
    const categoryItems = await wixClient.categories.listItemsInCategory(
      categoryId,
      { appNamespace: "@wix/stores" },
      { includeItemsFromSubcategories: true }
    );

    const itemIds =
      categoryItems.items?.map((item) => item.catalogItemId).filter(Boolean) ||
      [];

    if (itemIds.length > 0) {
      let productQuery = wixClient.products.queryProducts();

      if (searchParams?.name) {
        productQuery = productQuery.startsWith("name", searchParams.name);
      }

      // Fetch all products with pagination (Wix API max 100 per request)
      const allProducts: products.Product[] = [];
      let result = await productQuery.limit(MAX_LIMIT).find();
      allProducts.push(...result.items);
      while (result.hasNext()) {
        result = await result.next();
        allProducts.push(...result.items);
      }

      let filteredProducts = allProducts.filter((product) =>
        itemIds.includes(product._id || "")
      );

      if (searchParams?.sort) {
        const [sortType, sortBy] = searchParams.sort.split(" ");
        filteredProducts.sort((a, b) => {
          const aVal = (a as any)[sortBy];
          const bVal = (b as any)[sortBy];
          if (sortType === "asc") {
            return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
          } else {
            return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
          }
        });
      }

      totalPages = Math.ceil(filteredProducts.length / pageSize);
      const startIndex = currentPage * pageSize;
      const endIndex = startIndex + pageSize;
      productItems = filteredProducts.slice(startIndex, endIndex);
      hasNext = endIndex < filteredProducts.length;
      hasPrev = currentPage > 0;
    }
  } else {
    let productQuery = wixClient.products.queryProducts();

    if (searchParams?.name) {
      productQuery = productQuery.startsWith("name", searchParams.name);
    }

    if (searchParams?.type) {
      productQuery = productQuery.hasSome("productType", [searchParams.type]);
    }

    if (searchParams?.sort) {
      const [sortType, sortBy] = searchParams.sort.split(" ");
      if (sortType === "asc") {
        productQuery = productQuery.ascending(sortBy);
      }
      if (sortType === "desc") {
        productQuery = productQuery.descending(sortBy);
      }
    }

    // Fetch all products with pagination (Wix API max 100 per request)
    const allProducts: products.Product[] = [];
    let result = await productQuery.limit(MAX_LIMIT).find();
    allProducts.push(...result.items);
    while (result.hasNext()) {
      result = await result.next();
      allProducts.push(...result.items);
    }

    totalPages = Math.ceil(allProducts.length / pageSize);
    const startIndex = currentPage * pageSize;
    const endIndex = startIndex + pageSize;
    productItems = allProducts.slice(startIndex, endIndex);
    hasNext = endIndex < allProducts.length;
    hasPrev = currentPage > 0;
  }

  const productCards = productItems.map((product: products.Product) => (
    <Link
      href={"/" + product.slug}
      className={
        horizontalScroll
          ? "flex flex-col w-full"
          : "w-full flex flex-col gap-4 sm:w-[45%] lg:w-[22%] group"
      }
      key={product._id}
    >
      <div
        className={`relative ${
          horizontalScroll
            ? "w-full aspect-[1/0.7] group"
            : "w-full h-80 bg-gray-50"
        } overflow-hidden`}
      >
        <Image
          src={product.media?.mainMedia?.image?.url || "/product.png"}
          alt={product.name || "Product"}
          fill
          sizes={horizontalScroll ? "25vw" : "25vw"}
          className={`absolute object-contain transition-transform duration-500 group-hover:scale-105 ${
            horizontalScroll ? "p-2" : "p-4"
          }`}
        />
      </div>
      <div
        className={
          horizontalScroll
            ? "mt-4 text-center px-2"
            : "flex flex-col gap-1 mt-2"
        }
      >
        <h3
          className={
            horizontalScroll
              ? "font-semibold text-sm uppercase tracking-wide text-gray-800 line-clamp-2 min-h-[40px]"
              : "font-medium"
          }
        >
          {product.name}
        </h3>
        {!horizontalScroll && (
          <div className="flex items-center gap-2">
            {product.price?.price ? (
              <>
                <span className="font-semibold text-primary">
                  {(
                    product.price.discountedPrice ?? product.price.price
                  ).toLocaleString("vi-VN")}
                  đ
                </span>
                {product.price.discountedPrice !== undefined &&
                  product.price.discountedPrice < product.price.price && (
                    <span className="text-sm text-gray-400 line-through">
                      {product.price.price.toLocaleString("vi-VN")}đ
                    </span>
                  )}
              </>
            ) : (
              <span className="font-semibold text-primary">Liên hệ</span>
            )}
          </div>
        )}
      </div>
      {horizontalScroll && product.sku && (
        <p className="text-center text-sm text-gray-500 mt-1">
          MS: {product.sku}
        </p>
      )}
      {horizontalScroll && product.brand && (
        <p className="text-center text-sm text-gray-500 mt-1">
          Thương hiệu: <span className="text-primary">{product.brand}</span>
        </p>
      )}
      {!horizontalScroll && product.additionalInfoSections && (
        <div
          className="text-sm text-gray-500"
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(
              product.additionalInfoSections.find(
                (section: any) => section.title === "shortDesc"
              )?.description || ""
            ),
          }}
        ></div>
      )}
    </Link>
  ));

  if (horizontalScroll) {
    return (
      <div className="py-8">
        {/* Title with decorative line */}
        <div className="flex items-center justify-center gap-4 mb-10">
          <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent via-primary to-primary"></div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-primary"></span>
            <h2 className="text-xl md:text-2xl lg:text-3xl font-medium text-primary tracking-widest whitespace-nowrap uppercase">
              {title}
            </h2>
            <span className="w-2 h-2 rounded-full bg-primary"></span>
          </div>
          <div className="flex-1 h-[1px] bg-gradient-to-l from-transparent via-primary to-primary"></div>
        </div>

        <HorizontalScroll>{productCards}</HorizontalScroll>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-center gap-4 mb-10 md:mb-14">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary" />
          <div className="w-24 md:w-40 h-px bg-gradient-to-r from-primary/60 to-stone-300" />
        </div>
        <h2 className="text-xl md:text-2xl lg:text-3xl font-medium text-primary tracking-widest whitespace-nowrap">
          {title}
        </h2>
        <div className="flex items-center gap-2">
          <div className="w-24 md:w-40 h-px bg-gradient-to-l from-primary/60 to-stone-300" />
          <div className="w-2 h-2 rounded-full bg-primary" />
        </div>
      </div>
      <div className="mt-12 flex gap-x-8 gap-y-16 justify-between flex-wrap">
        {productCards}
        {totalPages > 1 && (
          <Pagination currentPage={currentPage} totalPages={totalPages} />
        )}
      </div>
    </div>
  );
};

export default ProductList;
