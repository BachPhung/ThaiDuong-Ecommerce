import "server-only";
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { inventoryItemsV3, productsV3 } from "@wix/stores";
import { categories } from "@wix/categories";
import { items, collections } from "@wix/data";

/**
 * Server-only Wix client with elevated (admin) permissions via an API key.
 * Used exclusively by admin server actions to create/update products and
 * assign categories. NEVER import this from a client component or edge module.
 */
export const wixClientAdmin = () => {
  const apiKey = process.env.WIX_API_KEY;
  const siteId = process.env.WIX_SITE_ID;

  if (!apiKey || !siteId) {
    throw new Error(
      "Thiếu cấu hình Wix admin: cần WIX_API_KEY và WIX_SITE_ID trong .env.local"
    );
  }

  return createClient({
    modules: { productsV3, inventoryItemsV3, categories, items, collections },
    auth: ApiKeyStrategy({ apiKey, siteId }),
  });
};

/**
 * Fixed Wix Stores app id used as the `appId` in category ItemReference calls.
 * This is a Wix platform constant; verified at runtime against existing
 * category items (see resolveStoresAppId in admin actions).
 */
export const WIX_STORES_APP_ID = "215238eb-22a5-4c36-9e7b-e7c08025e04e";
