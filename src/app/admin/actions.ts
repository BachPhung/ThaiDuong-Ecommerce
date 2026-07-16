"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { purgeCatalogCache } from "@/lib/productCatalog";
import { redirect } from "next/navigation";
import { z } from "zod";
import { productsV3 } from "@wix/stores";
import { wixClientAdmin, WIX_STORES_APP_ID } from "@/lib/wixClientAdmin";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/adminAuth";
import { slugify } from "@/lib/filterUtils";
import type {
  ActionResult,
  AdminProduct,
  BulkActionFailure,
  BulkActionSummary,
  BulkEditInput,
  BulkRowResult,
  CategoryOption,
  ProductFormInput,
  ProductImage,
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

function mapProductImages(p: productsV3.V3Product): ProductImage[] {
  return (p.media?.itemsInfo?.items ?? []).flatMap((item) => {
    // V3 read: media item's resolved image is in `.image` (`.url` is write-only input).
    const raw = item.image ?? item.url;
    return raw ? [{ id: item._id ?? null, url: toStaticUrl(raw) }] : [];
  });
}

function mapProduct(
  p: productsV3.V3Product,
  categoryIds: string[],
  inStockOverride?: boolean
): AdminProduct {
  // V3 read: product-level price ranges (variantsInfo isn't returned by default).
  // actualPriceRange = selling price, compareAtPriceRange = original ("was") price.
  const actual = p.actualPriceRange?.minValue?.amount;
  const compare = p.compareAtPriceRange?.minValue?.amount;
  const mainMedia = p.media?.main ?? p.media?.itemsInfo?.items?.[0];
  const rawImg = mainMedia?.image ?? mainMedia?.url;
  return {
    id: p._id ?? "",
    name: p.name ?? "",
    slug: p.slug ?? "",
    price: compare != null ? Number(compare) : actual != null ? Number(actual) : null,
    discountedPrice: compare != null && actual != null ? Number(actual) : null,
    sku: p.variantsInfo?.variants?.[0]?.sku ?? "",
    brand: p.brand?.name ?? "",
    description: p.plainDescription ?? "",
    visible: p.visible ?? true,
    // Prefer the live inventory-item state (updated synchronously on save);
    // the product-level aggregate lags ~1 minute behind. Missing/unknown
    // availability counts as in stock — only an explicit OUT_OF_STOCK from
    // Wix marks the product as hết hàng.
    inStock:
      inStockOverride ?? p.inventory?.availabilityStatus !== "OUT_OF_STOCK",
    imageUrl: rawImg ? toStaticUrl(rawImg) : null,
    images: mapProductImages(p),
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
  inStock: z.boolean().default(true),
  imageUrls: z.array(z.string().url("URL ảnh không hợp lệ")).default([]),
  keepMedia: z
    .array(z.object({ id: z.string().min(1).nullable(), url: z.string().min(1) }))
    .optional(),
  categoryIds: z.array(z.string().min(1)).default([]),
});

const bulkIdsSchema = z
  .array(z.string().min(1))
  .min(1, "Chưa chọn sản phẩm nào")
  .max(200, "Tối đa 200 sản phẩm mỗi lần");

const bulkEditSchema = z
  .object({
    visible: z.boolean().optional(),
    inStock: z.boolean().optional(),
    addCategoryIds: z.array(z.string().min(1)).optional(),
    removeCategoryIds: z.array(z.string().min(1)).optional(),
    discount: z
      .object({
        type: z.enum(["AMOUNT", "PERCENT", "NONE"]),
        value: z.number().nonnegative("Giá trị giảm không hợp lệ"),
      })
      .optional(),
  })
  .refine(
    (p) =>
      p.visible !== undefined ||
      p.inStock !== undefined ||
      p.addCategoryIds?.length ||
      p.removeCategoryIds?.length ||
      p.discount,
    { message: "Chưa chọn thay đổi nào để áp dụng" }
  );

/** Selling price + optional original ("was") price derived from discount. */
function computePrices(
  price: number,
  discountType?: "AMOUNT" | "PERCENT" | "",
  discountValue?: number
): { actual: number; compareAt: number | null } {
  if (discountType && discountValue && discountValue > 0) {
    const actual =
      discountType === "PERCENT"
        ? Math.max(0, Math.round(price * (1 - discountValue / 100)))
        : Math.max(0, price - discountValue);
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
  const { actual, compareAt } = computePrices(
    input.price,
    input.discountType,
    input.discountValue
  );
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

/**
 * Mark every inventory item of the product as còn hàng / hết hàng using Wix's
 * untracked "inStock" mode — the admin never has to enter a quantity.
 *
 * Reconciles against the product's CURRENT variants: products created through
 * this admin have no inventory items at first (Wix then reports them as
 * OUT_OF_STOCK) so missing items are created per variant, existing items are
 * updated only when their state differs, and items pointing at replaced
 * variants are ignored.
 */
async function applyStockStatus(
  client: ReturnType<typeof wixClientAdmin>,
  productId: string,
  inStock: boolean
): Promise<void> {
  const [product, invRes] = await Promise.all([
    client.productsV3.getProduct(productId),
    client.inventoryItemsV3
      .queryInventoryItems()
      .eq("productId", productId)
      .find(),
  ]);
  const variantIds = (product.variantsInfo?.variants ?? [])
    .map((v) => v._id)
    .filter((id): id is string => Boolean(id));
  const itemByVariant = new Map(
    (invRes.items ?? [])
      .filter((item) => item.variantId)
      .map((item) => [item.variantId, item])
  );

  for (const variantId of variantIds) {
    const item = itemByVariant.get(variantId);
    if (!item) {
      await client.inventoryItemsV3.createInventoryItem({
        productId,
        variantId,
        inStock,
      });
      continue;
    }
    if (!item._id || item.revision == null) continue;
    const alreadyCorrect = item.trackQuantity === false && item.inStock === inStock;
    if (alreadyCorrect) continue;
    await client.inventoryItemsV3.updateInventoryItem(item._id, {
      _id: item._id,
      revision: item.revision,
      inStock,
    });
  }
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

async function revalidateStorefront(): Promise<void> {
  // Purge the edge-cached catalogue snapshot (see src/lib/productCatalog.ts) so
  // admin edits show up without waiting for the 24h TTL.
  await purgeCatalogCache();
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

// Wix V3 queries return at most 100 items per page (cursor paging). Draining
// every page is required or the admin silently shows only the first 100.
interface CursorPage<T> {
  items: T[];
  hasNext: () => boolean;
  next: () => Promise<CursorPage<T>>;
}

/** Walk a Wix cursor query to completion, collecting items from every page. */
async function drainCursor<T>(first: CursorPage<T>): Promise<T[]> {
  const all = [...first.items];
  let page = first;
  while (page.hasNext()) {
    page = await page.next();
    all.push(...page.items);
  }
  return all;
}

export async function listProductsAction(): Promise<
  ActionResult<AdminProduct[]>
> {
  try {
    await requireAdmin();
    const client = wixClientAdmin();

    const [productsFirst, inventoryFirst] = await Promise.all([
      client.productsV3
        .queryProducts({
          fields: [
            "MEDIA_ITEMS_INFO",
            "DIRECT_CATEGORIES_INFO",
            "PLAIN_DESCRIPTION",
          ],
        })
        .limit(100)
        .find(),
      // Inventory items are the synchronous source of truth for còn/hết hàng;
      // the product-level aggregate can lag ~1 minute after a save.
      client.inventoryItemsV3.queryInventoryItems().limit(100).find(),
    ]);

    // Drain all pages so the list isn't capped at 100 products / inventory rows.
    const [items, inventory] = await Promise.all([
      drainCursor(productsFirst),
      drainCursor(inventoryFirst),
    ]);

    const inStockByProduct = new Map<string, boolean>();
    for (const inv of inventory) {
      if (!inv.productId || inv.inStock == null) continue;
      const current = inStockByProduct.get(inv.productId) ?? true;
      inStockByProduct.set(inv.productId, current && inv.inStock);
    }

    const data = items.map((p) =>
      mapProduct(
        p,
        (p.directCategoriesInfo?.categories ?? [])
          .map((c) => c._id ?? "")
          .filter(Boolean),
        p._id ? inStockByProduct.get(p._id) : undefined
      )
    );
    return { success: true, data };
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

  // Normalize Wix's auto-generated (Vietnamese, diacritic) slug to ASCII so the
  // product detail page can use the fast .eq(slug) lookup. Wix already ensured
  // uniqueness (e.g. a trailing "-2"), and slugify preserves that suffix.
  const asciiSlug = slugify(created.slug ?? "");
  if (asciiSlug && created.slug !== asciiSlug && created.revision != null) {
    await client.productsV3.updateProduct(
      productId,
      // Boundary cast: slug+revision -> Wix UpdateProduct param.
      { slug: asciiSlug, revision: created.revision } as Parameters<
        typeof client.productsV3.updateProduct
      >[1]
    );
  }

  // Without this, freshly created products have no inventory item and Wix
  // reports them as OUT_OF_STOCK — so always materialize the stock status.
  await applyStockStatus(client, productId, input.inStock ?? true);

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
    await revalidateStorefront();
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

    const existing = await client.productsV3.getProduct(id, {
      fields: ["MEDIA_ITEMS_INFO", "DIRECT_CATEGORIES_INFO"],
    });
    const core = buildV3Core(parsed);
    // Keep the variant's identity: without its id Wix REPLACES the variant
    // with a new one, orphaning the inventory item that tracks stock status.
    const existingVariantId = existing.variantsInfo?.variants?.[0]?._id;
    if (existingVariantId && core.variantsInfo?.variants?.[0]) {
      core.variantsInfo = {
        variants: [
          { ...core.variantsInfo.variants[0], _id: existingVariantId },
        ],
      };
    }
    // Media (V3 sets the full gallery inline). When the form sends keepMedia,
    // kept existing items + new uploads become the entire gallery — items the
    // admin removed are simply absent. Without keepMedia, append new URLs to
    // the existing media (legacy behavior).
    if (parsed.keepMedia) {
      const kept = parsed.keepMedia.map((m) =>
        m.id ? { _id: m.id } : { url: m.url }
      );
      core.media = {
        itemsInfo: {
          items: [...kept, ...parsed.imageUrls.map((url) => ({ url }))],
        },
      };
    } else if (parsed.imageUrls.length) {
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

    await applyStockStatus(client, id, parsed.inStock);

    const currentCats = (existing.directCategoriesInfo?.categories ?? [])
      .map((c) => c._id ?? "")
      .filter(Boolean);
    await assignCategories(client, id, parsed.categoryIds, currentCats);

    await revalidateStorefront();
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
    await revalidateStorefront();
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

    await revalidateStorefront();
    return { success: true, data: results };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

// ---------------------------------------------------------------------------
// Bulk actions (delete / edit selected products)
// ---------------------------------------------------------------------------

export async function bulkDeleteProductsAction(
  ids: string[]
): Promise<ActionResult<BulkActionSummary>> {
  try {
    await requireAdmin();
    const parsedIds = bulkIdsSchema.parse(ids);
    const client = wixClientAdmin();
    const failures: BulkActionFailure[] = [];

    const CHUNK = 100; // Wix bulkDeleteProducts caps at 100 ids per call.
    for (let i = 0; i < parsedIds.length; i += CHUNK) {
      const chunk = parsedIds.slice(i, i + CHUNK);
      const res = await client.productsV3.bulkDeleteProducts(chunk);
      for (const result of res.results ?? []) {
        const meta = result.itemMetadata;
        if (!meta || meta.success) continue;
        const failedId =
          meta.originalIndex != null ? chunk[meta.originalIndex] : undefined;
        failures.push({
          id: failedId ?? meta._id ?? "",
          error: meta.error?.description ?? "Không xoá được sản phẩm",
        });
      }
    }

    await revalidateStorefront();
    return {
      success: true,
      data: {
        total: parsedIds.length,
        succeeded: parsedIds.length - failures.length,
        failures,
      },
    };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

/** Apply one bulk-edit patch to a single product. Throws on failure. */
async function editOneProduct(
  client: ReturnType<typeof wixClientAdmin>,
  id: string,
  patch: BulkEditInput
): Promise<void> {
  if (patch.visible !== undefined || patch.discount) {
    const existing = await client.productsV3.getProduct(id);
    const payload: productsV3.V3Product = {};
    if (patch.visible !== undefined) payload.visible = patch.visible;

    if (patch.discount) {
      const baseRaw =
        existing.compareAtPriceRange?.minValue?.amount ??
        existing.actualPriceRange?.minValue?.amount;
      if (baseRaw == null) throw new Error("Sản phẩm chưa có giá");
      const { actual, compareAt } = computePrices(
        Number(baseRaw),
        patch.discount.type === "NONE" ? "" : patch.discount.type,
        patch.discount.value
      );
      const variant = existing.variantsInfo?.variants?.[0];
      payload.variantsInfo = {
        variants: [
          {
            // Same variant-identity rule as updateProductAction: no id would
            // make Wix replace the variant and orphan its inventory item.
            ...(variant?._id ? { _id: variant._id } : {}),
            choices: [],
            visible: patch.visible ?? variant?.visible ?? existing.visible ?? true,
            ...(variant?.sku ? { sku: variant.sku } : {}),
            price: {
              actualPrice: { amount: String(actual) },
              ...(compareAt != null
                ? { compareAtPrice: { amount: String(compareAt) } }
                : {}),
            },
          },
        ],
      };
    }

    await client.productsV3.updateProduct(
      id,
      // Boundary cast: partial V3Product(+revision) -> Wix UpdateProduct param.
      { ...payload, revision: existing.revision } as Parameters<
        typeof client.productsV3.updateProduct
      >[1]
    );
  }

  if (patch.inStock !== undefined) {
    await applyStockStatus(client, id, patch.inStock);
  }

  if (patch.addCategoryIds?.length) {
    await client.categories.bulkAddItemToCategories(itemRef(id), {
      categoryIds: patch.addCategoryIds,
      treeReference: TREE_REFERENCE,
    });
  }
  if (patch.removeCategoryIds?.length) {
    await client.categories.bulkRemoveItemFromCategories(itemRef(id), {
      categoryIds: patch.removeCategoryIds,
      treeReference: TREE_REFERENCE,
    });
  }
}

export async function bulkEditProductsAction(
  ids: string[],
  patch: BulkEditInput
): Promise<ActionResult<BulkActionSummary>> {
  try {
    await requireAdmin();
    const parsedIds = bulkIdsSchema.parse(ids);
    const parsedPatch = bulkEditSchema.parse(patch);
    const client = wixClientAdmin();
    const failures: BulkActionFailure[] = [];

    const CHUNK = 4;
    for (let i = 0; i < parsedIds.length; i += CHUNK) {
      const chunk = parsedIds.slice(i, i + CHUNK);
      await Promise.all(
        chunk.map(async (id) => {
          try {
            await editOneProduct(client, id, parsedPatch);
          } catch (e) {
            failures.push({ id, error: (e as Error).message });
          }
        })
      );
    }

    await revalidateStorefront();
    return {
      success: true,
      data: {
        total: parsedIds.length,
        succeeded: parsedIds.length - failures.length,
        failures,
      },
    };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

// ---------------------------------------------------------------------------
// Image upload (Wix Media REST) + logout
// ---------------------------------------------------------------------------

/**
 * FormData file entries can arrive as a File/Blob from a different JS realm
 * than the server's globals (Next dev/edge polyfills), where `instanceof File`
 * is false for a perfectly valid upload — duck-type the shape instead.
 */
function isUploadedFile(
  value: unknown
): value is Blob & { name?: unknown; type?: string } {
  if (typeof value !== "object" || value === null) return false;
  const blob = value as Partial<Blob>;
  return (
    typeof blob.arrayBuffer === "function" && typeof blob.size === "number"
  );
}

export async function uploadImageAction(
  formData: FormData
): Promise<ActionResult<{ url: string }>> {
  try {
    await requireAdmin();
    const file = formData.get("file");
    if (!isUploadedFile(file) || file.size === 0) {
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
    const fileName =
      typeof file.name === "string" && file.name ? file.name : "upload.jpg";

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
