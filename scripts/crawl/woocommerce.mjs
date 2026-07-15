// Generic WooCommerce crawler (Lotus, Tay Ha, Huge). Usage:
//   NODE_PATH=./node_modules node scripts/crawl/woocommerce.mjs <category-url> <out-subdir> <brand>
import path from "node:path";
import {
  fetchText,
  parse,
  findProductNode,
  parseVndPrice,
  extractSpecs,
  downloadImages,
  writeJson,
  slugify,
  sleep,
  toImageUrls,
  decodeEntities,
} from "./lib.mjs";

const OUT_ROOT = path.resolve("crawl-data");

// Only the main product grid — never sidebar widgets or "related products",
// which would pull in items from other categories.
const productGrid = (doc) => doc.querySelector("ul.products, .products") || doc;

const productLinksOnPage = (doc) => {
  const grid = productGrid(doc);
  let anchors = [...grid.querySelectorAll("a.woocommerce-LoopProduct-link")];
  if (anchors.length === 0) {
    anchors = [...grid.querySelectorAll('.product-small a[href*="/san-pham/"]')];
  }
  return anchors.map((a) => a.href.split("?")[0]).filter(Boolean);
};

// Largest page number in the WooCommerce pagination nav (1 if unpaginated).
const maxPageNumber = (doc) => {
  const nums = [...doc.querySelectorAll(".woocommerce-pagination a, a.page-numbers, .page-numbers")]
    .map((a) => parseInt(a.textContent.replace(/\D/g, ""), 10))
    .filter((n) => Number.isFinite(n) && n > 0);
  return nums.length ? Math.max(...nums) : 1;
};

const collectProductUrls = async (categoryUrl) => {
  const urls = new Set();
  const base = categoryUrl.replace(/\/$/, "");
  const firstHtml = await fetchText(categoryUrl);
  const firstDoc = parse(firstHtml);
  productLinksOnPage(firstDoc).forEach((l) => urls.add(l));
  const lastPage = Math.min(maxPageNumber(firstDoc), 40); // safety cap
  for (let page = 2; page <= lastPage; page++) {
    let html;
    try {
      html = await fetchText(`${base}/page/${page}/`);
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

const galleryImages = (doc, mainImages) => {
  const anchors = [...doc.querySelectorAll(".woocommerce-product-gallery__image a")]
    .map((a) => a.href)
    .filter(Boolean);
  const imgs = anchors.length
    ? anchors
    : [...doc.querySelectorAll(".woocommerce-product-gallery__image img")]
        .map((i) => i.getAttribute("data-large_image") || i.getAttribute("data-src") || i.src)
        .filter(Boolean);
  return [...new Set([...mainImages, ...imgs])].filter(
    (u) => typeof u === "string" && !/1x1|placeholder|blank/i.test(u)
  );
};

const crawlProduct = async (url, brand) => {
  const doc = parse(await fetchText(url));
  const node = findProductNode(doc);
  const name = decodeEntities(
    node?.name?.trim() ||
      doc.querySelector("h1.product-title, h1.product_title, h1")?.textContent.trim() ||
      ""
  );
  const offer = Array.isArray(node?.offers) ? node.offers[0] : node?.offers;
  const price = parseVndPrice(offer?.price ?? offer?.priceSpecification?.price);
  const rawDesc = node?.description || "";
  const { specs } = extractSpecs(rawDesc);
  return {
    name,
    brand,
    sku: (node?.sku || "").trim(),
    price,
    specs,
    rawDescription: rawDesc,
    imageUrls: galleryImages(doc, toImageUrls(node?.image)),
    sourceUrl: url,
  };
};

const main = async () => {
  const [categoryUrl, outSub, brand] = process.argv.slice(2);
  if (!categoryUrl || !outSub || !brand) {
    console.error("usage: woocommerce.mjs <category-url> <out-subdir> <brand>");
    process.exit(1);
  }
  const destDir = path.join(OUT_ROOT, outSub);
  const source = new URL(categoryUrl).host;
  console.log(`[${outSub}] collecting product URLs from ${categoryUrl} ...`);
  const urls = await collectProductUrls(categoryUrl);
  console.log(`[${outSub}] found ${urls.length} products.`);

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
    source,
    brand,
    category: outSub,
    categoryUrl,
    crawledCount: products.length,
    products,
  });
  console.log(`[${outSub}] done -> crawl-data/${outSub}/products.json\n`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
