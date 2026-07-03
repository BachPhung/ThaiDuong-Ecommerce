import "server-only";
import { collections } from "@wix/data";
import { wixClientAdmin } from "./wixClientAdmin";
import { FLASH_SALE_COLLECTION_ID, parseStoredCampaign } from "./flashSaleSchema";
import type { FlashSale, FlashSaleFormInput } from "@/app/admin/types";

/**
 * Data-access layer for flash-sale campaigns, backed by a Wix Data (CMS)
 * collection. All Wix Data specifics live here; the rest of the app deals only
 * in the FlashSale domain type. Writes require the admin API key.
 */

type Client = ReturnType<typeof wixClientAdmin>;

/** Fields persisted per campaign (id is assigned by Wix Data). */
function toRecord(input: FlashSaleFormInput) {
  return {
    name: input.name,
    scope: input.scope,
    targetIds: input.targetIds,
    discountType: input.discountType,
    discountValue: input.discountValue,
    startDate: input.startDate,
    endDate: input.endDate,
  };
}

// Created once per server instance; createDataCollection is idempotent-guarded
// below so concurrent/cold-start calls converge without erroring.
let ensured = false;

async function ensureCollection(client: Client): Promise<void> {
  if (ensured) return;
  try {
    await client.collections.createDataCollection({
      _id: FLASH_SALE_COLLECTION_ID,
      displayName: "Flash Sale Campaigns",
      fields: [
        { key: "name", type: collections.Type.TEXT },
        { key: "scope", type: collections.Type.TEXT },
        { key: "targetIds", type: collections.Type.ARRAY_STRING },
        { key: "discountType", type: collections.Type.TEXT },
        { key: "discountValue", type: collections.Type.NUMBER },
        { key: "startDate", type: collections.Type.TEXT },
        { key: "endDate", type: collections.Type.TEXT },
      ],
      permissions: {
        insert: collections.Role.ADMIN,
        update: collections.Role.ADMIN,
        remove: collections.Role.ADMIN,
        read: collections.Role.ANYONE,
      },
    });
    ensured = true;
  } catch (createErr) {
    // Most likely the collection already exists — confirm before proceeding so
    // a genuine permission error surfaces clearly instead of being swallowed.
    try {
      await client.collections.getDataCollection(FLASH_SALE_COLLECTION_ID);
      ensured = true;
    } catch {
      const detail =
        createErr instanceof Error ? createErr.message : String(createErr);
      throw new Error(
        "Không truy cập được collection Wix Data 'FlashSaleCampaigns'. " +
          "Kiểm tra quyền Wix Data (đọc/ghi) của API key. Chi tiết: " +
          detail
      );
    }
  }
}

export async function listCampaigns(): Promise<FlashSale[]> {
  const client = wixClientAdmin();
  await ensureCollection(client);
  const res = await client.items
    .query(FLASH_SALE_COLLECTION_ID)
    .limit(1000)
    .find();
  const rows: unknown[] = res.items ?? [];
  return rows
    .map(parseStoredCampaign)
    .filter((c): c is FlashSale => c !== null);
}

export async function createCampaign(
  input: FlashSaleFormInput
): Promise<string> {
  const client = wixClientAdmin();
  await ensureCollection(client);
  const inserted = await client.items.insert(
    FLASH_SALE_COLLECTION_ID,
    toRecord(input)
  );
  if (!inserted?._id) throw new Error("Tạo campaign thất bại (thiếu id)");
  return inserted._id;
}

export async function updateCampaign(
  id: string,
  input: FlashSaleFormInput
): Promise<void> {
  const client = wixClientAdmin();
  await ensureCollection(client);
  await client.items.update(FLASH_SALE_COLLECTION_ID, {
    _id: id,
    ...toRecord(input),
  });
}

export async function removeCampaign(id: string): Promise<void> {
  const client = wixClientAdmin();
  await ensureCollection(client);
  await client.items.remove(FLASH_SALE_COLLECTION_ID, id);
}
