import { cache as reactCache } from "react";
import { OAuthStrategy, TokenRole, createClient } from "@wix/sdk";
import { products } from "@wix/stores";
import { categories } from "@wix/categories";
import { fetchAllProducts } from "./fetchAllProducts";
import { BASE_URL } from "./siteConfig";

/**
 * Cached, read-only product catalogue.
 *
 * The storefront filters/sorts/paginates in JS, so it needs the full product
 * set — draining it (several Wix round-trips for ~700 products) on every
 * request was the main cause of slow first loads.
 *
 * We cache the drained result in Cloudflare's edge cache (`caches.default`),
 * which — unlike Next's `unstable_cache` — actually persists across requests on
 * Cloudflare Pages (no adapter/KV needed). The cache is per-datacenter; product
 * edits invalidate it via `purgeCatalogCache()` (called from admin writes).
 *
 * A cookie-less client is used because the public catalogue is identical for
 * every visitor and safe to share.
 */

// 24h: products change ~once/day and admin writes purge the cache, so the TTL is
// just a safety-net upper bound, not the freshness mechanism.
const CATALOG_TTL_SECONDS = 86400;

declare global {
  // Cloudflare's edge cache extends the standard CacheStorage with `default`.
  interface CacheStorage {
    readonly default?: Cache;
  }
}

/** The Cloudflare edge cache, or undefined in Node/local dev. */
const edgeCache = (): Cache | undefined =>
  typeof caches !== "undefined" ? caches.default : undefined;

const cacheKey = (name: string): Request =>
  new Request(`${BASE_URL}/__cache/${name}`);

/**
 * Run `producer` behind the edge cache under `name`. On a hit the stored JSON
 * is returned without touching Wix; on a miss the value is produced, cached for
 * CATALOG_TTL_SECONDS, and returned. Falls back to calling `producer` directly
 * where `caches.default` is unavailable (local dev).
 */
export async function cached<T>(
  name: string,
  producer: () => Promise<T>,
  ttlSeconds: number = CATALOG_TTL_SECONDS
): Promise<T> {
  const cache = edgeCache();
  const key = cacheKey(name);

  if (cache) {
    const hit = await cache.match(key);
    if (hit) {
      try {
        return (await hit.json()) as T;
      } catch {
        // Corrupt/foreign cache entry — fall through and recompute.
      }
    }
  }

  const data = await producer();

  if (cache) {
    await cache.put(
      key,
      new Response(JSON.stringify(data), {
        headers: {
          "content-type": "application/json",
          "cache-control": `max-age=${ttlSeconds}`,
        },
      })
    );
  }
  return data;
}

/** Delete specific edge-cache entries by name (best-effort, per-datacenter). */
export async function purgeCache(names: string[]): Promise<void> {
  const cache = edgeCache();
  if (!cache) return;
  await Promise.all(names.map((n) => cache.delete(cacheKey(n))));
}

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

/**
 * Every product, drained from Wix. Deduped per request via React `cache`, but
 * intentionally NOT stored in the edge cache: caching the whole catalogue as a
 * single multi-MB JSON blob meant every request re-parsed it in one shot, which
 * exceeded Cloudflare Workers' per-request CPU limit (503s). Draining spreads
 * the parse across ~8 small paged responses, which stays within budget.
 * Only used by /list and the search index (both need the full set); the
 * homepage no longer touches this.
 */
export const getCatalogSnapshot = reactCache(
  (): Promise<products.Product[]> =>
    fetchAllProducts(publicClient().products.queryProducts())
);

export type StoreCategoryLite = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
};

/** Flat list of store categories (id/name/slug/parent), cached at the edge
 *  (and deduped per render via React cache). */
export const getCategoriesList = reactCache((): Promise<StoreCategoryLite[]> =>
  cached("categories-list", async () => {
    const res = await publicClient().categories.searchCategories(
      {},
      { treeReference: { appNamespace: "@wix/stores" } }
    );
    return (res.categories ?? []).map((c) => ({
      id: c._id ?? "",
      name: c.name ?? "",
      slug: c.slug ?? "",
      parentId: c.parentCategory?._id ?? null,
    }));
  })
);

/**
 * Products for a homepage rail: `pinnedIds` first (in order), then the rest of
 * the collection, up to `limit`.
 *
 * Fetches ONLY the ~`limit` products it will render — it never loads or parses
 * the full catalogue. Loading the whole catalogue here (and parsing the multi-MB
 * cached blob) blew Cloudflare's per-request CPU limit and took the homepage
 * down. An unknown/empty slug falls back to the newest `limit` products.
 */
export async function getCollectionProducts(
  slug: string,
  limit: number,
  pinnedIds: string[] = []
): Promise<products.Product[]> {
  const client = publicClient();
  const cats = await getCategoriesList();
  const category = cats.find((c) => c.slug === slug);

  let candidateIds: string[];
  if (category) {
    candidateIds = await getCategoryItemIds(category.id);
  } else {
    const res = await client.products.queryProducts().limit(limit).find();
    candidateIds = res.items.map((p) => p._id ?? "").filter(Boolean);
  }

  const seen = new Set<string>();
  const orderedIds = [...pinnedIds, ...candidateIds]
    .filter((id) => id && !seen.has(id) && (seen.add(id), true))
    .slice(0, limit);
  if (orderedIds.length === 0) return [];

  // Fetch only the handful of products actually shown.
  const res = await client.products
    .queryProducts()
    .hasSome("_id", orderedIds)
    .limit(orderedIds.length)
    .find();
  const byId = new Map(res.items.map((p) => [p._id ?? "", p]));
  return orderedIds
    .map((id) => byId.get(id))
    .filter((p): p is products.Product => Boolean(p));
}

/** First `limit` products (e.g. the homepage carousel) — a single query. */
export const getFeaturedProducts = (limit: number): Promise<products.Product[]> =>
  cached(`featured-${limit}`, async () => {
    const res = await publicClient().products.queryProducts().limit(limit).find();
    return res.items;
  });

/**
 * Product ids belonging to a category (including subcategories). Not edge-cached
 * — it is a single cheap Wix call and category membership must stay fresh when
 * admins reassign categories.
 */
export const getCategoryItemIds = async (
  categoryId: string
): Promise<string[]> => {
  const res = await publicClient().categories.listItemsInCategory(
    categoryId,
    { appNamespace: "@wix/stores" },
    { includeItemsFromSubcategories: true }
  );
  return (res.items ?? [])
    .map((item) => item.catalogItemId)
    .filter((id): id is string => Boolean(id));
};

/**
 * Invalidate the cached catalogue so admin edits show up. Deletes the snapshot
 * plus the known featured-carousel keys. Per-datacenter: this clears the colo
 * running the admin write; other colos refresh within CATALOG_TTL_SECONDS.
 */
export async function purgeCatalogCache(): Promise<void> {
  await purgeCache([
    "catalog-snapshot",
    "categories-list",
    "featured-12",
    "featured-20",
  ]);
}
