import CustomizeProducts from "@/components/CustomizeProducts";
import ProductImages from "@/components/ProductImages";
import Price from "@/components/ui/Price";
import { wixClientServer } from "@/lib/wixClientServer";
import { applyFlashSaleOverlay, getActiveDiscountMap } from "@/lib/flashSaleOverlay";
import { notFound, permanentRedirect } from "next/navigation";
import { slugify } from "@/lib/filterUtils";
import sanitizeHtml from "@/lib/sanitizeHtml";

export const runtime = "edge";

type WixClient = Awaited<ReturnType<typeof wixClientServer>>;

/**
 * Look up a single product by slug. Wix's `.eq("slug", …)` crashes on
 * non-ASCII (Vietnamese) slugs, so ASCII slugs take the fast single-item
 * query (~400ms) while non-ASCII slugs fall back to listing + JS filter.
 */
async function findProductBySlug(client: WixClient, slug: string) {
  if (/^[\x00-\x7F]*$/.test(slug)) {
    try {
      const res = await client.products
        .queryProducts()
        .eq("slug", slug)
        .limit(1)
        .find();
      if (res.items[0]) return res.items[0];
    } catch {
      // Fall back to the list-and-filter path below.
    }
  }
  const all = await client.products.queryProducts().limit(100).find();
  return all.items.find((p) => p.slug === slug) ?? null;
}

const SinglePage = async ({ params }: { params: { slug: string } }) => {
  const wixClient = await wixClientServer();
  const slug = decodeURIComponent(params.slug);

  // All product slugs are normalized to ASCII (see admin create + the slug
  // migration). Any legacy/diacritic URL is 301-redirected to its ASCII form
  // so old links keep working and the page always hits the fast .eq(slug) path.
  // slugify is idempotent, so ASCII slugs pass through without redirecting.
  const canonicalSlug = slugify(slug);
  if (canonicalSlug && canonicalSlug !== slug) {
    permanentRedirect(`/${canonicalSlug}`);
  }

  // Fetch the product and warm the flash-sale discount map in parallel — the
  // map doesn't depend on the product, so overlapping the two Wix round-trips
  // shaves sequential latency. getActiveDiscountMap is request-cached, so
  // applyFlashSaleOverlay below reuses this result without a second fetch.
  const [product] = await Promise.all([
    findProductBySlug(wixClient, slug),
    getActiveDiscountMap(),
  ]);

  if (!product) {
    return notFound();
  }

  // Overlay any active flash-sale price onto the product before display.
  const [pricedProduct] = await applyFlashSaleOverlay([product]);

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="px-4 md:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 lg:py-12">
        <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8">
          {/* IMG */}
          <div className="w-full lg:w-[60%] xl:w-[65%] lg:sticky top-32 h-max bg-white rounded-2xl border border-stone-200 shadow-sm p-4 md:p-6">
            <ProductImages
              items={product.media?.items}
              productName={product.name || "Sản phẩm"}
            />
          </div>

          {/* TEXTS */}
          <div className="w-full lg:w-[40%] xl:w-[35%] flex flex-col gap-6 bg-white rounded-2xl border border-stone-200 shadow-sm p-6 md:p-8">
            <div>
              <h1 className="text-3xl lg:text-4xl font-serif text-gray-900 mb-3">
                {product.name}
              </h1>
              {product.description && (
                <div
                  className="text-gray-600 leading-relaxed prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(product.description),
                  }}
                />
              )}
            </div>

            <div className="h-px bg-gradient-to-r from-primary/30 via-primary/10 to-transparent" />

            {/* Price */}
            <div className="bg-stone-50 rounded-xl p-5 border border-stone-100">
              <Price
                price={pricedProduct.price?.price}
                discountedPrice={pricedProduct.price?.discountedPrice}
                size="lg"
                showDiscountBadge
              />
            </div>

            <div className="h-px bg-gradient-to-r from-primary/30 via-primary/10 to-transparent" />

            {/* Product Options */}
            {product.variants && product.productOptions && (
              <>
                <CustomizeProducts
                  productId={product._id!}
                  variants={product.variants}
                  productOptions={product.productOptions}
                />
                <div className="h-px bg-gradient-to-r from-primary/30 via-primary/10 to-transparent" />
              </>
            )}

            {/* Additional Info Sections */}
            {product.additionalInfoSections &&
              product.additionalInfoSections.length > 0 && (
                <div className="space-y-6">
                  {product.additionalInfoSections.map((section: any) => (
                    <div key={section.title}>
                      <h4 className="font-medium text-gray-800 mb-2">
                        {section.title}
                      </h4>
                      <div
                        className="text-gray-600 text-sm leading-relaxed prose prose-sm max-w-none"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeHtml(section.description || ""),
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SinglePage;
