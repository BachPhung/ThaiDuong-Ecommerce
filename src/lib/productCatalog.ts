import { OAuthStrategy, TokenRole, createClient } from "@wix/sdk";
import { products } from "@wix/stores";
import { categories } from "@wix/categories";
import { unstable_cache } from "next/cache";
import { fetchAllProducts } from "./fetchAllProducts";

/**
 * Cached, read-only product catalogue.
 *
 * The storefront filters/sorts/paginates in JS, so it needs the full product
 * set — draining it (≈8 Wix round-trips for ~700 products) on every request was
 * the main cause of slow first loads. Product/category data is identical for
 * every visitor, so it is safe to cache across requests.
 *
 * These helpers deliberately use a cookie-less client: `unstable_cache` must not
 * read per-request state (cookies/headers), and the public catalogue does not
 * depend on the visitor token anyway.
 */

const CATALOG_TTL_SECONDS = 300; // 5 minutes
const CATALOG_TAG = "catalog";

/** Anonymous (visitor) Wix client — no cookies, cacheable output. */
const publicClient = () =>
  createClient({
    modules: { products, categories },
    auth: OAuthStrategy({
      clientId: process.env.NEXT_PUBLIC_WIX_CLIENT_ID!,
      tokens: {
        refreshToken: { role: TokenRole.VISITOR, value: "" },
        accessToken: { value: "", expiresAt: 0 },
      },
    }),
  });

/** Every product, drained and cached for 5 minutes. */
export const getCatalogSnapshot = unstable_cache(
  async (): Promise<products.Product[]> =>
    fetchAllProducts(publicClient().products.queryProducts()),
  ["catalog-snapshot"],
  { revalidate: CATALOG_TTL_SECONDS, tags: [CATALOG_TAG] }
);

/** First `limit` products (e.g. the homepage carousel) — a single query. */
export const getFeaturedProducts = unstable_cache(
  async (limit: number): Promise<products.Product[]> => {
    const res = await publicClient().products.queryProducts().limit(limit).find();
    return res.items;
  },
  ["featured-products"],
  { revalidate: CATALOG_TTL_SECONDS, tags: [CATALOG_TAG] }
);

/** Product ids belonging to a category (including its subcategories), cached. */
export const getCategoryItemIds = unstable_cache(
  async (categoryId: string): Promise<string[]> => {
    const res = await publicClient().categories.listItemsInCategory(
      categoryId,
      { appNamespace: "@wix/stores" },
      { includeItemsFromSubcategories: true }
    );
    return (res.items ?? [])
      .map((item) => item.catalogItemId)
      .filter((id): id is string => Boolean(id));
  },
  ["category-item-ids"],
  { revalidate: CATALOG_TTL_SECONDS, tags: [CATALOG_TAG] }
);
