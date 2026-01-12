import { MetadataRoute } from "next";
import { wixClientServer } from "@/lib/wixClientServer";
import { categories as categoriesModule } from "@wix/categories";

export const runtime = "edge";

const MAX_LIMIT = 100;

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
  const baseUrl = (
    process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  const [products, categories] = await Promise.all([
    getAllProducts(),
    getAllCategories(),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/list`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
  ];

  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((cat) => cat.slug)
    .map((cat) => ({
      url: `${baseUrl}/list?category=${cat.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const productPages: MetadataRoute.Sitemap = products
    .filter((product) => product.slug)
    .map((product) => ({
      url: `${baseUrl}/${encodeURIComponent(product.slug!)}`,
      lastModified: product.lastUpdated
        ? new Date(product.lastUpdated)
        : new Date(),
      changeFrequency: "weekly",
      priority: 0.6,
    }));

  return [...staticPages, ...categoryPages, ...productPages];
}
