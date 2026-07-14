import { NextResponse } from "next/server";
import { products } from "@wix/stores";
import { wixClientServer } from "@/lib/wixClientServer";
import { applyFlashSaleOverlay } from "@/lib/flashSaleOverlay";
import { fetchAllProducts } from "@/lib/fetchAllProducts";
import type { SearchSuggestion } from "@/lib/searchText";

export const runtime = "edge";

function toSuggestion(product: products.Product): SearchSuggestion {
  return {
    id: product._id || "",
    name: product.name || "",
    slug: product.slug || "",
    imageUrl: product.media?.mainMedia?.image?.url || null,
    price: product.price?.price ?? null,
    discountedPrice: product.price?.discountedPrice ?? null,
  };
}

/**
 * Full lightweight product index for the search-preview dropdown. Fetched
 * ONCE per visitor (on first focus of the search box) and filtered client-side
 * so each keystroke costs zero network round-trips. Cached by the browser so
 * repeat opens within a couple of minutes are instant.
 *
 * Assumes a store-sized catalog (hundreds of SKUs → tens of KB of JSON). If
 * the catalog ever grows to thousands, ship only id/name/slug here and fetch
 * image/price lazily for the visible suggestions instead.
 */
export async function GET() {
  try {
    const wixClient = await wixClientServer();
    const allProducts = await fetchAllProducts(
      wixClient.products.queryProducts()
    );
    const withSalePrices = await applyFlashSaleOverlay(allProducts);

    return NextResponse.json(
      { success: true, data: withSalePrices.map(toSuggestion), error: null },
      {
        headers: {
          "Cache-Control": "public, max-age=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    console.error("[search-index] không tải được danh mục sản phẩm:", error);
    return NextResponse.json(
      { success: false, data: null, error: "Không thể tải dữ liệu tìm kiếm" },
      { status: 500 }
    );
  }
}
