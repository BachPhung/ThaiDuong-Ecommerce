"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { products } from "@wix/stores";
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

function mapProduct(p: products.Product, categoryIds: string[]): AdminProduct {
  return {
    id: p._id ?? "",
    name: p.name ?? "",
    slug: p.slug ?? "",
    price: p.price?.price ?? null,
    discountedPrice: p.price?.discountedPrice ?? null,
    sku: p.sku ?? "",
    brand: p.brand ?? "",
    description: p.description ?? "",
    visible: p.visible ?? true,
    imageUrl: p.media?.mainMedia?.image?.url ?? null,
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

/**
 * Build the Wix product payload from validated form input. Typed as
 * `products.Product` so field names/types are compiler-checked here. The call
 * sites add one isolated cast to Wix's stricter generated create/update param
 * type (which demands compile-time non-null paths a dynamic object can't express).
 */
function buildProductPayload(input: ProductFormInput): products.Product {
  const payload: products.Product = {
    name: input.name,
    productType: "physical",
    visible: input.visible,
    priceData: { price: input.price },
    costAndProfitData: { itemCost: 0 },
  };
  if (input.sku) payload.sku = input.sku;
  if (input.brand) payload.brand = input.brand;
  if (input.description) payload.description = input.description;
  if (input.discountType && input.discountValue && input.discountValue > 0) {
    payload.discount = { type: input.discountType, value: input.discountValue };
  }
  return payload;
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

export async function listProductsAction(
  query?: string
): Promise<ActionResult<AdminProduct[]>> {
  try {
    await requireAdmin();
    const client = wixClientAdmin();

    let builder = client.products.queryProducts();
    if (query?.trim()) builder = builder.startsWith("name", query.trim());
    const res = await builder.limit(100).find();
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
  const created = await client.products.createProduct(
    // Boundary cast: payload is a validated products.Product; Wix's generated
    // param type only adds non-null-path constraints we satisfy at runtime.
    buildProductPayload(input) as Parameters<
      typeof client.products.createProduct
    >[0]
  );
  const productId = created.product?._id;
  if (!productId) throw new Error("Tạo sản phẩm thất bại (thiếu id)");

  if (input.imageUrls.length) {
    await client.products.addProductMedia(
      productId,
      input.imageUrls.map((url) => ({ url }))
    );
  }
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

    await client.products.updateProduct(
      id,
      // Boundary cast: validated products.Product -> Wix UpdateProduct param.
      buildProductPayload(parsed) as Parameters<
        typeof client.products.updateProduct
      >[1]
    );

    if (parsed.imageUrls.length) {
      await client.products.addProductMedia(
        id,
        parsed.imageUrls.map((url) => ({ url }))
      );
    }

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
    await client.products.deleteProduct(id);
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
