// Build crawl-data/index.json summarizing every crawled category.
//   NODE_PATH=./node_modules node scripts/crawl/summarize.mjs
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve("crawl-data");

const countImages = (products) =>
  products.reduce(
    (n, p) => n + (Array.isArray(p.images) ? p.images.filter((i) => typeof i === "string").length : 0),
    0
  );

const main = async () => {
  const entries = await readdir(ROOT, { withFileTypes: true });
  const categories = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const jsonPath = path.join(ROOT, e.name, "products.json");
    try {
      await stat(jsonPath);
    } catch {
      continue;
    }
    const data = JSON.parse(await readFile(jsonPath, "utf8"));
    const products = data.products || [];
    categories.push({
      category: e.name,
      source: data.source,
      brand: data.brand,
      categoryUrl: data.categoryUrl,
      products: products.length,
      withPrice: products.filter((p) => p.price).length,
      withSpecs: products.filter((p) => p.specs && p.specs.length).length,
      images: countImages(products),
      errors: products.filter((p) => p.error).length,
    });
  }
  categories.sort((a, b) => a.category.localeCompare(b.category));
  const totals = categories.reduce(
    (t, c) => ({
      products: t.products + c.products,
      images: t.images + c.images,
      errors: t.errors + c.errors,
    }),
    { products: 0, images: 0, errors: 0 }
  );
  await writeFile(
    path.join(ROOT, "index.json"),
    JSON.stringify({ generatedFrom: "scripts/crawl", totals, categories }, null, 2),
    "utf8"
  );

  const pad = (s, n) => String(s).padEnd(n);
  console.log(pad("CATEGORY", 24), pad("BRAND", 12), pad("PROD", 6), pad("PRICE", 6), pad("SPEC", 6), pad("IMG", 6), "ERR");
  for (const c of categories) {
    console.log(
      pad(c.category, 24),
      pad(c.brand, 12),
      pad(c.products, 6),
      pad(c.withPrice, 6),
      pad(c.withSpecs, 6),
      pad(c.images, 6),
      c.errors
    );
  }
  console.log(`\nTOTAL: ${totals.products} products, ${totals.images} images, ${totals.errors} errors`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
