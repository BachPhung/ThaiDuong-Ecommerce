// One-off: move products out of the redundant "Bồn rửa" category into
// "Chậu rửa lavabo" / "Chậu rửa bát", then delete "Bồn rửa".
//   node scripts/crawl/fix-bon-rua.mjs [--dry-run]
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { categories } from "@wix/categories";
import { productsV3 } from "@wix/stores";

const TREE = { appNamespace: "@wix/stores" };
const STORES_APP_ID = "215238eb-22a5-4c36-9e7b-e7c08025e04e";
const itemRef = (id) => ({ catalogItemId: id, appId: STORES_APP_ID });

const loadEnv = async () => {
  const text = await readFile(path.resolve(".env.local"), "utf8");
  for (const l of text.split("\n")) {
    const m = l.match(/^\s*(WIX_API_KEY|WIX_SITE_ID)\s*=\s*(.+?)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
};

const isKitchen = (name) => /chậu (rửa )?(bát|chén)|chậu bếp|rửa bát|rửa chén/i.test((name || "").normalize("NFC"));

const main = async () => {
  await loadEnv();
  const dryRun = process.argv.includes("--dry-run");
  const client = createClient({
    modules: { categories, productsV3 },
    auth: ApiKeyStrategy({ apiKey: process.env.WIX_API_KEY, siteId: process.env.WIX_SITE_ID }),
  });

  const res = await client.categories.searchCategories({}, { treeReference: TREE });
  const byName = new Map(res.categories.map((c) => [c.name, c._id]));
  const bonRua = byName.get("Bồn rửa");
  const lavabo = byName.get("Chậu rửa lavabo");
  const bat = byName.get("Chậu rửa bát");
  if (!bonRua) return console.log('"Bồn rửa" not found — already removed.');
  if (!lavabo || !bat) throw new Error("Target categories missing");

  const items = await client.categories.listItemsInCategory(bonRua, TREE, {
    includeItemsFromSubcategories: false,
  });
  const ids = (items.items || []).map((i) => i.catalogItemId).filter(Boolean);
  console.log(`"Bồn rửa" has ${ids.length} product(s).`);

  for (const id of ids) {
    let name = id;
    try {
      name = (await client.productsV3.getProduct(id)).name || id;
    } catch {
      /* keep id as label */
    }
    const target = isKitchen(name) ? bat : lavabo;
    const targetName = target === bat ? "Chậu rửa bát" : "Chậu rửa lavabo";
    console.log(`  ${name} -> ${targetName}`);
    if (dryRun) continue;
    await client.categories.bulkAddItemToCategories(itemRef(id), {
      categoryIds: [target],
      treeReference: TREE,
    });
    await client.categories.bulkRemoveItemFromCategories(itemRef(id), {
      categoryIds: [bonRua],
      treeReference: TREE,
    });
  }

  if (dryRun) return console.log("(dry-run) would delete category Bồn rửa");
  await client.categories.deleteCategory(bonRua, TREE);
  console.log('Deleted category "Bồn rửa".');
};

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
