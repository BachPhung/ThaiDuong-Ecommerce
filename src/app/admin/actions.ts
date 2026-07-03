"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { productsV3 } from "@wix/stores";
import { wixClientAdmin, WIX_STORES_APP_ID } from "@/lib/wixClientAdmin";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/adminAuth";
import type {
  ActionResult,
  AdminProduct,
  BulkRowResult,
  CategoryOption,
  ProductFormInput,
} from "./types";

const TREE_REFERENCE = { appNamespace: "@wix/stores" } as const;

async function requireAdmin(): Promise<void> {
  const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
  if (!(await verifySessionToken(token))) {
    throw new Error("Phiên đăng nhập admin không hợp lệ");
  }
}

function itemRef(productId: string) {
  return { appId: WIX_STORES_APP_ID, catalogItemId: productId };
}

function toStaticUrl(url: string): string {
  if (url.startsWith("wix:image://")) {
    const match = url.match(/wix:image:\/\/v1\/([^/]+)/);
    if (match?.[1]) return `https://static.wixstatic.com/media/${match[1]}`;
  }
  return url;
}

function mapProduct(
  p: productsV3.V3Product,
  categoryIds: string[]
): AdminProduct {
  const variant = p.variantsInfo?.variants?.[0];
  const actual = variant?.price?.actualPrice?.amount;
  const compare = variant?.price?.compareAtPrice?.amount;
  // V3: actualPrice = selling price, compareAtPrice = original ("was") price.
  return {
    id: p._id ?? "",
    name: p.name ?? "",
    slug: p.slug ?? "",
    price: compare != null ? Number(compare) : actual != null ? Number(actual) : null,
    discountedPrice: compare != null && actual != null ? Number(actual) : null,
    sku: variant?.sku ?? "",
    brand: p.brand?.name ?? "",
    description: p.plainDescription ?? "",
    visible: p.visible ?? true,
    imageUrl:
      p.media?.main?.url ?? p.media?.itemsInfo?.items?.[0]?.url ?? null,
    categoryIds,
  };
}

const productSchema = z.object({
  name: z.string().trim().min(1, "Tên sản phẩm bắt buộc").max(80),
  price: z.number().nonnegative("Giá không hợp lệ"),
  discountType: z.enum(["AMOUNT", "PERCENT", ""]).optional(),
  discountValue: z.number().nonnegative().optional(),
  sku: z.string().trim().max(80).optional(),
  brand: z.string().trim().max(80).optional(),
  description: z.string().max(8000).optional(),
  visible: z.boolean(),
  imageUrls: z.array(z.string().url("URL ảnh không hợp lệ")).default([]),
  categoryIds: z.array(z.string().min(1)).default([]),
});

/** Selling price + optional original ("was") price derived from discount. */
function computePrices(input: ProductFormInput): {
  actual: number;
  compareAt: number | null;
} {
  const price = input.price;
  if (input.discountType && input.discountValue && input.discountValue > 0) {
    const actual =
      input.discountType === "PERCENT"
        ? Math.max(0, Math.round(price * (1 - input.discountValue / 100)))
        : Math.max(0, price - input.discountValue);
    return { actual, compareAt: price };
  }
  return { actual: price, compareAt: null };
}

/**
 * Build the Catalog V3 product core (no media). Typed as productsV3.V3Product
 * so fields are compiler-checked; call sites add one isolated boundary cast to
 * Wix's stricter generated create/update param type.
 */
function buildV3Core(input: ProductFormInput): productsV3.V3Product {
  const { actual, compareAt } = computePrices(input);
  const payload: productsV3.V3Product = {
    name: input.name,
    productType: "PHYSICAL",
    visible: input.visible,
    physicalProperties: {},
    variantsInfo: {
      variants: [
        {
          choices: [],
          visible: input.visible,
          ...(input.sku ? { sku: input.sku } : {}),
          price: {
            actualPrice: { amount: String(actual) },
            ...(compareAt != null
              ? { compareAtPrice: { amount: String(compareAt) } }
              : {}),
          },
        },
      ],
    },
  };
  if (input.brand) payload.brand = { name: input.brand };
  if (input.description) payload.plainDescription = input.description;
  return payload;
}

/** Media items payload for new image URLs (V3 sets media inline on the product). */
function mediaFromUrls(urls: string[]): productsV3.Media {
  return { itemsInfo: { items: urls.map((url) => ({ url })) } };
}

