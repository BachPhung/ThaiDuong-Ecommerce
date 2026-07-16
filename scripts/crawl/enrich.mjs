// Rebuild richer product descriptions (intro prose + clean specs) for the
// WooCommerce-sourced products and update them on Wix. TDM is left untouched
// (its table-based specs are already clean; its page-blob rawDescription is noisy).
//   node scripts/crawl/enrich.mjs [--only <folder>] [--limit N] [--dry-run]
import { readFile, writeFile, readdir, stat } from "node:fs/promises";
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
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Same structure the app's serializeDescription / parseDescription round-trips.
const buildHtml = ({ intro, specs }) => {
  const p = intro ? `<p>${esc(intro)}</p>` : "";
  const ul = specs.length
    ? `<ul>${specs.map((s) => `<li><strong>${esc(s.label)}:</strong> ${esc(s.value)}</li>`).join("")}</ul>`
    : "";
  return p + ul;
};

const main = async () => {
  await loadEnv();
  const client = createClient({
    modules: { productsV3 },
    auth: ApiKeyStrategy({ apiKey: process.env.WIX_API_KEY, siteId: process.env.WIX_SITE_ID }),
  });
  const argv = process.argv.slice(2);
  const dryRun = argv.includes("--dry-run");
  const only = argv.includes("--only") ? argv[argv.indexOf("--only") + 1] : null;
  const limit = argv.includes("--limit") ? Number(argv[argv.indexOf("--limit") + 1]) : 0;

  const log = JSON.parse(await readFile(LOG_PATH, "utf8"));
  log.enriched = log.enriched || {};

  const dirs = (await readdir(ROOT, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && !d.name.startsWith("tdm-"))
    .map((d) => d.name)
    .filter((f) => !only || f === only)
    .sort();

  let updated = 0;
  let skipped = 0;
  let empty = 0;
  let failed = 0;

  for (const folder of dirs) {
    const jsonPath = path.join(ROOT, folder, "products.json");
    try {
      await stat(jsonPath);
    } catch {
      continue;
    }
    const data = JSON.parse(await readFile(jsonPath, "utf8"));
    for (const p of data.products || []) {
      if (p.error || !p.name) continue;
      const key = `${folder}::${p.sourceUrl}`;
      const rec = log.products[key];
      if (!rec) continue; // not imported
      if (log.enriched[key]) {
        skipped++;
        continue;
      }
      if (limit && updated >= limit) break;

      const parsed = parseDescription(p.rawDescription);
      const html = buildHtml(parsed);
      if (!html) {
        empty++; // nothing to enrich from source (e.g. Huge sen)
        continue;
      }
      if (dryRun) {
        console.log(`  [dry] ${p.name}\n        intro:${parsed.intro.slice(0, 70)}… specs:${parsed.specs.length}`);
        updated++;
        continue;
      }
      try {
        const cur = await client.productsV3.getProduct(rec.productId);
        await client.productsV3.updateProduct(rec.productId, {
          revision: cur.revision,
          plainDescription: html,
        });
        log.enriched[key] = true;
        updated++;
        if (updated % 10 === 0) await writeFile(LOG_PATH, JSON.stringify(log, null, 2), "utf8");
        console.log(`  [${updated}] ${p.name} (specs:${parsed.specs.length}, intro:${parsed.intro ? "y" : "n"})`);
      } catch (err) {
        failed++;
        console.log(`  ERR ${p.name}: ${err.message}`);
      }
      await sleep(200);
    }
    if (limit && updated >= limit) break;
  }

  if (!dryRun) await writeFile(LOG_PATH, JSON.stringify(log, null, 2), "utf8");
  console.log(`\nDone. updated=${updated} skipped=${skipped} noSourceInfo=${empty} failed=${failed}`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
