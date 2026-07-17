// Crawl a specific tdm.vn category and MERGE its products into an existing
// crawl-data subdir's products.json, deduped by sourceUrl. Unlike tdm.mjs
// (which overwrites), this preserves products already stored in the folder and
// only fetches URLs that are missing — so it is safe to run against a folder
// that already holds a broader crawl. Usage:
//   NODE_PATH=./node_modules node scripts/crawl/tdm-merge-category.mjs <category-url> <out-subdir> <brand>
import path from "node:path";
import { readFile } from "node:fs/promises";
import {
  fetchText,
  parse,
  downloadImages,
  writeJson,
  slugify,
  sleep,
} from "./lib.mjs";
import { crawlProduct } from "./tdm.mjs";

const OUT_ROOT = path.resolve("crawl-data");

const productLinksOnPage = (doc) => {
  const grid = doc.querySelector("#content") || doc;
  return [...grid.querySelectorAll(".product-thumb a[href], .product-layout a[href]")]
    .map((a) => a.href.split("?")[0])
    .filter((h) => /^https:\/\/www\.tdm\.vn\/[^/]+\.html$/.test(h));
};

const collectProductUrls = async (categoryUrl) => {
  const urls = new Set();
  for (let page = 1; page <= 60; page++) {
    const url = page === 1 ? categoryUrl : `${categoryUrl}?page=${page}`;
    let html;
    try {
      html = await fetchText(url);
    } catch {
      break;
    }
    const before = urls.size;
    productLinksOnPage(parse(html)).forEach((l) => urls.add(l));
    if (urls.size === before) break;
    await sleep(400);
  }
  return [...urls];
};

const loadExisting = async (destDir) => {
  try {
    return JSON.parse(await readFile(path.join(destDir, "products.json"), "utf8"));
  } catch {
    return null;
  }
};

const main = async () => {
  const [categoryUrl, outSub, brand] = process.argv.slice(2);
  if (!categoryUrl || !outSub || !brand) {
    console.error("usage: tdm-merge-category.mjs <category-url> <out-subdir> <brand>");
    process.exit(1);
  }
  const destDir = path.join(OUT_ROOT, outSub);
  const existing = await loadExisting(destDir);
  const existingProducts = existing?.products ?? [];
  const stored = new Set(existingProducts.map((p) => p.sourceUrl));

  console.log(`[${outSub}] existing products: ${existingProducts.length}`);
  const allUrls = await collectProductUrls(categoryUrl);
  const missing = allUrls.filter((u) => !stored.has(u));
  console.log(
    `[${outSub}] category has ${allUrls.length} products; ${missing.length} missing, ${allUrls.length - missing.length} already stored.`
  );

  const added = [];
  for (let i = 0; i < missing.length; i++) {
    try {
      const p = await crawlProduct(missing[i], brand);
      const slug = slugify(p.name || p.sku || `item-${i + 1}`);
      p.images = await downloadImages(p.imageUrls, destDir, slug);
      added.push(p);
      console.log(`  [${i + 1}/${missing.length}] ${p.name} — ${p.price ?? "?"}₫ — ${p.images.length} imgs`);
    } catch (err) {
      console.log(`  [${i + 1}/${missing.length}] ERROR ${missing[i]}: ${err.message}`);
      added.push({ sourceUrl: missing[i], error: err.message });
    }
    await sleep(400);
  }

  // Only merge successful crawls. A failed fetch must NOT be stored as a stub:
  // it would count as "already stored" on the next run and never get retried.
  const succeeded = added.filter((p) => !p.error);
  const failed = added.filter((p) => p.error);
  if (failed.length) {
    console.log(`  ${failed.length} failed (rerun to retry): ${failed.map((f) => f.sourceUrl).join(", ")}`);
  }

  // Merge, deduping by sourceUrl (existing wins — never overwrite good data).
  const bySource = new Map(existingProducts.map((p) => [p.sourceUrl, p]));
  for (const p of succeeded) if (!bySource.has(p.sourceUrl)) bySource.set(p.sourceUrl, p);
  const merged = [...bySource.values()];

  await writeJson(destDir, "products.json", {
    ...(existing ?? {}),
    source: existing?.source ?? "tdm.vn",
    brand: existing?.brand ?? brand,
    category: existing?.category ?? outSub,
    categoryUrl: existing?.categoryUrl ?? categoryUrl,
    crawledCount: merged.length,
    products: merged,
  });
  console.log(
    `[${outSub}] merged: ${existingProducts.length} + ${succeeded.length} added -> ${merged.length} total -> crawl-data/${outSub}/products.json\n`
  );
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
