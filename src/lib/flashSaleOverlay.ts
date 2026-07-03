import "server-only";
import { cache } from "react";
import { products } from "@wix/stores";
import { wixClientServer } from "./wixClientServer";
import { FLASH_SALE_COLLECTION_ID, parseStoredCampaign } from "./flashSaleSchema";
import { computeSalePrice, computeStatus } from "./flashSale";
import type { DiscountType, FlashSale } from "@/app/admin/types";

/**
 * Storefront-side flash-sale overlay. Campaigns are NOT applied to the Wix
 * catalog; instead the displayed price is computed at render time from
 * currently-active campaigns. Reads go through the visitor client (the
 * collection is ANYONE-read) so the admin API key never touches the storefront.
 * If campaigns can't be read, the storefront silently falls back to normal
 * prices — flash sale is an enhancement, never a hard dependency.
 */

type Discount = { discountType: DiscountType; discountValue: number };
type Client = Awaited<ReturnType<typeof wixClientServer>>;

async function resolveCategoryProductIds(
  client: Client,
  categoryIds: string[]
): Promise<string[]> {
  const ids = new Set<string>();
  for (const categoryId of categoryIds) {
    try {
      const res = await client.categories.listItemsInCategory(
        categoryId,
        { appNamespace: "@wix/stores" },
        { includeItemsFromSubcategories: true }
      );
      for (const item of res.items ?? []) {
        if (item.catalogItemId) ids.add(item.catalogItemId);
      }
    } catch (e) {
      console.error("[flash-sale] listItemsInCategory lỗi:", categoryId, e);
    }
  }
  return Array.from(ids);
}

/**
 * Map of productId -> all discounts from currently ONGOING campaigns targeting
 * it. A product can be hit by several campaigns; the deepest is chosen later at
 * apply time (needs the base price). Cached per request via React `cache`.
 */
export const getActiveDiscountMap = cache(
  async (): Promise<Map<string, Discount[]>> => {
    const map = new Map<string, Discount[]>();
    try {
      const client = await wixClientServer();
      const res = await client.items
        .query(FLASH_SALE_COLLECTION_ID)
        .limit(1000)
        .find();
      const now = new Date();

      const rows: unknown[] = res.items ?? [];
      const active = rows
        .map(parseStoredCampaign)
        .filter((c): c is FlashSale => c !== null)
        .filter((c) => computeStatus(c.startDate, c.endDate, now) === "ONGOING");

      for (const campaign of active) {
        const discount: Discount = {
          discountType: campaign.discountType,
          discountValue: campaign.discountValue,
        };
        const productIds =
          campaign.scope === "PRODUCT"
            ? campaign.targetIds
            : await resolveCategoryProductIds(client, campaign.targetIds);

        for (const productId of productIds) {
          const existing = map.get(productId);
          map.set(productId, existing ? [...existing, discount] : [discount]);
        }
      }
    } catch (e) {
      console.error("[flash-sale] không đọc được campaign:", e);
    }
    return map;
  }
);

/**
 * Returns new product objects with `price.discountedPrice` overridden to the
 * active flash-sale price (deepest discount wins). Never mutates the inputs;
 * products with no active campaign pass through unchanged.
 */
export async function applyFlashSaleOverlay<T extends products.Product>(
  items: T[]
): Promise<T[]> {
  const map = await getActiveDiscountMap();
  if (map.size === 0) return items;

  return items.map((product) => {
    const discounts = product._id ? map.get(product._id) : undefined;
    const base = product.price?.price;
    if (!discounts || base == null) return product;

    let best = base;
    for (const d of discounts) {
      best = Math.min(best, computeSalePrice(base, d.discountType, d.discountValue));
    }
    if (best >= base) return product;

    return {
      ...product,
      price: { ...(product.price ?? {}), discountedPrice: best },
    };
  });
}
