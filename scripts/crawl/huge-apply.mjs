// Apply web-researched Huge specs (crawl-data/huge-specs-*.json) to the live
// Wix products, combined with the product's marketing intro. Run after the
// research agents finish.
//   node scripts/crawl/huge-apply.mjs [--dry-run]
import { readFile, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { productsV3 } from "@wix/stores";
import { parseDescription } from "./descParse.mjs";

const ROOT = path.resolve("crawl-data");
const LOG_PATH = path.join(ROOT, "wix-import-log.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const loadEnv = async () => {
  const text = await readFile(path.resolve(".env.local"), "utf8");
  for (const l of text.split("\n")) {
    const m = l.match(/^\s*(WIX_API_KEY|WIX_SITE_ID)\s*=\s*(.+?)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
};

const esc = (t) =>
  String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const buildHtml = (intro, specs) => {
  const p = intro ? `<p>${esc(intro)}</p>` : "";
  const ul = specs.length
    ? `<ul>${specs.map((s) => `<li><strong>${esc(s.label)}:</strong> ${esc(s.value)}</li>`).join("")}</ul>`
    : "";
  return p + ul;
};

// url -> {rawDescription} from the crawl (for the marketing intro).
const loadRawByUrl = async () => {
  const map = new Map();
  for (const f of ["huge-sen-tam-am-tuong", "huge-chau-rua-bat"]) {
    const d = JSON.parse(await readFile(path.join(ROOT, f, "products.json"), "utf8"));
    for (const p of d.products || []) if (p.sourceUrl) map.set(p.sourceUrl, p.rawDescription || "");
  }
  return map;
};

const main = async () => {
  await loadEnv();
  const dryRun = process.argv.includes("--dry-run");
  const client = createClient({
    modules: { productsV3 },
    auth: ApiKeyStrategy({ apiKey: process.env.WIX_API_KEY, siteId: process.env.WIX_SITE_ID }),
  });

  // Merge all research batches.
  const files = (await readdir(ROOT)).filter((f) => /^huge-specs-\d+\.json$/.test(f));
  const byUrl = new Map();
  for (const f of files) {
    const arr = JSON.parse(await readFile(path.join(ROOT, f), "utf8"));
    for (const e of arr) if (e.url && e.found && e.specs?.length) byUrl.set(e.url, e.specs);
  }
  console.log(`Research files: ${files.length}. Products with specs: ${byUrl.size}`);

  const log = JSON.parse(await readFile(LOG_PATH, "utf8"));
  const rawByUrl = await loadRawByUrl();
  const idByUrl = new Map();
  for (const [key, rec] of Object.entries(log.products)) {
    const url = key.split("::")[1];
    if (url) idByUrl.set(url, rec.productId);
  }

  let updated = 0;
  let missing = 0;
  let failed = 0;
  for (const [url, specs] of byUrl) {
    const productId = idByUrl.get(url);
    if (!productId) {
      missing++;
      console.log(`  no product id for ${url}`);
      continue;
    }
    const intro = parseDescription(rawByUrl.get(url) || "").intro;
    const html = buildHtml(intro, specs);
    if (dryRun) {
      console.log(`  [dry] ${url} specs:${specs.length} intro:${intro ? "y" : "n"}`);
      updated++;
      continue;
    }
    try {
      const cur = await client.productsV3.getProduct(productId);
      await client.productsV3.updateProduct(productId, {
        revision: cur.revision,
        plainDescription: html,
      });
      updated++;
      console.log(`  [${updated}] ${url} (specs:${specs.length})`);
    } catch (err) {
      failed++;
      console.log(`  ERR ${url}: ${err.message}`);
    }
    await sleep(200);
  }
  console.log(`\nDone. updated=${updated} missing=${missing} failed=${failed}`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
