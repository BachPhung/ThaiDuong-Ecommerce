// Set visible=false on the priced duplicate sen-cây products, keeping the
// "Liên hệ" (price-hidden) counterparts. Reversible: writes a backup of prior
// visibility to crawl-data/hidden-dupes-backup.json so it can be undone.
//   node scripts/crawl/hide-dupes.mjs           # hide
//   node scripts/crawl/hide-dupes.mjs --restore # un-hide from backup
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { productsV3 } from "@wix/stores";

const BACKUP = path.resolve("crawl-data/hidden-dupes-backup.json");

// Priced duplicates to hide (keep the "Liên hệ" version of the same model).
const TO_HIDE = [
  { id: "022e2055-b179-4c2e-9051-a9de0d4acd04", note: "BFV-2015S priced -> keep stub 92f8c518" },
  { id: "25deedbc-7a57-4b4b-8016-40bb2a50999a", note: "BFV-615S-8C priced -> keep stub f90f1580" },
  { id: "b706f8e7-aba8-46a3-a575-b4c078bdf1aa", note: "BFV-655T priced -> keep stub 209df6b9" },
  { id: "47d6224b-a843-4ea3-83a9-3cdf89872e39", note: "BFV-915S priced -> keep stub bbab3f1f" },
  { id: "d5f9685c-40ed-45d4-918c-c6452e726daf", note: "BFV-1115S priced base -> keep stub db23a74a" },
  { id: "c61e53de-12fb-40f6-a173-82288419bfac", note: "BFV-1115S-2 priced (diff price 7.96M) -> keep stub db23a74a" },
];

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

const main = async () => {
  await loadEnv();
  const client = createClient({
    modules: { productsV3 },
    auth: ApiKeyStrategy({ apiKey: process.env.WIX_API_KEY, siteId: process.env.WIX_SITE_ID }),
  });
  const restore = process.argv.includes("--restore");

  const fetchProduct = async (id) => {
    const res = await client.productsV3.getProduct(id);
    return res.product ?? res;
  };

  if (restore) {
    const backup = JSON.parse(await readFile(BACKUP, "utf8"));
    for (const b of backup) {
      const product = await fetchProduct(b.id);
      await client.productsV3.updateProduct(b.id, { revision: product.revision, visible: b.priorVisible });
      console.log(`restored ${b.id} -> visible=${b.priorVisible}  "${product.name}"`);
    }
    return;
  }

  const backup = [];
  for (const { id, note } of TO_HIDE) {
    const product = await fetchProduct(id);
    backup.push({ id, priorVisible: product.visible, name: product.name, note });
    await client.productsV3.updateProduct(id, { revision: product.revision, visible: false });
    console.log(`HID  ${id}  "${product.name}"  (${note})`);
  }
  await writeFile(BACKUP, JSON.stringify(backup, null, 2), "utf8");
  console.log(`\nHidden ${TO_HIDE.length} products. Backup -> ${BACKUP} (run with --restore to undo).`);
};

main().catch((e) => { console.error(e); process.exit(1); });
