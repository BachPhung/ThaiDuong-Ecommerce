/**
 * Homepage product-rail configuration.
 *
 * The 4 rails on the homepage are described by this config. It is designed to be
 * editable from the admin (§6) — persisted as a single HomepageConfig document —
 * but until that store exists the homepage uses DEFAULT_HOMEPAGE_CONFIG below so
 * it never breaks.
 */

import { z } from "zod";

export const railConfigSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  collectionSlug: z.string(),
  visible: z.boolean(),
  order: z.number(),
  pinnedProductIds: z.array(z.string()),
  maxItems: z.number().int().positive(),
});

export const homepageConfigSchema = z.object({
  rails: z.array(railConfigSchema),
});

export type RailConfig = z.infer<typeof railConfigSchema>;
export type HomepageConfig = z.infer<typeof homepageConfigSchema>;

export const MAX_VISIBLE_RAILS = 4;
export const DEFAULT_RAIL_MAX_ITEMS = 10;

/** Fallback rails when no saved config is available. */
export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfig = {
  rails: [
    {
      id: "featured",
      title: "Sản phẩm nổi bật",
      collectionSlug: "tat-ca-san-pham",
      visible: true,
      order: 0,
      pinnedProductIds: [],
      maxItems: DEFAULT_RAIL_MAX_ITEMS,
    },
    {
      id: "sen-voi",
      title: "Sen vòi & phụ kiện",
      collectionSlug: "sen-vòi-phòng-tắm",
      visible: true,
      order: 1,
      pinnedProductIds: [],
      maxItems: DEFAULT_RAIL_MAX_ITEMS,
    },
    {
      id: "gach-san-vuon",
      title: "Gạch sân vườn & ngoại thất",
      collectionSlug: "gạch-sân-vườn-ngoài-trời",
      visible: true,
      order: 2,
      pinnedProductIds: [],
      maxItems: DEFAULT_RAIL_MAX_ITEMS,
    },
    {
      id: "nha-bep",
      title: "Thiết bị nhà bếp",
      collectionSlug: "thiết-bị-nhà-bếp",
      visible: true,
      order: 3,
      pinnedProductIds: [],
      maxItems: DEFAULT_RAIL_MAX_ITEMS,
    },
  ],
};

/** Visible rails, sorted by order, capped at MAX_VISIBLE_RAILS. */
export const visibleRails = (config: HomepageConfig): RailConfig[] =>
  config.rails
    .filter((r) => r.visible)
    .sort((a, b) => a.order - b.order)
    .slice(0, MAX_VISIBLE_RAILS);
