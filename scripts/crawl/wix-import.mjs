// Import crawled products + categories into the live Wix store.
//   node scripts/crawl/wix-import.mjs categories            # create/rename categories
//   node scripts/crawl/wix-import.mjs products [--only <folder>] [--limit N] [--dry-run]
// Resumable: already-imported products (by source URL) are skipped via the log.
import { readFile, writeFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { categories } from "@wix/categories";
import { productsV3, inventoryItemsV3 } from "@wix/stores";

const ROOT = path.resolve("crawl-data");
const LOG_PATH = path.join(ROOT, "wix-import-log.json");
const TREE = { appNamespace: "@wix/stores" };
const STORES_APP_ID = "215238eb-22a5-4c36-9e7b-e7c08025e04e";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- env / client ----------
const loadEnv = async () => {
  for (const file of [".env.local", ".env"]) {
    try {
      const text = await readFile(path.resolve(file), "utf8");
      for (const line of text.split("\n")) {
        const m = line.match(/^\s*(WIX_API_KEY|WIX_SITE_ID)\s*=\s*(.+?)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    } catch {
      /* optional */
    }
  }
};

const makeClient = () => {
  const apiKey = process.env.WIX_API_KEY;
  const siteId = process.env.WIX_SITE_ID;
  if (!apiKey || !siteId) throw new Error("Missing WIX_API_KEY / WIX_SITE_ID");
  return createClient({
    modules: { categories, productsV3, inventoryItemsV3 },
    auth: ApiKeyStrategy({ apiKey, siteId }),
  });
};

// ---------- helpers copied from the app (kept in lock-step with actions.ts) ----------
const escapeHtml = (t) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const serializeDescription = (specs) => {
  const rows = specs
    .map((s) => ({ label: (s.label || "").trim(), value: (s.value || "").trim() }))
    .filter((s) => s.label || s.value)
    .map((s) => `<li><strong>${escapeHtml(s.label)}:</strong> ${escapeHtml(s.value)}</li>`);
  return rows.length ? `<ul>${rows.join("")}</ul>` : "";
};

const asciiSlug = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const buildCore = (p) => {
  const price = Number(p.price) || 0;
  const core = {
    name: p.name,
    productType: "PHYSICAL",
    visible: true,
    physicalProperties: {},
    variantsInfo: {
      variants: [
        {
          choices: [],
          visible: true,
          ...(p.sku ? { sku: p.sku } : {}),
          price: { actualPrice: { amount: String(price) } },
        },
      ],
    },
  };
  if (p.brand) core.brand = { name: p.brand };
  if (p.specs && p.specs.length) {
    const desc = serializeDescription(p.specs);
    if (desc) core.plainDescription = desc;
  }
  return core;
};

// Wix rejects media URLs containing spaces or characters like [ ] { } that its
// validator considers invalid, even when the source server serves them. Drop
// those so one bad gallery image can't fail the whole product.
const validImageUrl = (u) =>
  typeof u === "string" && /^https?:\/\/\S+$/.test(u) && !/[[\]{}<>"'`^|\\ ]/.test(u);

const mediaFromUrls = (urls) => ({ itemsInfo: { items: urls.map((url) => ({ url })) } });
const itemRef = (productId) => ({ catalogItemId: productId, appId: STORES_APP_ID });

// ---------- classification -> target category name ----------
const RULES = [
  ["Bồn cầu & Nắp bồn cầu", /nắp (rửa|bồn cầu|cơ|điện tử)|washlet/i],
  ["Bồn cầu & Nắp bồn cầu", /bồn cầu|bàn cầu|bệt|xí bệt|xổm|két nước|thùng nước/i],
  ["Bồn tiểu nam", /tiểu (nam|treo|nữ)|bồn tiểu|bệ tiểu|van xả tiểu|van tiểu/i],
  ["Chậu rửa bát", /chậu (rửa )?(bát|chén)|chậu bếp|chậu inox|chậu đúc|chậu dập/i],
  ["Chậu rửa lavabo", /chậu bàn đá/i],
  ["Chậu rửa lavabo", /lavabo|chậu rửa mặt|chậu (âm|dương|đặt|treo|bàn)|chậu sứ/i],
  ["Vòi rửa bát", /vòi (rửa )?(bát|chén)|vòi bếp|rửa chén|rửa bát/i],
  ["Sen & Vòi phòng tắm", /vòi (rửa mặt|lavabo|chậu|nước lạnh|gật gù)|vòi lạnh/i],
  ["Sen & Vòi phòng tắm", /sen cây|cây sen|sen tắm đứng/i],
  ["Sen & Vòi phòng tắm", /sen (tắm|âm tường|cầm tay|gắn tường)|bộ sen|vòi sen|hoa sen|củ sen|bát sen|dây sen|tay sen/i],
  ["Bồn tắm", /bồn tắm|bồn massage|bồn ngâm/i],
  ["Gương phòng tắm", /gương/i],
  [
    "Phụ kiện phòng tắm",
    /vòi xịt|xi phông|xiphong|bộ xả|van (khóa|góc|cấp|t |xả|chia)|chia nước|phễu thoát|thoát sàn|cầu chắn rác|chắn rác|co chữ|ống xả|bộ thoát|dây cấp|máy sấy tay|móc (áo|khăn|giấy|treo)|giá (treo|để)|lô giấy|hộp giấy|kệ|thanh (vắt|treo)|vắt khăn|siphon|ga thoát|bộ phụ kiện|đầu chờ|củ chờ|t cầu/i,
  ],
  ["Gạch lát nền", /gạch/i],
];

const FOLDER_FALLBACK = {
  "lotus-bon-cau": "Bồn cầu & Nắp bồn cầu",
  "lotus-chau-rua-mat": "Chậu rửa lavabo",
  "lotus-voi-rua-mat": "Sen & Vòi phòng tắm",
  "lotus-sen-cay": "Sen & Vòi phòng tắm",
  "lotus-chau-rua-bat": "Chậu rửa bát",
  "lotus-voi-rua-bat": "Vòi rửa bát",
  "tayha-gach-lat-nen": "Gạch lát nền",
  "tayha-chau-ban-da": "Chậu rửa lavabo",
  "huge-sen-tam-am-tuong": "Sen & Vòi phòng tắm",
  "huge-chau-rua-bat": "Chậu rửa bát",
};

const targetCategory = (name, folder) => {
  const n = (name || "").normalize("NFC");
  for (const [cat, re] of RULES) if (re.test(n)) return cat;
  return FOLDER_FALLBACK[folder] || "Phụ kiện phòng tắm";
};

// ---------- log ----------
const loadLog = async () => {
  try {
    return JSON.parse(await readFile(LOG_PATH, "utf8"));
  } catch {
    return { categories: {}, products: {} };
  }
};
const saveLog = (log) => writeFile(LOG_PATH, JSON.stringify(log, null, 2), "utf8");

// ---------- categories ----------
const RENAMES = [
  ["Chậu rửa", "Chậu rửa lavabo"],
  ["Gạch phòng tắm", "Gạch ốp tường / phòng tắm"],
];
const NEW_ROOTS = ["Thiết bị nhà bếp"];
const NEW_SUBS = [
  ["Thiết bị phòng tắm", "Bồn cầu & Nắp bồn cầu"],
  ["Thiết bị phòng tắm", "Sen & Vòi phòng tắm"],
  ["Thiết bị phòng tắm", "Bồn tiểu nam"],
  ["Thiết bị phòng tắm", "Phụ kiện phòng tắm"],
  ["Thiết bị nhà bếp", "Chậu rửa bát"],
  ["Thiết bị nhà bếp", "Vòi rửa bát"],
  ["Gạch Ốp Lát", "Gạch lát nền"],
];

const fetchCategories = async (client) => {
  const res = await client.categories.searchCategories({}, { treeReference: TREE });
  const byName = new Map();
  for (const c of res.categories ?? []) byName.set(c.name, { id: c._id, slug: c.slug });
  return { list: res.categories ?? [], byName };
};

const ensureCategories = async (client, dryRun) => {
  let { list, byName } = await fetchCategories(client);

  for (const [from, to] of RENAMES) {
    if (byName.has(to)) continue;
    const cur = list.find((c) => c.name === from);
    if (!cur) {
      console.log(`  rename skip (not found): ${from}`);
      continue;
    }
    console.log(`  rename: ${from} -> ${to}`);
    if (!dryRun)
      await client.categories.updateCategory(
        cur._id,
        { revision: cur.revision, name: to },
        { treeReference: TREE }
      );
  }

  // A root category cannot be created directly (the API requires a parent id).
  // Create it under an existing root, then move it up to the top level — Wix
  // defaults moveCategory's parent to the tree root when none is given.
  const tempParent = byName.get("Thiết bị phòng tắm")?.id;
  for (const name of NEW_ROOTS) {
    if (byName.has(name)) {
      console.log(`  root exists: ${name}`);
      continue;
    }
    console.log(`  create root: ${name}`);
    if (!dryRun) {
      const created = await client.categories.createCategory(
        { name, parentCategory: { _id: tempParent } },
        { treeReference: TREE }
      );
      await client.categories.moveCategory(created._id, TREE, { position: "LAST" });
    }
  }

  ({ list, byName } = await fetchCategories(client)); // refresh so new root has an id

  for (const [parentName, name] of NEW_SUBS) {
    if (byName.has(name)) {
      console.log(`  sub exists: ${name}`);
      continue;
    }
    const parent = byName.get(parentName);
    if (!parent?.id) {
      console.log(`  sub skip (no parent ${parentName}): ${name}`);
      continue;
    }
    console.log(`  create sub: ${parentName} > ${name}`);
    if (!dryRun)
      await client.categories.createCategory(
        { name, parentCategory: { _id: parent.id } },
        { treeReference: TREE }
      );
  }

  ({ byName } = await fetchCategories(client));
  return byName;
};

// ---------- product import ----------
const importProduct = async (client, p, folder, catByName, allProductsId) => {
  const core = buildCore(p);
  const urls = (p.imageUrls || []).filter(validImageUrl);
  if (urls.length) core.media = mediaFromUrls(urls);

  let created;
  try {
    created = await client.productsV3.createProduct(core);
  } catch (e) {
    // Near-duplicate source listings share an auto-generated slug; retry once
    // with an explicit unique slug so nothing is silently dropped.
    if (/duplicate product slug/i.test(e.message || "")) {
      const suffix = asciiSlug(p.sku) || Math.random().toString(36).slice(2, 7);
      created = await client.productsV3.createProduct({
        ...core,
        slug: `${asciiSlug(p.name)}-${suffix}`,
      });
    } else {
      throw e;
    }
  }
  const productId = created._id;
  if (!productId) throw new Error("no product id");

  const slug = asciiSlug(created.slug ?? p.name);
  if (slug && created.slug !== slug && created.revision != null) {
    await client.productsV3.updateProduct(productId, { slug, revision: created.revision });
  }

  // Materialize còn hàng (untracked) for the single variant.
  const prod = await client.productsV3.getProduct(productId);
  for (const v of prod.variantsInfo?.variants ?? []) {
    if (v._id) await client.inventoryItemsV3.createInventoryItem({ productId, variantId: v._id, inStock: true });
  }

  const catName = targetCategory(p.name, folder);
  const catId = catByName.get(catName)?.id;
  const categoryIds = [catId, allProductsId].filter(Boolean);
  if (categoryIds.length) {
    await client.categories.bulkAddItemToCategories(itemRef(productId), {
      categoryIds,
      treeReference: TREE,
    });
  }
  return { productId, catName };
};

const listFolders = async () => {
  const dirs = await readdir(ROOT, { withFileTypes: true });
  const out = [];
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    try {
      await stat(path.join(ROOT, d.name, "products.json"));
      out.push(d.name);
    } catch {
      /* skip */
    }
  }
  return out.sort();
};

const main = async () => {
  await loadEnv();
  const client = makeClient();
  const [cmd, ...rest] = process.argv.slice(2);
  const dryRun = rest.includes("--dry-run");
  const onlyIdx = rest.indexOf("--only");
  const only = onlyIdx >= 0 ? rest[onlyIdx + 1] : null;
  const limitIdx = rest.indexOf("--limit");
  const limit = limitIdx >= 0 ? Number(rest[limitIdx + 1]) : 0;

  if (cmd === "categories") {
    console.log(`Ensuring categories${dryRun ? " (dry-run)" : ""}...`);
    const byName = await ensureCategories(client, dryRun);
    console.log(`\nCategories now: ${byName.size}`);
    return;
  }

  if (cmd !== "products") {
    console.error("usage: wix-import.mjs <categories|products> [--only folder] [--limit N] [--dry-run]");
    process.exit(1);
  }

  const { byName: catByName } = await fetchCategories(client);
  const allProductsId = catByName.get("Tất cả sản phẩm")?.id;
  const log = await loadLog();

  const folders = (await listFolders()).filter((f) => !only || f === only);
  let done = 0;
  let skipped = 0;
  let failed = 0;

  for (const folder of folders) {
    const data = JSON.parse(await readFile(path.join(ROOT, folder, "products.json"), "utf8"));
    for (const p of data.products || []) {
      if (p.error || !p.name) continue;
      const key = `${folder}::${p.sourceUrl}`;
      if (log.products[key]) {
        skipped++;
        continue;
      }
      if (limit && done >= limit) break;
      if (dryRun) {
        console.log(`  [dry] ${folder} | ${p.name} -> ${targetCategory(p.name, folder)}`);
        done++;
        continue;
      }
      try {
        const { productId, catName } = await importProduct(client, p, folder, catByName, allProductsId);
        log.products[key] = { productId, catName, name: p.name };
        done++;
        if (done % 10 === 0) await saveLog(log);
        console.log(`  [${done}] ${folder} | ${p.name} -> ${catName}`);
      } catch (err) {
        failed++;
        console.log(`  ERR ${folder} | ${p.name}: ${err.message}`);
      }
      await sleep(250);
    }
    if (limit && done >= limit) break;
  }

  if (!dryRun) await saveLog(log);
  console.log(`\nDone. created=${done} skipped(existing)=${skipped} failed=${failed}`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
