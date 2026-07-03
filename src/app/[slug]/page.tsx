import CustomizeProducts from "@/components/CustomizeProducts";
import ProductImages from "@/components/ProductImages";
import { wixClientServer } from "@/lib/wixClientServer";
import { notFound } from "next/navigation";
import sanitizeHtml from "@/lib/sanitizeHtml";

export const runtime = "edge";

export async function generateStaticParams() {
  const wixClient = await wixClientServer();

  // Fetch all products to generate static pages
  const products = await wixClient.products
    .queryProducts()
    .limit(100) // Adjust nếu có > 100 products
    .find();

  // Return array of all product slugs
  return products.items.map((product) => ({
    slug: product.slug || "",
  }));
}

const SinglePage = async ({ params }: { params: { slug: string } }) => {
  const wixClient = await wixClientServer();

  const slug = decodeURIComponent(params.slug);

  // Wix SDK has issues with Vietnamese characters in .eq() queries,
  // so we fetch products and filter manually
  const allProducts = await wixClient.products
    .queryProducts()
    .limit(100)
    .find();

  const product = allProducts.items.find((p) => p.slug === slug);

  if (!product) {
    return notFound();
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 to-white">
      <div className="px-4 md:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 lg:py-12">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
          {/* IMG */}
          <div className="w-full lg:w-[60%] xl:w-[65%] lg:sticky top-32 h-max">
            <ProductImages
              items={product.media?.items}
              productName={product.name || "Sản phẩm"}
            />
          </div>

          {/* TEXTS */}
          <div className="w-full lg:w-[40%] xl:w-[35%] flex flex-col gap-6">
            <div>
              <h1 className="text-3xl lg:text-4xl font-serif text-gray-900 mb-3">
                {product.name}
              </h1>
              <p className="text-gray-600 leading-relaxed">
                {product.description}
              </p>
            </div>

            <div className="h-px bg-gradient-to-r from-primary/30 via-primary/10 to-transparent" />

            {/* Price */}
            <div className="bg-stone-50 rounded-xl p-5 border border-stone-100">
              {product.price?.price === product.price?.discountedPrice ? (
                <p className="font-semibold text-3xl text-primary">
                  {Number(product.price?.price).toLocaleString("vi-VN")}₫
                </p>
              ) : (
                <div className="flex items-center gap-4">
                  <span className="text-lg text-gray-500 line-through">
                    {Number(product.price?.price).toLocaleString("vi-VN")}₫
                  </span>
                  <p className="font-semibold text-3xl text-primary">
                    {Number(product.price?.discountedPrice).toLocaleString(
                      "vi-VN"
                    )}
                    ₫
                  </p>
                  <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">
                    GIẢM GIÁ
                  </span>
                </div>
              )}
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
