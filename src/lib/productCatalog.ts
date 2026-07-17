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
 * Every product, edge-cached (24h) and deduped per request via React `cache`.
 * Used by /list and the search index (both need the full set). A single warm
 * cache read here is within the Worker budget — the 503 regression came from the
 * homepage reading this ~5×/request; the homepage no longer touches it at all.
 */
export const getCatalogSnapshot = reactCache(
  (): Promise<products.Product[]> =>
    cached("catalog-snapshot", () =>
      fetchAllProducts(publicClient().products.queryProducts())
    )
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
 * Uses the exact same chain the (proven-working) /list page uses: resolve the
 * collection id via `getCollectionBySlug`, get its member ids via
 * `getCategoryItemIds`, then filter the edge-cached catalogue snapshot. Every
 * step here is one the Cloudflare Worker already runs successfully on /list. (The
 * category id from `getCategoriesList`/`searchCategories` is a DIFFERENT namespace
 * and makes `listItemsInCategory` return nothing — that is why rails were empty.)
 *
 * The snapshot read is a single JSON.parse deduped across all rails by React
 * `cache` — the same one parse /list does, well within the Worker budget. Warm
 * homepage requests never reach here: they read the small cached rails payload
 * (see homepageData.ts). An unknown slug falls back to the newest `limit`.
 */
export async function getCollectionProducts(
  slug: string,
  limit: number,
  pinnedIds: string[] = []
): Promise<products.Product[]> {
  const all = await getCatalogSnapshot();
  const byId = new Map(all.map((p) => [p._id ?? "", p]));

  let memberIds: Set<string> | null = null;
  try {
    const res = await publicClient().products.getCollectionBySlug(slug);
    const collectionId = res.collection?._id;
    if (collectionId) {
      memberIds = new Set(await getCategoryItemIds(collectionId));
    }
  } catch {
    // Unknown/failed slug — fall through to the newest-products fallback.
  }

  const candidates = memberIds
    ? all.filter((p) => memberIds.has(p._id ?? ""))
    : all; // snapshot is already in newest-first query order

  const seen = new Set<string>();
  return [...pinnedIds.map((id) => byId.get(id)), ...candidates]
    .filter((p): p is products.Product => {
      const id = p?._id ?? "";
      if (!p || !id || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, limit);
}

/** First `limit` products (e.g. the homepage carousel) — a single query. */
export const getFeaturedProducts = (limit: number): Promise<products.Product[]> =>
  cached(`featured-${limit}`, async () => {
    const res = await publicClient().products.queryProducts().limit(limit).find();
    return res.items;
  });

/**
 * Product ids belonging to a category (including subcategories). Deduped per
 * request via React `cache` (both the /list page and ProductList call it each
 * render) but NOT edge-cached — membership must stay fresh when admins reassign
 * categories.
 *
 * `listItemsInCategory` returns at most 100 items per page and paginates by
 * cursor, so we MUST follow `cursors.next` to the end. A single call silently
 * capped large categories (e.g. "Tất cả sản phẩm" with 740 items) at 100
 * members, hiding every product past the first page from /list and from
 * category-scoped search.
 */
export const getCategoryItemIds = reactCache(
  async (categoryId: string): Promise<string[]> => {
    const client = publicClient();
    const ids: string[] = [];
    let cursor: string | undefined;
    // Safety bound: 100 pages × 100 = 10k items, far above any real category.
    for (let page = 0; page < 100; page++) {
      const res = await client.categories.listItemsInCategory(
        categoryId,
        { appNamespace: "@wix/stores" },
        {
          includeItemsFromSubcategories: true,
          cursorPaging: cursor ? { limit: 100, cursor } : { limit: 100 },
        }
      );
      for (const item of res.items ?? []) {
        if (item.catalogItemId) ids.push(item.catalogItemId);
      }
      const next = res.pagingMetadata?.cursors?.next;
      if (!next) break;
      cursor = next;
    }
    return ids;
  }
);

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
    "homepage-rails",
  ]);
}
