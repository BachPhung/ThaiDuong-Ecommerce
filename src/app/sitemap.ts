import { MetadataRoute } from "next";
import { wixClientServer } from "@/lib/wixClientServer";
import { BASE_URL, absoluteUrl } from "@/lib/siteConfig";
import { categories as categoriesModule } from "@wix/categories";

export const runtime = "edge";

const MAX_LIMIT = 100;

/** This category is byte-for-byte the same page as /list — exclude it. */
const DEFAULT_CATEGORY_SLUG = "tat-ca-san-pham";

async function getAllProducts() {
  const wixClient = await wixClientServer();
  const allProducts: any[] = [];

  let result = await wixClient.products.queryProducts().limit(MAX_LIMIT).find();

  allProducts.push(...result.items);

  while (result.hasNext()) {
    result = await result.next();
    allProducts.push(...result.items);
  }

  return allProducts;
}

async function getAllCategories() {
  const wixClient = await wixClientServer();

  const res = await wixClient.categories.searchCategories(
    {},
    { treeReference: { appNamespace: "@wix/stores" } }
  );

  return (res.categories || []) as categoriesModule.Category[];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    getAllProducts(),
    getAllCategories(),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/list`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/gioi-thieu`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/lien-he`, changeFrequency: "monthly", priority: 0.5 },
    {
      url: `${BASE_URL}/chinh-sach/giao-nhan`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/chinh-sach/doi-tra`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/chinh-sach/bao-hanh`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/chinh-sach/thanh-toan`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  // absoluteUrl percent-encodes Vietnamese diacritics in category slugs
  // (raw UTF-8 in <loc> violates the sitemap protocol).
  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((cat) => cat.slug && cat.slug !== DEFAULT_CATEGORY_SLUG)
    .map((cat) => ({
      url: absoluteUrl(`/list?category=${cat.slug}`),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const productPages: MetadataRoute.Sitemap = products
    .filter((product) => product.slug && product.visible !== false)
    .map((product) => ({
      url: `${BASE_URL}/${encodeURIComponent(product.slug!)}`,
      ...(product.lastUpdated
        ? { lastModified: new Date(product.lastUpdated) }
        : {}),
      changeFrequency: "weekly",
      priority: 0.6,
    }));

  return [...staticPages, ...categoryPages, ...productPages];
}
