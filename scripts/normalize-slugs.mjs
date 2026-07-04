/**
 * One-time (idempotent, re-runnable) migration: normalize every product slug to
 * ASCII so the storefront can use Wix's fast `.eq("slug")` lookup instead of
 * fetching the whole catalog and filtering in JS.
 *
 * We slugify the EXISTING slug (not the name) so Wix's uniqueness suffixes
 * (e.g. "…-opera-luc-10") are preserved and no two products collide.
 *
 * Usage:
 *   node scripts/normalize-slugs.mjs            # apply changes
 *   node scripts/normalize-slugs.mjs --dry-run  # preview only, no writes
 * Reads WIX_API_KEY / WIX_SITE_ID from .env.local or .env.
 */
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { productsV3 } from "@wix/stores";
import fs from "fs";
import path from "path";

// slugify — behavior MUST stay identical to src/lib/filterUtils.ts:slugify
function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritics
    .replace(/đ/g, "d") // đ -> d
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const dryRun = process.argv.includes("--dry-run");
const root = process.cwd();
const env = {};
for (const f of [".env", ".env.local"]) {
  try {
    for (const l of fs.readFileSync(path.join(root, f), "utf8").split("\n").filter(Boolean)) {
      const i = l.indexOf("=");
      if (i > 0) env[l.slice(0, i).trim()] = l.slice(i + 1).trim();
    }
  } catch {}
}

const client = createClient({
  modules: { productsV3 },
  auth: ApiKeyStrategy({ apiKey: env.WIX_API_KEY, siteId: env.WIX_SITE_ID }),
});

let result = await client.productsV3.queryProducts().limit(100).find();
const all = [...result.items];
while (result.hasNext()) {
  result = await result.next();
  all.push(...result.items);
}
console.log(`${dryRun ? "[DRY-RUN] " : ""}Tổng sản phẩm: ${all.length}`);

let changed = 0, skipped = 0, failed = 0;
for (const p of all) {
  const oldSlug = p.slug ?? "";
  const newSlug = slugify(oldSlug);
  if (!newSlug || newSlug === oldSlug) { skipped++; continue; }
  if (dryRun) {
    console.log(`  "${oldSlug}"  ->  "${newSlug}"`);
    changed++;
    continue;
  }
  try {
    await client.productsV3.updateProduct(p._id, { slug: newSlug, revision: p.revision });
    console.log(`✓ "${oldSlug}"  ->  "${newSlug}"`);
    changed++;
  } catch (e) {
    console.log(`✗ "${oldSlug}" LỖI: ${e?.message?.slice(0, 140)}`);
    failed++;
  }
}
console.log(`\n${dryRun ? "[DRY-RUN] sẽ đổi" : "Kết quả: đổi"} ${changed}, giữ nguyên ${skipped}${dryRun ? "" : `, lỗi ${failed}`}`);
