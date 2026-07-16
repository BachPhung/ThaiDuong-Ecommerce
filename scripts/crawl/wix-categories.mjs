// List live Wix store categories (with parent/child hierarchy).
//   NODE_PATH=./node_modules node scripts/crawl/wix-categories.mjs
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { categories } from "@wix/categories";

const TREE_REFERENCE = { appNamespace: "@wix/stores" };

const loadEnv = async () => {
  for (const file of [".env.local", ".env"]) {
    try {
      const text = await readFile(path.resolve(file), "utf8");
      for (const line of text.split("\n")) {
        const m = line.match(/^\s*(WIX_API_KEY|WIX_SITE_ID)\s*=\s*(.+?)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    } catch {
      /* file may not exist */
    }
  }
};

const main = async () => {
  await loadEnv();
  const apiKey = process.env.WIX_API_KEY;
  const siteId = process.env.WIX_SITE_ID;
  if (!apiKey || !siteId) throw new Error("Missing WIX_API_KEY / WIX_SITE_ID");

  const client = createClient({
    modules: { categories },
    auth: ApiKeyStrategy({ apiKey, siteId }),
  });

  const res = await client.categories.searchCategories({}, { treeReference: TREE_REFERENCE });
  const all = (res.categories ?? []).map((c) => ({
    id: c._id ?? "",
    name: c.name ?? "",
    slug: c.slug ?? "",
    parentId: c.parentCategory?._id ?? null,
    itemCount: c.itemCount ?? null,
  }));

  await writeFile(
    path.resolve("crawl-data/wix-categories.json"),
    JSON.stringify(all, null, 2),
    "utf8"
  );

  const byParent = new Map();
  for (const c of all) {
    const k = c.parentId || "__root__";
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k).push(c);
  }
  const print = (parentId, depth) => {
    for (const c of (byParent.get(parentId) || []).sort((a, b) => a.name.localeCompare(b.name))) {
      const count = c.itemCount != null ? ` (${c.itemCount})` : "";
      console.log(`${"  ".repeat(depth)}- ${c.name}  [${c.slug}]${count}`);
      print(c.id, depth + 1);
    }
  };
  console.log(`Total categories: ${all.length}\n`);
  print("__root__", 0);
  // Roots may reference a parent that isn't itself a "root" bucket; also print
  // any category whose parent wasn't found so nothing is hidden.
  const shown = new Set();
  const collect = (pid) => (byParent.get(pid) || []).forEach((c) => { shown.add(c.id); collect(c.id); });
  collect("__root__");
  const orphans = all.filter((c) => !shown.has(c.id));
  if (orphans.length) {
    console.log("\n(unlinked / other):");
    orphans.forEach((c) => console.log(`- ${c.name}  [${c.slug}]`));
  }
};

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