async function assignCategories(
  client: ReturnType<typeof wixClientAdmin>,
  productId: string,
  desired: string[],
  current: string[]
): Promise<void> {
  const toAdd = desired.filter((id) => !current.includes(id));
  const toRemove = current.filter((id) => !desired.includes(id));
  if (toAdd.length) {
    await client.categories.bulkAddItemToCategories(itemRef(productId), {
      categoryIds: toAdd,
      treeReference: TREE_REFERENCE,
    });
  }
  if (toRemove.length) {
    await client.categories.bulkRemoveItemFromCategories(itemRef(productId), {
      categoryIds: toRemove,
      treeReference: TREE_REFERENCE,
    });
  }
}

function revalidateStorefront(): void {
  revalidatePath("/list");
  revalidatePath("/");
}

// ---------------------------------------------------------------------------
// Read actions
// ---------------------------------------------------------------------------

export async function listCategoriesAction(): Promise<
  ActionResult<CategoryOption[]>
> {
  try {
    await requireAdmin();
    const client = wixClientAdmin();
    const res = await client.categories.searchCategories(
      {},
      { treeReference: TREE_REFERENCE }
    );
    const data = (res.categories ?? []).map((c) => ({
      id: c._id ?? "",
      name: c.name ?? "",
      slug: c.slug ?? "",
    }));
    return { success: true, data };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

export async function listProductsAction(): Promise<
  ActionResult<AdminProduct[]>
> {
  try {
    await requireAdmin();
    const client = wixClientAdmin();

    const res = await client.productsV3
      .queryProducts({ fields: ["MEDIA_ITEMS_INFO"] })
      .limit(100)
      .find();
    const items = res.items ?? [];

    // Batch-resolve category membership for all products.
    const categoryMap = new Map<string, string[]>();
    if (items.length) {
      try {
        const refs = items.map((p) => itemRef(p._id ?? ""));
        const catRes = await client.categories.listCategoriesForItems(refs, {
          treeReference: TREE_REFERENCE,
        });
        for (const entry of catRes.categoriesForItems ?? []) {
          if (entry.item?.catalogItemId) {
            categoryMap.set(
              entry.item.catalogItemId,
              entry.directCategoryIds ?? []
            );
          }
        }
      } catch {
        // Category lookup is best-effort; products still list without labels.
      }
    }

    const data = items.map((p) =>
      mapProduct(p, categoryMap.get(p._id ?? "") ?? [])
    );
    return { success: true, data };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

export async function getProductCategoriesAction(
  productId: string
): Promise<ActionResult<string[]>> {
  try {
    await requireAdmin();
    const client = wixClientAdmin();
    const res = await client.categories.listCategoriesForItem(
      itemRef(productId),
      { treeReference: TREE_REFERENCE }
    );
    return { success: true, data: res.directCategoryIds ?? [] };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

// ---------------------------------------------------------------------------
// Write actions
// ---------------------------------------------------------------------------

async function createOneProduct(
  client: ReturnType<typeof wixClientAdmin>,
  input: ProductFormInput
): Promise<string> {
  const core = buildV3Core(input);
  if (input.imageUrls.length) core.media = mediaFromUrls(input.imageUrls);
  // Boundary cast: validated V3Product -> Wix's stricter create param type.
  const created = await client.productsV3.createProduct(
    core as Parameters<typeof client.productsV3.createProduct>[0]
  );
  const productId = created._id;
  if (!productId) throw new Error("Tạo sản phẩm thất bại (thiếu id)");

  if (input.categoryIds.length) {
    await assignCategories(client, productId, input.categoryIds, []);
  }
  return productId;
}

export async function createProductAction(
  input: ProductFormInput
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    const parsed = productSchema.parse(input);
    const client = wixClientAdmin();
    const id = await createOneProduct(client, parsed);
    revalidateStorefront();
    return { success: true, data: { id } };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

export async function updateProductAction(
  id: string,
  input: ProductFormInput
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    const parsed = productSchema.parse(input);
    const client = wixClientAdmin();

    const existing = await client.productsV3.getProduct(id);
    const core = buildV3Core(parsed);
    // Append new image URLs to existing media (V3 sets media inline).
    if (parsed.imageUrls.length) {
      const prevItems = (existing.media?.itemsInfo?.items ?? [])
        .map((it) => (it._id ? { _id: it._id } : it.url ? { url: it.url } : null))
        .filter((x): x is { _id: string } | { url: string } => x !== null);
      core.media = {
        itemsInfo: {
          items: [...prevItems, ...parsed.imageUrls.map((url) => ({ url }))],
        },
      };
    }
    await client.productsV3.updateProduct(
      id,
      // Boundary cast: validated V3Product(+revision) -> Wix UpdateProduct param.
      { ...core, revision: existing.revision } as Parameters<
        typeof client.productsV3.updateProduct
      >[1]
    );

    const currentRes = await client.categories.listCategoriesForItem(
      itemRef(id),
      { treeReference: TREE_REFERENCE }
    );
    await assignCategories(
      client,
      id,
      parsed.categoryIds,
      currentRes.directCategoryIds ?? []
    );

    revalidateStorefront();
    return { success: true, data: { id } };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

export async function deleteProductAction(
  id: string
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const client = wixClientAdmin();
    await client.productsV3.deleteProduct(id);
    revalidateStorefront();
    return { success: true, data: undefined };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

export async function bulkCreateProductsAction(
  rows: ProductFormInput[]
): Promise<ActionResult<BulkRowResult[]>> {
  try {
    await requireAdmin();
    const client = wixClientAdmin();
    const results: BulkRowResult[] = [];

    const CHUNK = 4;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK);
      const settled = await Promise.all(
        chunk.map(async (row): Promise<BulkRowResult> => {
          try {
            const parsed = productSchema.parse(row);
            await createOneProduct(client, parsed);
            return { name: parsed.name, success: true };
          } catch (e) {
            return {
              name: row.name || "(không tên)",
              success: false,
              error: (e as Error).message,
            };
          }
        })
      );
      results.push(...settled);
    }

    revalidateStorefront();
    return { success: true, data: results };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

// ---------------------------------------------------------------------------
// Image upload (Wix Media REST) + logout
// ---------------------------------------------------------------------------

export async function uploadImageAction(
  formData: FormData
): Promise<ActionResult<{ url: string }>> {
  try {
    await requireAdmin();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return { success: false, error: "Không có file" };
    }
    const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
    if (file.size > MAX_BYTES) {
      return { success: false, error: "File quá lớn (tối đa 10 MB)" };
    }

    const apiKey = process.env.WIX_API_KEY;
    const siteId = process.env.WIX_SITE_ID;
    if (!apiKey || !siteId) {
      return { success: false, error: "Thiếu WIX_API_KEY / WIX_SITE_ID" };
    }

    const mimeType = file.type || "image/jpeg";
    const fileName = file.name || "upload.jpg";

    const genRes = await fetch(
      "https://www.wixapis.com/site-media/v1/files/generate-upload-url",
      {
        method: "POST",
        headers: {
          Authorization: apiKey,
          "Content-Type": "application/json",
          "wix-site-id": siteId,
        },
        body: JSON.stringify({ mimeType, fileName }),
      }
    );
    if (!genRes.ok) {
      return {
        success: false,
        error: `Không tạo được upload URL (${genRes.status})`,
      };
    }
    const gen = z
      .object({ uploadUrl: z.string().min(1) })
      .safeParse(await genRes.json());
    if (!gen.success) {
      return { success: false, error: "Phản hồi upload URL không hợp lệ" };
    }

    const bytes = await file.arrayBuffer();
    const putRes = await fetch(
      `${gen.data.uploadUrl}?filename=${encodeURIComponent(fileName)}`,
      { method: "PUT", headers: { "Content-Type": mimeType }, body: bytes }
    );
    if (!putRes.ok) {
      return { success: false, error: `Upload thất bại (${putRes.status})` };
    }

    const uploaded = z
      .object({
        file: z
          .object({
            url: z.string().optional(),
            media: z
              .object({
                image: z.object({ url: z.string().optional() }).optional(),
              })
              .optional(),
          })
          .optional(),
      })
      .safeParse(await putRes.json());
    const rawUrl = uploaded.success
      ? uploaded.data.file?.url ?? uploaded.data.file?.media?.image?.url ?? ""
      : "";
    if (!rawUrl) {
      return { success: false, error: "Không lấy được URL ảnh sau upload" };
    }

    return { success: true, data: { url: toStaticUrl(rawUrl) } };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

export async function logoutAction(): Promise<void> {
  cookies().delete(ADMIN_COOKIE_NAME);
  redirect("/admin/login");
}
