import { cache } from "react";
import type { Metadata } from "next";
import { IoCall, IoCheckmark, IoChatbubbleEllipsesOutline } from "react-icons/io5";
import CustomizeProducts from "@/components/CustomizeProducts";
import ProductImages from "@/components/ProductImages";
import Price from "@/components/ui/Price";
import { wixClientServer } from "@/lib/wixClientServer";
import { applyFlashSaleOverlay, getActiveDiscountMap } from "@/lib/flashSaleOverlay";
import { notFound } from "next/navigation";
import sanitizeHtml from "@/lib/sanitizeHtml";
import Breadcrumb, { Crumb } from "@/components/ui/Breadcrumb";
import Container from "@/components/ui/Container";
import { buildCategoryPath, pickProductCategoryId } from "@/lib/categoryPath";
import { BASE_URL } from "@/lib/siteConfig";
import { STORE } from "@/lib/storeInfo";
import { parseProductDescription } from "@/lib/parseProductDescription";

/** Render a lead paragraph with any parenthetical phrase emphasised. */
function renderLead(lead: string) {
  return lead.split(/(\([^)]+\))/g).map((part, i) =>
    part.startsWith("(") && part.endsWith(")") ? (
      <strong key={i} className="font-semibold text-stone-900">
        {part}
      </strong>
    ) : (
      part
    )
  );
}

const TRUST_POINTS = ["Bảo hành chính hãng", "Giao lắp tận nơi", "Xem mẫu tại cửa hàng"];

export const runtime = "edge";

/** Strip HTML to plain text and cap the length (for meta descriptions). */
function toPlainText(html: string, max = 160): string {
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const VND_FORMAT = new Intl.NumberFormat("vi-VN");

/**
 * Wix descriptions are often unformatted spec dumps that read badly in search
 * snippets, so the meta description is composed from clean product facts.
 */
function buildMetaDescription(
  name: string,
  brand: string | undefined,
  price: number | undefined
): string {
  const parts = [
    name,
    brand ? `thương hiệu ${brand}` : null,
    price ? `giá ${VND_FORMAT.format(price)}₫` : null,
  ].filter(Boolean);
  return `${parts.join(", ")}. Xem mẫu thực tế tại cửa hàng Thái Dương, Quốc Oai, Hà Nội — tư vấn miễn phí.`;
}

/**
 * 1200x630 social-preview variant served by the Wix image CDN.
 * Works whether or not the source URL already has a `/v1/…` transform
 * segment: the split keeps everything before it (or the whole URL), and the
 * trailing path segment doubles as the CDN's required display filename.
 */
function toOgImage(src: string): string {
  if (!src.includes("static.wixstatic.com/media/")) return src;
  const base = src.split("/v1/")[0];
  const fileName = base.slice(base.lastIndexOf("/") + 1);
  return `${base}/v1/fit/w_1200,h_630,q_80,enc_auto/${fileName}`;
}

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

/**
 * Request-cached product lookup so generateMetadata and the page render share a
 * single Wix fetch (React cache dedupes identical calls within one request).
 */
const getProduct = cache(async (slug: string) => {
  const wixClient = await wixClientServer();
  return findProductBySlug(wixClient, slug);
});

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const slug = decodeURIComponent(params.slug);
  const product = await getProduct(slug);
  if (!product) return {};

  const url = `${BASE_URL}/${slug}`;
  const price =
    product.price?.discountedPrice ?? product.price?.price ?? undefined;
  const description = buildMetaDescription(
    product.name || "Sản phẩm",
    product.brand || undefined,
    price
  );
  const image = product.media?.mainMedia?.image?.url;

  return {
    title: product.name || "Sản phẩm",
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: "Thái Dương",
      title: product.name || undefined,
      description,
      url,
      images: image
        ? [{ url: toOgImage(image), width: 1200, height: 630 }]
        : undefined,
    },
  };
}

