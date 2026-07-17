// Read-only research. Lists live-store Inax sen-cây products with AUTHORITATIVE
// price/sku/visibility (fetched via getProduct — queryProducts omits those), and
// derives an exact target list for "hide the price-less (Liên hệ) duplicates of
// the 19 newly-crawled products, keep the priced ones visible".
//   node scripts/crawl/check-dupes.mjs
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { productsV3 } from "@wix/stores";

const SKUS_19 = new Set([
  "BFV-1115S-2","BFV-1115S-3C-2","BFV-1405S-2","BFV-17-8C+BFV-CL1","BFV-3413T-4C+BFV-CL1",
  "BFV-3415T-7C","BFV-3415T-9C","BFV-515S","BFV-6015S","BFV-60S","BFV-619T","BFV-639T",
  "BFV-655T","BFV-70S","BFV-71S","BFV-915S","BFV-CL1","BFV-CL2","BFV-CL3",
]);

const loadEnv = async () => {
  for (const file of [".env.local", ".env"]) {
    try {
      const text = await readFile(path.resolve(file), "utf8");
      for (const line of text.split("\n")) {
        const m = line.match(/^\s*(WIX_API_KEY|WIX_SITE_ID)\s*=\s*(.+?)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    } catch {}
  }
};
const norm = (s) => (s || "").toLowerCase().normalize("NFC");
const modelOf = (name) => {
  const m = norm(name).match(/bfv[\s-]*([a-z0-9]+(?:[\s-][0-9]+c)?)/i);
  return m ? ("bfv" + m[1]).replace(/[\s-]/g, "") : null;
};

const main = async () => {
  await loadEnv();
  const client = createClient({
    modules: { productsV3 },
    auth: ApiKeyStrategy({ apiKey: process.env.WIX_API_KEY, siteId: process.env.WIX_SITE_ID }),
  });
  const all = [];
  let cursor = null;
  do {
    const q = client.productsV3.queryProducts().limit(100);
    const res = await (cursor ? q.skipTo(cursor) : q).find();
    all.push(...res.items);
    cursor = res.hasNext?.() ? res.cursors?.next : null;
  } while (cursor);

  const scLite = all.filter((p) => {
    const n = norm(p.name);
    return n.includes("inax") && /c[aâ]y/.test(n) && /bfv/.test(n);
  });

  // Authoritative details per product.
  const rows = [];
  for (const lite of scLite) {
    const r = await client.productsV3.getProduct(lite._id);
    const p = r.product ?? r;
    const v = p.variantsInfo?.variants?.[0];
    const price = Number(
      v?.price?.actualPrice?.amount ?? p.actualPriceRange?.minValue?.amount ?? 0
    );
    rows.push({
      id: p._id, name: p.name, sku: v?.sku || p.sku || "",
      price, visible: p.visible !== false, model: modelOf(p.name),
    });
  }

  // Models that a PRICED 19-product occupies (so a price-0 sibling = its dup).
  const pricedModelsOf19 = new Set(
    rows.filter((r) => SKUS_19.has(r.sku) && r.price > 0).map((r) => r.model)
  );

  const by = new Map();
  for (const r of rows) (by.get(r.model) || by.set(r.model, []).get(r.model)).push(r);

  const toHide = [];   // price-0 dups whose model has a priced 19-product
  const toUnhide = [];  // priced 19-products currently hidden
  for (const [model, rs] of [...by.entries()].sort()) {
    const dup = rs.length > 1;
    console.log(`### ${model}${dup ? "" : " (single)"}`);
    for (const r of rs) {
      const in19 = SKUS_19.has(r.sku);
      console.log(`   ${r.visible ? "VIS" : "HID"}  ${r.price ? r.price.toLocaleString() + "₫" : "Liên hệ"}  sku="${r.sku}"${in19 ? " *IN-19*" : ""}  ${r.id}  "${r.name}"`);
      if (r.price === 0 && pricedModelsOf19.has(r.model)) toHide.push(r);
      if (in19 && r.price > 0 && !r.visible) toUnhide.push(r);
    }
  }

  console.log("\n=== HIDE (price-less Liên hệ dup of a priced 19-model) ===");
  toHide.forEach((r) => console.log(`   ${r.id}  "${r.name}"  [${r.model}]`));
  console.log("\n=== UN-HIDE (priced 19-product currently hidden) ===");
  toUnhide.forEach((r) => console.log(`   ${r.id}  "${r.name}"  sku=${r.sku}  ${r.price.toLocaleString()}₫`));
};

main().catch((e) => { console.error(e); process.exit(1); });
