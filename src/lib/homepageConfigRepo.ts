import "server-only";
import { collections } from "@wix/data";
import { wixClientAdmin } from "./wixClientAdmin";
import {
  DEFAULT_HOMEPAGE_CONFIG,
  homepageConfigSchema,
  type HomepageConfig,
} from "./homepageRails";

/**
 * Persistence for the homepage rail configuration, backed by a Wix Data (CMS)
 * collection holding a single JSON document. Mirrors flashSaleRepo: the
 * collection is auto-created (idempotent) on first use. Reads fall back to
 * DEFAULT_HOMEPAGE_CONFIG so the homepage never breaks.
 */

const COLLECTION_ID = "HomepageConfig";
const SINGLETON_ID = "config";

type Client = ReturnType<typeof wixClientAdmin>;

let ensured = false;

async function ensureCollection(client: Client): Promise<void> {
  if (ensured) return;
  try {
    await client.collections.createDataCollection({
      _id: COLLECTION_ID,
      displayName: "Homepage Config",
      fields: [{ key: "json", type: collections.Type.TEXT }],
      permissions: {
        insert: collections.Role.ADMIN,
        update: collections.Role.ADMIN,
        remove: collections.Role.ADMIN,
        read: collections.Role.ANYONE,
      },
    });
    ensured = true;
  } catch (createErr) {
    try {
      await client.collections.getDataCollection(COLLECTION_ID);
      ensured = true;
    } catch {
      const detail =
        createErr instanceof Error ? createErr.message : String(createErr);
      throw new Error(
        "Không truy cập được collection Wix Data 'HomepageConfig'. " +
          "Kiểm tra quyền Wix Data (đọc/ghi) của API key. Chi tiết: " + detail
      );
    }
  }
}

/**
 * Read the saved config, or DEFAULT_HOMEPAGE_CONFIG when missing/invalid.
 * Deliberately does NOT create the collection — that would run an admin write
 * (createDataCollection) on every public homepage render. If the collection
 * doesn't exist yet the query throws and we fall back to the default; the
 * collection is created lazily by the first admin save instead.
 */
export async function getHomepageConfig(): Promise<HomepageConfig> {
  try {
    const client = wixClientAdmin();
    const res = await client.items
      .query(COLLECTION_ID)
      .eq("_id", SINGLETON_ID)
      .limit(1)
      .find();
    const raw = res.items?.[0];
    const json = raw && typeof raw.json === "string" ? raw.json : null;
    if (!json) return DEFAULT_HOMEPAGE_CONFIG;
    const parsed = homepageConfigSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : DEFAULT_HOMEPAGE_CONFIG;
  } catch (e) {
    console.error("[homepage-config] read failed, using default:", e);
    return DEFAULT_HOMEPAGE_CONFIG;
  }
}

/** Upsert the whole config as a single JSON document. Admin API key required. */
export async function saveHomepageConfig(config: HomepageConfig): Promise<void> {
  const client = wixClientAdmin();
  await ensureCollection(client);
  const json = JSON.stringify(homepageConfigSchema.parse(config));
  const existing = await client.items
    .query(COLLECTION_ID)
    .eq("_id", SINGLETON_ID)
    .limit(1)
    .find();
  if (existing.items?.length) {
    await client.items.update(COLLECTION_ID, { _id: SINGLETON_ID, json });
  } else {
    await client.items.insert(COLLECTION_ID, { _id: SINGLETON_ID, json });
  }
}
