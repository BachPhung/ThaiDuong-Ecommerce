import { products } from "@wix/stores";
import { visibleRails } from "./homepageRails";
import { getCollectionProducts, cached } from "./productCatalog";
import { getHomepageConfig } from "./homepageConfigRepo";
import { applyFlashSaleOverlay } from "./flashSaleOverlay";

export const HOMEPAGE_CONFIG_CACHE_KEY = "homepage-config";

export type HomepageRailData = {
  id: string;
  title: string;
  href: string;
  products: products.Product[];
};

/**
 * Resolve the homepage rails to render: for each visible rail (by order),
 * pinned products first then the collection's products, with flash-sale prices
 * overlaid. Rails that resolve to zero products are skipped so the homepage
 * never shows an empty rail.
 *
 * Reads the admin-saved HomepageConfig (cached 60s at the edge; purged on save),
 * falling back to DEFAULT_HOMEPAGE_CONFIG inside getHomepageConfig().
 */
export async function getHomepageRailsData(): Promise<HomepageRailData[]> {
  try {
    const config = await cached(
      HOMEPAGE_CONFIG_CACHE_KEY,
      getHomepageConfig,
      60
    );
    const rails = visibleRails(config);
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
            products: await applyFlashSaleOverlay(items),
          };
        } catch (e) {
          console.error("[homepage] rail failed:", rail.id, e);
          return null;
        }
      })
    );
    return data.filter(
      (rail): rail is HomepageRailData => !!rail && rail.products.length > 0
    );
  } catch (e) {
    // Never let the homepage crash over rails — degrade to no rails.
    console.error("[homepage] rails load failed:", e);
    return [];
  }
}
