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
import {
  getCatalogSnapshot,
  getCategoriesList,
  getCategoryItemIds,
} from "@/lib/productCatalog";
import { applyFlashSaleOverlay } from "@/lib/flashSaleOverlay";
import { wixClientServer } from "@/lib/wixClientServer";
import { absoluteUrl } from "@/lib/siteConfig";
import { products } from "@wix/stores";
import { notFound } from "next/navigation";

export const runtime = "edge";

const DEFAULT_CATEGORY_SLUG = "tat-ca-san-pham";

/**
 * Whether `slug` exists in the store's category tree (edge-cached). Assumes
 * valid when the tree itself can't be fetched, so a Wix outage keeps
 * surfacing as a 5xx instead of wrongly 404-ing a real category page.
 */
async function isKnownCategorySlug(slug: string): Promise<boolean> {
  try {
    const cats = await getCategoriesList();
    return cats.some((c) => c.slug === slug);
  } catch {
    return true;
  }
}

/**
 * Request-cached category lookup shared by generateMetadata and the page
 * render (React cache dedupes identical calls within one request).
 * Returns null when the slug doesn't exist (deleted/renamed category —
 * callers respond with a 404).
 */
const getCategory = cache(
  async (slug: string): Promise<{ id: string; name: string } | null> => {
    const wixClient = await wixClientServer();
    try {
      const cat = await wixClient.products.getCollectionBySlug(slug);
      const id = cat?.collection?._id;
      if (!id) return null;
      return { id, name: cat.collection?.name || "Tất cả sản phẩm" };
    } catch (error) {
      // Wix answers unknown slugs with a generic 500-shaped error, so the
      // error alone can't tell "no such category" from a real outage — the
      // category tree can.
      if (await isKnownCategorySlug(slug)) {
        console.error(`getCategory(${slug}) failed:`, error);
        throw error;
      }
      return null;
    }
  }
);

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
  const category = await getCategory(categorySlug);
  if (!category) notFound();
  const { name } = category;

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
  categoryId: string,
  searchParams?: Record<string, string>
): Promise<products.Product[]> {
  // Both the category membership and the catalogue are cached (5 min), so a
  // category page no longer drains every product from Wix on each request.
  const [itemIds, allProducts] = await Promise.all([
    getCategoryItemIds(categoryId),
    getCatalogSnapshot(),
  ]);
  if (itemIds.length === 0) return [];

  const idSet = new Set(itemIds);
  return allProducts.filter(
    (product) =>
      idSet.has(product._id || "") &&
      (!searchParams?.name || matchesSearch(product.name, searchParams.name))
  );
}

const ListPage = async ({ searchParams }: { searchParams: any }) => {
  const wixClient = await wixClientServer();

  const categorySlug = searchParams?.category || DEFAULT_CATEGORY_SLUG;
  const category = await getCategory(categorySlug);
  if (!category) notFound();
  const { id: categoryId, name: categoryName } = category;

  // Overlay flash-sale prices BEFORE building filters and filtering, so the
  // price filter sees the same price the customer sees on the card.
  const categoryProducts = await applyFlashSaleOverlay(
    await fetchCategoryProducts(categoryId, searchParams)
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