const SinglePage = async ({ params }: { params: { slug: string } }) => {
  const slug = decodeURIComponent(params.slug);
  // Legacy diacritic URLs are 308-redirected to their ASCII slug in middleware
  // (src/middleware.ts) before this renders, so `slug` is always ASCII here.

  // getProduct is request-cached (shared with generateMetadata); warm the
  // flash-sale discount map in parallel to overlap the Wix round-trips.
  const wixClient = await wixClientServer();
  const [product, catRes] = await Promise.all([
    getProduct(slug),
    wixClient.categories.searchCategories(
      {},
      { treeReference: { appNamespace: "@wix/stores" } }
    ),
    getActiveDiscountMap(),
  ]);

  if (!product) {
    return notFound();
  }

  // Breadcrumb: Trang chủ / [category path] / product name.
  const allCategories = catRes.categories || [];
  const categoryPath = buildCategoryPath(
    allCategories,
    pickProductCategoryId(allCategories, product.collectionIds)
  );
  const breadcrumbItems: Crumb[] = [
    { label: "Trang chủ", href: "/" },
    ...categoryPath.map((c) => ({
      label: c.name,
      href: `/list?category=${c.slug}`,
    })),
    { label: product.name || "Sản phẩm" },
  ];

  // Overlay any active flash-sale price onto the product before display.
  const [pricedProduct] = await applyFlashSaleOverlay([product]);

  // Product structured data (JSON-LD) for rich results on Google.
  const displayPrice =
    pricedProduct.price?.discountedPrice ?? pricedProduct.price?.price;
  const images = (product.media?.items ?? [])
    .map((item) => item.image?.url)
    .filter((u): u is string => Boolean(u));
  const isOutOfStock = product.stock?.inventoryStatus === "OUT_OF_STOCK";
  // In-store-only business: available stock maps to InStoreOnly, not InStock.
  const availability = isOutOfStock
    ? "https://schema.org/OutOfStock"
    : "https://schema.org/InStoreOnly";
  const sku = product.sku || product.variants?.[0]?.variant?.sku || undefined;
  // Google flags a missing `description` on Merchant listings, so always emit
  // one: the real Wix description when present, otherwise the same name/brand/
  // price summary used for the <meta> description.
  const wixDescriptionText = product.description
    ? toPlainText(product.description, 5000)
    : "";
  // Markup/whitespace-only Wix descriptions strip to "", so fall back whenever
  // the plain text is empty — not just when the field is absent.
  const jsonLdDescription =
    wixDescriptionText ||
    buildMetaDescription(
      product.name || "Sản phẩm",
      product.brand || undefined,
      displayPrice ?? undefined
    );
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: jsonLdDescription,
    ...(sku ? { sku } : {}),
    ...(images.length ? { image: images } : {}),
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    ...(displayPrice
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "VND",
            price: String(displayPrice),
            availability,
            url: `${BASE_URL}/${slug}`,
            seller: {
              "@type": "Organization",
              "@id": `${BASE_URL}/#store`,
              name: "Thái Dương",
            },
            // Mirrors the published policy: unlimited-window in-store returns
            // (see /chinh-sach/doi-tra).
            hasMerchantReturnPolicy: {
              "@type": "MerchantReturnPolicy",
              applicableCountry: "VN",
              returnPolicyCategory:
                "https://schema.org/MerchantReturnUnlimitedWindow",
              returnMethod: "https://schema.org/ReturnInStore",
              returnFees: "https://schema.org/FreeReturn",
            },
          },
        }
      : {}),
  };

  // Parse the free-text/HTML description into lead + features + specs regions.
  const { lead, features, specs } = parseProductDescription(
    product.description || ""
  );
  const phone = STORE.phones[1];
  const zaloUrl = `https://zalo.me/${phone.tel.replace("+84", "0").replace(/\D/g, "")}`;

  return (
    <div className="min-h-screen bg-stone-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Container className="py-8 lg:py-12">
        <Breadcrumb items={breadcrumbItems} className="mb-6" />
        <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8">
          {/* IMG */}
          <div className="w-full lg:w-[60%] xl:w-[65%] lg:sticky top-32 h-max bg-white rounded-xl border border-stone-200 shadow-sm p-4 md:p-6">
            <ProductImages
              items={product.media?.items}
              productName={product.name || "Sản phẩm"}
            />
          </div>

          {/* INFO COLUMN */}
          <div className="w-full lg:w-[40%] xl:w-[35%] flex flex-col gap-5 bg-white rounded-xl border border-stone-200 shadow-sm p-6 md:p-8">
            {/* Title + meta */}
            <div>
              <h1 className="font-serif text-3xl md:text-4xl font-semibold text-green">
                {product.name}
              </h1>
              {(sku || product.brand) && (
                <p className="mt-2 text-sm text-stone-500">
                  {sku && (
                    <>
                      Mã SP: <span className="text-stone-700">{sku}</span>
                    </>
                  )}
                  {sku && product.brand && " · "}
                  {product.brand && (
                    <>
                      Thương hiệu:{" "}
                      <span className="font-medium text-primary">
                        {product.brand}
                      </span>
                    </>
                  )}
                </p>
              )}
            </div>

            {/* Price block */}
            <div className="rounded-xl border border-primary/20 bg-primary/[0.06] px-5 py-4">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <Price
                  price={pricedProduct.price?.price}
                  discountedPrice={pricedProduct.price?.discountedPrice}
                  size="lg"
                  showDiscountBadge
                />
                {!!pricedProduct.price?.price && !isOutOfStock && (
                  <span className="text-xs text-stone-500">
                    Liên hệ để có giá tốt nhất
                  </span>
                )}
              </div>
              {isOutOfStock && (
                <p className="mt-3 w-max rounded-full bg-red-600 px-3 py-1 text-sm font-semibold text-white">
                  Hết hàng
                </p>
              )}
            </div>

            {/* Lead paragraph */}
            {lead && (
              <p className="text-[15px] leading-relaxed text-stone-700">
                {renderLead(lead)}
              </p>
            )}

            {/* Feature list */}
            {features.length > 0 && (
              <ul className="flex flex-col gap-3">
                {features.map((feature, i) => (
                  <li key={i} className="flex gap-3">
                    <span
                      aria-hidden
                      className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-primary/10"
                    >
                      <IoCheckmark className="text-sm text-primary" />
                    </span>
                    <span className="text-sm leading-normal text-stone-700">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {/* Spec table */}
            {specs.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-stone-200">
                <div className="bg-beige px-4 py-2.5 text-xs font-bold tracking-wider text-primary">
                  THÔNG SỐ KỸ THUẬT
                </div>
                {specs.map((spec, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-[110px_1fr] border-t border-stone-200 sm:grid-cols-[150px_1fr]"
                  >
                    <div className="bg-stone-50 px-4 py-2.5 text-sm text-stone-500">
                      {spec.label}
                    </div>
                    <div className="px-4 py-2.5 text-sm font-medium text-stone-800">
                      {spec.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Product options — only when the product actually has selectable
                variants; the default single variant has none. */}
            {product.variants &&
              product.productOptions &&
              product.productOptions.length > 0 && (
                <CustomizeProducts
                  productId={product._id!}
                  variants={product.variants}
                  productOptions={product.productOptions}
                />
              )}

            {/* CTA row */}
            <div className="mt-1">
              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href={`tel:${phone.tel}`}
                  className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-md bg-primary px-6 font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <IoCall aria-hidden className="text-lg" />
                  Gọi tư vấn: {phone.display}
                </a>
                <a
                  href={zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-md border border-primary px-6 font-semibold text-primary transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <IoChatbubbleEllipsesOutline aria-hidden className="text-lg" />
                  Chat Zalo
                </a>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-stone-500">
                {TRUST_POINTS.map((point) => (
                  <span key={point} className="inline-flex items-center gap-1">
                    <IoCheckmark aria-hidden className="text-primary" />
                    {point}
                  </span>
                ))}
              </div>
            </div>

            {/* Additional info sections (rarely present) */}
            {product.additionalInfoSections &&
              product.additionalInfoSections.length > 0 && (
                <div className="space-y-6 border-t border-stone-200 pt-5">
                  {product.additionalInfoSections.map((section: any) => (
                    <div key={section.title}>
                      <h4 className="mb-2 font-medium text-gray-800">
                        {section.title}
                      </h4>
                      <div
                        className="prose prose-sm max-w-none text-sm leading-relaxed text-gray-600"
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
      </Container>
    </div>
  );
};

export default SinglePage;
