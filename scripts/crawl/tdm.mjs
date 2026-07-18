// Crawler for tdm.vn (OpenCart: Toto / Inax / Viglacera / Caesar). Usage:
//   NODE_PATH=./node_modules node scripts/crawl/tdm.mjs <category-url> <out-subdir> <brand> [limit]
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  fetchText,
  parse,
  findProductNode,
  parseVndPrice,
  downloadImages,
  writeJson,
  slugify,
  sleep,
  toImageUrls,
  decodeEntities,
} from "./lib.mjs";

const OUT_ROOT = path.resolve("crawl-data");

const productLinksOnPage = (doc) => {
  const grid = doc.querySelector("#content") || doc;
  return [...grid.querySelectorAll(".product-thumb a[href], .product-layout a[href]")]
    .map((a) => a.href.split("?")[0])
    .filter((h) => /^https:\/\/www\.tdm\.vn\/[^/]+\.html$/.test(h));
};

const collectProductUrls = async (categoryUrl, limit) => {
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
    if (urls.size === before) break; // past last page
    if (limit && urls.size >= limit) break;
    await sleep(400);
  }
  return limit ? [...urls].slice(0, limit) : [...urls];
};

const norm = (s) => decodeEntities(s.trim().replace(/\s+/g, " ")).normalize("NFC");

/** OpenCart shows core attributes in a small table; harvest label/value rows. */
const tableSpecs = (doc) => {
  const specs = [];
  for (const tr of doc.querySelectorAll("table tr")) {
    const cells = [...tr.querySelectorAll("td, th")].map((c) => norm(c.textContent));
    if (cells.length === 2 && cells[0] && cells[1]) {
      const label = cells[0].replace(/[:：]\s*$/, "").trim();
      if (label && cells[1] && !/hình ảnh|thêm hình/i.test(label)) {
        specs.push({ label, value: cells[1] });
      }
    }
  }
  return specs;
};

const skuFromSpecs = (specs) =>
  specs.find((s) => /mã sản phẩm|model|mã sp/i.test(s.label.normalize("NFC")))?.value || "";

// TDM keeps the product description free-flowing inside #product-product with
// no dedicated tab. Grab that block for manual review and per-line spec mining.
const descriptionBlock = (doc) => {
  const container = doc.querySelector("#product-product") || doc.querySelector("#content");
  if (!container) return { text: "", nodes: [] };
  const clone = container.cloneNode(true);
  for (const junk of clone.querySelectorAll("script, style, .price, form, nav, .breadcrumb"))
    junk.remove();
  const nodes = [...clone.querySelectorAll("li, p, td")].map((n) => norm(n.textContent));
  return { text: norm(clone.textContent).slice(0, 2000), nodes };
};

/** Spec-looking "Label: value" lines from description list items / paragraphs. */
const descriptionSpecs = (nodes) => {
  const specs = [];
  for (const line of nodes) {
    const m = line.match(/^([^:：]{2,40}?)\s*[:：]\s*(.+)$/);
    if (m && m[2].length <= 120 && !/^https?:/i.test(m[2])) {
      specs.push({ label: m[1].trim(), value: m[2].trim() });
    }
  }
  return specs;
};

const mergeSpecs = (rows) => {
  const seen = new Set();
  const out = [];
  for (const s of rows) {
    const key = s.label.toLowerCase();
    if (s.label && s.value && !seen.has(key)) {
      seen.add(key);
      out.push(s);
    }
  }
  return out;
};

export const crawlProduct = async (url, brand) => {
  const doc = parse(await fetchText(url));
  const node = findProductNode(doc);
  const name = decodeEntities(
    node?.name?.trim() || doc.querySelector("h1")?.textContent.trim() || ""
  );
  const price = parseVndPrice(doc.querySelector(".price-new")?.textContent);
  const tSpecs = tableSpecs(doc);
  const desc = descriptionBlock(doc);
  const specs = mergeSpecs([...tSpecs, ...descriptionSpecs(desc.nodes)]).filter(
    (s) => !/tình trạng|thẻ từ khóa|từ khóa|giá thị trường/i.test(s.label.normalize("NFC"))
  );
  return {
    name,
    brand,
    sku: skuFromSpecs(tSpecs),
    price,
    specs,
    rawDescription: desc.text,
    imageUrls: toImageUrls(node?.image),
    sourceUrl: url,
  };
};

const main = async () => {
  const [categoryUrl, outSub, brand, limitRaw] = process.argv.slice(2);
  if (!categoryUrl || !outSub || !brand) {
    console.error("usage: tdm.mjs <category-url> <out-subdir> <brand> [limit]");
    process.exit(1);
  }
  const limit = limitRaw ? Number(limitRaw) : 0;
  const destDir = path.join(OUT_ROOT, outSub);
  console.log(`[${outSub}] collecting URLs (limit=${limit || "all"}) ...`);
  const urls = await collectProductUrls(categoryUrl, limit);
  console.log(`[${outSub}] crawling ${urls.length} products.`);

  const products = [];
  for (let i = 0; i < urls.length; i++) {
    try {
      const p = await crawlProduct(urls[i], brand);
      const slug = slugify(p.name || p.sku || `item-${i + 1}`);
      p.images = await downloadImages(p.imageUrls, destDir, slug);
      products.push(p);
      console.log(`  [${i + 1}/${urls.length}] ${p.name} — ${p.price ?? "?"}₫ — ${p.images.length} imgs`);
    } catch (err) {
      console.log(`  [${i + 1}/${urls.length}] ERROR ${urls[i]}: ${err.message}`);
      products.push({ sourceUrl: urls[i], error: err.message });
    }
    await sleep(400);
  }

  await writeJson(destDir, "products.json", {
    source: "tdm.vn",
    brand,
    category: outSub,
    categoryUrl,
    limit: limit || null,
    crawledCount: products.length,
    products,
  });
  console.log(`[${outSub}] done -> crawl-data/${outSub}/products.json\n`);
};

// Only run the CLI when invoked directly, so other scripts can import crawlProduct.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
