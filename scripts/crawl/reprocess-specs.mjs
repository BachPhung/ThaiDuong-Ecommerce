// Re-derive specs from each product's stored rawDescription, no network.
// Only touches WooCommerce sources (their rawDescription is the JSON-LD text
// that extractSpecs consumes); TDM specs come from tables and are left as-is.
//   NODE_PATH=./node_modules node scripts/crawl/reprocess-specs.mjs
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { extractSpecs } from "./lib.mjs";

const ROOT = path.resolve("crawl-data");

const main = async () => {
  const dirs = await readdir(ROOT, { withFileTypes: true });
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const jsonPath = path.join(ROOT, d.name, "products.json");
    try {
      await stat(jsonPath);
    } catch {
      continue;
    }
    const data = JSON.parse(await readFile(jsonPath, "utf8"));
    if (data.source === "tdm.vn") continue; // keep TDM's table-based specs
    let changed = 0;
    const products = (data.products || []).map((p) => {
      if (p.error || !p.rawDescription) return p;
      const specs = extractSpecs(p.rawDescription).specs;
      if (specs.length !== (p.specs?.length || 0)) changed++;
      return { ...p, specs };
    });
    await writeFile(
      jsonPath,
      JSON.stringify({ ...data, products }, null, 2),
      "utf8"
    );
    const withSpecs = products.filter((p) => p.specs && p.specs.length).length;
    console.log(`${d.name}: ${withSpecs}/${products.length} now have specs (${changed} changed)`);
  }
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
