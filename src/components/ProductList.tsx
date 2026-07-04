import { products } from "@wix/stores";
import Pagination from "./Pagination";
import { wixClientServer } from "@/lib/wixClientServer";
import HorizontalScroll from "./HorizontalScroll";
import { slugify } from "@/lib/filterUtils";
import { applyFlashSaleOverlay } from "@/lib/flashSaleOverlay";
import ProductCard from "./ui/ProductCard";
import SectionHeading from "./ui/SectionHeading";

const PRODUCT_PER_PAGE = 12;
const MAX_LIMIT = 100;

function applyFilters(
  productsData: products.Product[],
  searchParams: Record<string, string>
): products.Product[] {
  let filtered = [...productsData];

  const filterKeys = Object.keys(searchParams).filter(
    (key) => !["page", "sort", "name", "category", "type"].includes(key)
  );

  for (const key of filterKeys) {
    const filterValues = searchParams[key]?.split(",") || [];
    if (filterValues.length === 0) continue;

    filtered = filtered.filter((product) => {
      if (key === "brand" && product.brand) {
        return filterValues.includes(slugify(product.brand));
      }

      if (key === "productType" && product.productType) {
        return filterValues.includes(slugify(product.productType));
      }

      if (product.productOptions) {
        for (const option of product.productOptions) {
          if (option.name && slugify(option.name) === key && option.choices) {
            const productOptionValues = option.choices
              .map((c) => c.value && slugify(c.value))
              .filter(Boolean);
            if (filterValues.some((fv) => productOptionValues.includes(fv))) {
              return true;
            }
          }
        }
      }

      return false;
    });
  }

  return filtered;
}

const ProductList = async ({
  categoryId,
  limit,
  searchParams,
  title,
  horizontalScroll = false,
  initialProducts,
}: {
  categoryId?: string;
  limit?: number;
  searchParams?: any;
  title?: string;
  horizontalScroll?: boolean;
  initialProducts?: products.Product[];
}) => {
  const wixClient = await wixClientServer();
  const pageSize = limit || PRODUCT_PER_PAGE;
  const currentPage = searchParams?.page ? parseInt(searchParams.page) : 0;

  let productItems: products.Product[] = [];
  let hasNext = false;
  let hasPrev = currentPage > 0;
  let totalPages = 1;

  if (initialProducts) {
    let filteredProducts = applyFilters(initialProducts, searchParams || {});

    if (searchParams?.sort) {
      const [sortType, sortBy] = searchParams.sort.split(" ");
      filteredProducts.sort((a, b) => {
        const aVal = (a as Record<string, unknown>)[sortBy];
        const bVal = (b as Record<string, unknown>)[sortBy];
        if (sortType === "asc") {
          return aVal! > bVal! ? 1 : aVal! < bVal! ? -1 : 0;
        } else {
          return aVal! < bVal! ? 1 : aVal! > bVal! ? -1 : 0;
        }
      });
    }

    totalPages = Math.ceil(filteredProducts.length / pageSize);
    const startIndex = currentPage * pageSize;
    const endIndex = startIndex + pageSize;
    productItems = filteredProducts.slice(startIndex, endIndex);
    hasNext = endIndex < filteredProducts.length;
    hasPrev = currentPage > 0;
  } else if (categoryId) {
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
          const aVal = (a as Record<string, unknown>)[sortBy];
          const bVal = (b as Record<string, unknown>)[sortBy];
          if (sortType === "asc") {
            return aVal! > bVal! ? 1 : aVal! < bVal! ? -1 : 0;
          } else {
            return aVal! < bVal! ? 1 : aVal! > bVal! ? -1 : 0;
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

  // Overlay active flash-sale prices onto the products before rendering.
  productItems = await applyFlashSaleOverlay(productItems);

  const productCards = productItems.map((product: products.Product) => (
    <ProductCard
      key={product._id}
      product={product}
      variant={horizontalScroll ? "featured" : "grid"}
    />
  ));

  if (horizontalScroll) {
    return (
      <section className="py-12 md:py-16 bg-gradient-to-b from-stone-50 to-white">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 lg:px-16">
          {title && <SectionHeading uppercase>{title}</SectionHeading>}
          <HorizontalScroll>{productCards}</HorizontalScroll>
        </div>
      </section>
    );
  }

  return (
    <div>
      {title && <SectionHeading>{title}</SectionHeading>}
      <div className="mt-12 flex gap-x-8 gap-y-16 justify-start flex-wrap">
        {productCards}
        {totalPages > 1 && (
          <Pagination currentPage={currentPage} totalPages={totalPages} />
        )}
      </div>
    </div>
  );
};

export default ProductList;
