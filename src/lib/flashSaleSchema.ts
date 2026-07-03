import { z } from "zod";
import type { FlashSale } from "@/app/admin/types";

/**
 * Wix Data (CMS) collection storing flash-sale campaigns. Defined here (a
 * neutral, dependency-free module) rather than alongside the admin client so
 * the storefront overlay can reference it without pulling the admin API-key
 * client into edge-runtime pages.
 */
export const FLASH_SALE_COLLECTION_ID = "FlashSaleCampaigns";

/**
 * Runtime shape of a campaign as stored in the Wix Data collection. External
 * data is never trusted — every record read back is parsed through this schema
 * (see flashSaleRepo + flashSaleOverlay) so malformed rows are skipped, not
 * crashed on.
 */
export const storedCampaignSchema = z.object({
  _id: z.string().min(1),
  name: z.string().default(""),
  scope: z.enum(["PRODUCT", "CATEGORY"]),
  targetIds: z.array(z.string()).default([]),
  discountType: z.enum(["PERCENT", "AMOUNT"]),
  discountValue: z.number().nonnegative(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
});

export type StoredCampaign = z.infer<typeof storedCampaignSchema>;

/** Parse one raw Wix Data record into a FlashSale, or null if it's malformed. */
export function parseStoredCampaign(raw: unknown): FlashSale | null {
  const result = storedCampaignSchema.safeParse(raw);
  if (!result.success) return null;
  const { _id, ...rest } = result.data;
  return { id: _id, ...rest };
}
