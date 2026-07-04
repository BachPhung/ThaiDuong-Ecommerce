import Filter from "@/components/Filter";
import ProductList from "@/components/ProductList";
import Skeleton from "@/components/Skeleton";
import Breadcrumb, { Crumb } from "@/components/ui/Breadcrumb";
import { generateDynamicFilters } from "@/lib/filterUtils";
import { buildCategoryPath, categoryIdBySlug } from "@/lib/categoryPath";
import { wixClientServer } from "@/lib/wixClientServer";
import { products } from "@wix/stores";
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
  const categorySlug = searchParams?.category || "tat-ca-san-pham";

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

  // Breadcrumb: Trang chủ / [parent] / current category.
  const breadcrumbItems: Crumb[] = [{ label: "Trang chủ", href: "/" }];
  try {
    const catRes = await wixClient.categories.searchCategories(
      {},
      { treeReference: { appNamespace: "@wix/stores" } }
    );
    const all = catRes.categories || [];
    const path = buildCategoryPath(all, categoryIdBySlug(all, categorySlug));
    if (path.length > 0) {
      path.forEach((c) =>
        breadcrumbItems.push({ label: c.name, href: `/list?category=${c.slug}` })
      );
    } else {
      breadcrumbItems.push({ label: categoryName });
    }
  } catch (error) {
    console.error("Breadcrumb categories error:", error);
    breadcrumbItems.push({ label: categoryName });
  }

  return (
    <div className="px-4 md:px-8 lg:px-16 xl:px-32 2xl:px-64 pb-16 md:pb-24 relative">
      {/* FILTER */}
      <Filter filters={filterConfigs} />
      {/* PRODUCTS */}
      <Breadcrumb items={breadcrumbItems} className="mt-10" />
      <h1 className="mt-2 text-2xl font-serif font-semibold text-gray-900">
        {categoryName}
      </h1>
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
