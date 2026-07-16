import { products } from "@wix/stores";
import { visibleRails } from "./homepageRails";
import { getCollectionProducts, cached } from "./productCatalog";
import { getHomepageConfig } from "./homepageConfigRepo";
import { applyFlashSaleOverlay } from "./flashSaleOverlay";

/** Edge-cache key for the resolved rails payload (small: ~4×10 products). */
export const HOMEPAGE_RAILS_CACHE_KEY = "homepage-rails";
const HOMEPAGE_RAILS_TTL = 300; // 5 min; purged on admin save / product edits.

export type HomepageRailData = {
  id: string;
  title: string;
  href: string;
  products: products.Product[];
};

/**
 * Resolve each visible rail to its base products (pinned first, then the
 * collection, capped at maxItems). Fetches only the handful of products each
 * rail shows — never the full catalogue. Rails with no products are dropped.
 * This whole payload is small (~40 products) and safe to edge-cache.
 */
async function buildRailsBase(): Promise<HomepageRailData[]> {
  const rails = visibleRails(await getHomepageConfig());
  const data = await Promise.all(
    rails.map(async (rail): Promise<HomepageRailData | null> => {
      try {
        const items = await getCollectionProducts(
          rail.collectionSlug,
          rail.maxItems,
          rail.pinnedProductIds
        );
        return {
          id: rail.id,
          title: rail.title,
          href: `/list?category=${encodeURIComponent(rail.collectionSlug)}`,
          products: items,
        };
      } catch (e) {
        console.error("[homepage] rail failed:", rail.id, e);
        return null;
      }
    })
  );
  const built = data.filter(
    (rail): rail is HomepageRailData => !!rail && rail.products.length > 0
  );

  // If the config had visible rails but every one came back empty, the fetch
  // failed transiently (e.g. a Wix hiccup). Throwing here stops `cached()` from
  // storing the empty result — otherwise a single bad cold build would serve a
  // product-less homepage for the whole TTL. The next request rebuilds instead.
  // (Zero visible rails is a legitimate empty state and returns normally.)
  if (rails.length > 0 && built.length === 0) {
    throw new Error("all homepage rails failed to build");
  }
  return built;
}

/**
 * Homepage rails for render. The base payload is edge-cached (5 min) so warm
 * requests do one small read instead of ~14 Wix calls; flash-sale prices are
 * overlaid per request (the discount map is React-cached, so it's computed once)
 * to stay live. Degrades to no rails on failure so the homepage never crashes.
 */
export async function getHomepageRailsData(): Promise<HomepageRailData[]> {
  let base: HomepageRailData[];
  try {
    base = await cached(HOMEPAGE_RAILS_CACHE_KEY, buildRailsBase, HOMEPAGE_RAILS_TTL);
  } catch (e) {
    console.error("[homepage] rails load failed:", e);
    return [];
  }
  return Promise.all(
    base.map(async (rail) => ({
      ...rail,
      products: await applyFlashSaleOverlay(rail.products),
    }))
  );
}
