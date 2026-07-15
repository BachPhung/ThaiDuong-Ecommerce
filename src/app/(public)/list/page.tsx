import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Filter from "@/components/Filter";
import ProductList from "@/components/ProductList";
import Skeleton from "@/components/Skeleton";
import Breadcrumb, { Crumb } from "@/components/ui/Breadcrumb";
import Container from "@/components/ui/Container";
import { generateDynamicFilters } from "@/lib/filterUtils";
import { buildCategoryPath, categoryIdBySlug } from "@/lib/categoryPath";
import { matchesSearch } from "@/lib/searchText";
import { fetchAllProducts } from "@/lib/fetchAllProducts";
import { applyFlashSaleOverlay } from "@/lib/flashSaleOverlay";
import { wixClientServer } from "@/lib/wixClientServer";
import { absoluteUrl } from "@/lib/siteConfig";
import { products } from "@wix/stores";

export const runtime = "edge";

const DEFAULT_CATEGORY_SLUG = "tat-ca-san-pham";
const DEFAULT_CATEGORY_ID = "00000000-000000-000000-000000000001";

/**
 * Request-cached category lookup shared by generateMetadata and the page
 * render (React cache dedupes identical calls within one request).
 */
const getCategory = cache(async (slug: string) => {
  const wixClient = await wixClientServer();
  try {
    const cat = await wixClient.products.getCollectionBySlug(slug);
    return {
      id: cat?.collection?._id || DEFAULT_CATEGORY_ID,
      name: cat?.collection?.name || "Tất cả sản phẩm",
    };
  } catch (error) {
    console.error("Error fetching collection:", error);
    return { id: DEFAULT_CATEGORY_ID, name: "Tất cả sản phẩm" };
  }
});

type ListSearchParams = { [key: string]: string | string[] | undefined };

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: ListSearchParams;
}): Promise<Metadata> {
  const categoryParam = searchParams?.category;
  const categorySlug =
    (typeof categoryParam === "string" && categoryParam) ||
    DEFAULT_CATEGORY_SLUG;
  const { name } = await getCategory(categorySlug);

  // The default category is byte-for-byte the same page as /list.
  const canonical =
    categorySlug === DEFAULT_CATEGORY_SLUG
      ? absoluteUrl("/list")
      : absoluteUrl(`/list?category=${categorySlug}`);
  const description = `${name} chính hãng tại cửa hàng Thái Dương, Quốc Oai, Hà Nội. Xem mẫu trực tiếp tại cửa hàng, tư vấn miễn phí.`;

  return {
    title: name,
    description,
    alternates: { canonical },
    // Next.js replaces the parent openGraph wholesale — list every field.
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: "Thái Dương",
      title: name,
      description,
      url: canonical,
      images: [{ url: "/phong-khach.webp", width: 1920, height: 1080 }],
    },
    // Internal search results should not be indexed.
    ...(searchParams?.name ? { robots: { index: false, follow: true } } : {}),
  };
}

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

  const allProducts = await fetchAllProducts(
    wixClient.products.queryProducts()
  );

  return allProducts.filter(
    (product) =>
      itemIds.includes(product._id || "") &&
      (!searchParams?.name || matchesSearch(product.name, searchParams.name))
  );
}

const ListPage = async ({ searchParams }: { searchParams: any }) => {
  const wixClient = await wixClientServer();

  const categorySlug = searchParams?.category || DEFAULT_CATEGORY_SLUG;
  const { id: categoryId, name: categoryName } = await getCategory(
    categorySlug
  );

  // Overlay flash-sale prices BEFORE building filters and filtering, so the
  // price filter sees the same price the customer sees on the card.
  const categoryProducts = await applyFlashSaleOverlay(
    await fetchCategoryProducts(wixClient, categoryId, searchParams)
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
    <Container className="pb-16 md:pb-24 relative">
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
    </Container>
  );
};

export default ListPage;
