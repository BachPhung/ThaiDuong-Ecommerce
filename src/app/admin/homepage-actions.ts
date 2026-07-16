"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/adminAuth";
import { homepageConfigSchema, type HomepageConfig } from "@/lib/homepageRails";
import { saveHomepageConfig } from "@/lib/homepageConfigRepo";
import { purgeCache } from "@/lib/productCatalog";
import { HOMEPAGE_CONFIG_CACHE_KEY } from "@/lib/homepageData";
import type { ActionResult } from "./types";

async function requireAdmin(): Promise<void> {
  const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
  if (!(await verifySessionToken(token))) {
    throw new Error("Phiên đăng nhập admin không hợp lệ");
  }
}

/** Persist the whole homepage rail config and refresh the storefront cache. */
export async function saveHomepageConfigAction(
  input: HomepageConfig
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = homepageConfigSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Cấu hình không hợp lệ" };
    }
    // Rails must each have a title and a collection.
    const invalid = parsed.data.rails.find(
      (r) => !r.title.trim() || !r.collectionSlug.trim()
    );
    if (invalid) {
      return {
        success: false,
        error: `Khối "${invalid.title || invalid.id}" cần có tiêu đề và danh mục`,
      };
    }
    await saveHomepageConfig(parsed.data);
    await purgeCache([HOMEPAGE_CONFIG_CACHE_KEY]);
    revalidatePath("/");
    return { success: true, data: undefined };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}
