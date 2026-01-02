import Filter from "@/components/Filter";
import ProductList from "@/components/ProductList";
import Skeleton from "@/components/Skeleton";
import { generateDynamicFilters } from "@/lib/filterUtils";
import { wixClientServer } from "@/lib/wixClientServer";
import { products } from "@wix/stores";
import Image from "next/image";
import { Suspense } from "react";

export const runtime = "edge";

const MAX_LIMIT = 100;

async function fetchCategoryProducts(
  wixClient: Awaited<ReturnType<typeof wixClientServer>>,
  categoryId: string,
  searchParams?: Record<string, string>
): Promise<products.Product[]> {
  const categoryItems = await wixClient.categories.listItemsInCategory(
    categoryId,
    { appNamespace: "@wix/stores" },
    { includeItemsFromSubcategories: true }
  );

  const itemIds =
    categoryItems.items?.map((item) => item.catalogItemId).filter(Boolean) ||
    [];

  if (itemIds.length === 0) {
    return [];
  }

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

  return allProducts.filter((product) => itemIds.includes(product._id || ""));
}

const ListPage = async ({ searchParams }: { searchParams: any }) => {
  const wixClient = await wixClientServer();

  let categoryId = "00000000-000000-000000-000000000001";
  let categoryName = "Tất cả sản phẩm";
  const categorySlug = searchParams?.category || "all-products";

  try {
    const cat = await wixClient.products.getCollectionBySlug(categorySlug);
    if (cat?.collection?._id) {
      categoryId = cat.collection._id;
    }
    if (cat?.collection?.name) {
      categoryName = cat.collection.name;
    }
  } catch (error) {
    console.error("Error fetching collection:", error);
  }

  const categoryProducts = await fetchCategoryProducts(
    wixClient,
    categoryId,
    searchParams
  );

  const filterConfigs = generateDynamicFilters(categoryProducts);

  return (
    <div className="px-4 md:px-8 lg:px-16 xl:px-32 2xl:px-64 relative">
      {/* CAMPAIGN */}
      <div className="hidden bg-pink-50 px-4 sm:flex justify-between h-64">
        <div className="w-2/3 flex flex-col items-center justify-center gap-8">
          <h1 className="text-4xl font-semibold leading-[48px] text-gray-700">
            Grab up to 50% off on
            <br /> Selected Products
          </h1>
          <button className="rounded-3xl bg-lama text-white w-max py-3 px-5 text-sm">
            Buy Now
          </button>
        </div>
        <div className="relative w-1/3">
          <Image src="/woman.png" alt="" fill className="object-contain" />
        </div>
      </div>
      {/* FILTER */}
      <Filter filters={filterConfigs} />
      {/* PRODUCTS */}
      <h1 className="mt-12 text-xl font-semibold">{categoryName}</h1>
      <Suspense fallback={<Skeleton />}>
        <ProductList
          categoryId={categoryId}
          searchParams={searchParams}
          initialProducts={categoryProducts}
        />
      </Suspense>
    </div>
  );
};

export default ListPage;
