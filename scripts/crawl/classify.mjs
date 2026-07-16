// Infer a product TYPE from each crawled product's name and tally counts,
// so we can see whether the live Wix categories cover every product type.
//   NODE_PATH=./node_modules node scripts/crawl/classify.mjs
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve("crawl-data");

// Ordered rules: first match wins (more specific patterns first).
const RULES = [
  ["Nắp bồn cầu", /nắp (rửa|bồn cầu|cơ|điện tử)|washlet|nắp thông minh/i],
  ["Bồn cầu", /bồn cầu|bàn cầu|bệt|xí bệt|xổm|két nước|thùng nước|nắp bệt/i],
  ["Bồn tiểu", /tiểu (nam|treo|nữ)|bồn tiểu|bệ tiểu|vách ngăn tiểu|cảm ứng tiểu/i],
  ["Chậu rửa bát", /chậu (rửa )?bát|chậu bếp|chậu inox|chậu đúc|chậu dập/i],
  ["Chậu bàn đá", /chậu bàn đá/i],
  ["Chậu lavabo (rửa mặt)", /lavabo|chậu rửa mặt|chậu (âm|dương|đặt|treo|bàn)|chậu sứ/i],
  ["Vòi rửa bát", /vòi (rửa )?(bát|chén)|vòi bếp|rửa chén|rửa bát/i],
  ["Vòi lavabo (rửa mặt)", /vòi (rửa mặt|lavabo|chậu|nước lạnh|gật gù)/i],
  ["Sen cây", /sen cây|cây sen|sen tắm đứng/i],
  ["Sen tắm", /sen (tắm|âm tường|cầm tay|gắn tường)|bộ sen|vòi sen|vòi hoa sen|hoa sen|củ sen|bát sen|dây sen|tay sen/i],
  ["Bồn tắm", /bồn tắm|bồn massage|bồn ngâm/i],
  ["Bình nóng lạnh", /bình nóng lạnh|máy (nước )?nóng|thái dương năng/i],
  ["Gương", /gương/i],
  ["Bộ tủ chậu", /tủ (chậu|lavabo|gương)|bộ tủ/i],
  ["Gạch", /gạch/i],
  [
    "Phụ kiện phòng tắm",
    /vòi xịt|xi phông|xiphong|bộ xả|van (khóa|góc|cấp|t |xả|tiểu|chia)|van t\b|chia nước|phễu thoát|thoát sàn|cầu chắn rác|chắn rác|co chữ|ống xả|bộ thoát|dây cấp|máy sấy tay|móc (áo|khăn|giấy|treo)|giá (treo|để)|lô giấy|hộp giấy|kệ (gương|góc|xà phòng|kính)|thanh (vắt|treo)|vắt khăn|kệ|siphon|ga thoát|bộ phụ kiện|đầu chờ|củ chờ|vòi lạnh|t cầu|dây cấp nước/i,
  ],
];

const classify = (name) => {
  const n = (name || "").normalize("NFC");
  for (const [type, re] of RULES) if (re.test(n)) return type;
  return "Khác / chưa phân loại";
};

const main = async () => {
  const dirs = await readdir(ROOT, { withFileTypes: true });
  const byType = new Map(); // type -> { total, sources: Map(folder->count) }
  const perFolder = {}; // folder -> Map(type->count)

  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const jsonPath = path.join(ROOT, d.name, "products.json");
    try {
      await stat(jsonPath);
    } catch {
      continue;
    }
    const data = JSON.parse(await readFile(jsonPath, "utf8"));
    perFolder[d.name] = new Map();
    for (const p of data.products || []) {
      if (p.error || !p.name) continue;
      const type = classify(p.name);
      if (!byType.has(type)) byType.set(type, { total: 0, sources: new Map() });
      const t = byType.get(type);
      t.total++;
      t.sources.set(d.name, (t.sources.get(d.name) || 0) + 1);
      perFolder[d.name].set(type, (perFolder[d.name].get(type) || 0) + 1);
    }
  }

  const typesSorted = [...byType.entries()].sort((a, b) => b[1].total - a[1].total);

  console.log("=== PRODUCT TYPES ACROSS ALL CRAWLED DATA ===\n");
  for (const [type, info] of typesSorted) {
    const src = [...info.sources.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([f, c]) => `${f}:${c}`)
      .join(", ");
    console.log(`${String(info.total).padStart(4)}  ${type}`);
    console.log(`      ${src}`);
  }

  console.log("\n=== TDM FOLDERS BREAKDOWN (mixed catalogs) ===\n");
  for (const folder of Object.keys(perFolder).filter((f) => f.startsWith("tdm-"))) {
    const rows = [...perFolder[folder].entries()].sort((a, b) => b[1] - a[1]);
    console.log(`${folder}:`);
    rows.forEach(([t, c]) => console.log(`   ${String(c).padStart(3)}  ${t}`));
    console.log();
  }

  const out = typesSorted.map(([type, info]) => ({
    type,
    total: info.total,
    sources: Object.fromEntries(info.sources),
  }));
  await writeFile(path.resolve("crawl-data/product-types.json"), JSON.stringify(out, null, 2), "utf8");
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
