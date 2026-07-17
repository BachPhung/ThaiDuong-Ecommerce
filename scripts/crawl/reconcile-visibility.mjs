// Reconcile sen-cây visibility to: priced versions VISIBLE, price-less ("Liên
// hệ") duplicate stubs HIDDEN. Records prior visibility to a backup for undo.
//   node scripts/crawl/reconcile-visibility.mjs           # apply
//   node scripts/crawl/reconcile-visibility.mjs --restore # undo from backup
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ApiKeyStrategy, createClient } from "@wix/sdk";
import { productsV3 } from "@wix/stores";

const BACKUP = path.resolve("crawl-data/visibility-reconcile-backup.json");

// Priced products that must be VISIBLE (undo earlier hides).
const UNHIDE = [
  "022e2055-b179-4c2e-9051-a9de0d4acd04", // BFV-2015S 17.44M
  "25deedbc-7a57-4b4b-8016-40bb2a50999a", // BFV-615S-8C 14.17M
  "b706f8e7-aba8-46a3-a575-b4c078bdf1aa", // BFV-655T 8.25M (in-19)
  "47d6224b-a843-4ea3-83a9-3cdf89872e39", // BFV-915S 14.14M (in-19)
  "d5f9685c-40ed-45d4-918c-c6452e726daf", // BFV-1115S 4.33M
  "c61e53de-12fb-40f6-a173-82288419bfac", // BFV-1115S-2 7.96M (in-19)
];
// Price-less "Liên hệ" duplicate stubs that must be HIDDEN.
const HIDE = [
  "db23a74a-4eeb-406b-9083-eb857205dd29", // "Vòi Sen Tắm Cây Inax BFV-1115S"
  "92f8c518-9da8-4b2b-b983-5c866acf5b7c", // "Sen tắm cây Inax BFV-2015S"
  "f90f1580-9bbc-470c-9a5c-9478581162ea", // "Vòi Sen Cây Tắm Inax BFV-615S-8C"
  "209df6b9-da7f-47f7-a19a-a724d8ea9f5b", // "Sen tắm cây Inax BFV-655T"
  "bbab3f1f-0f56-49d3-886e-1299de85c6e2", // "Vòi Sen Tắm Cây Inax BFV-915S"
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
  const fetchP = async (id) => {
    const r = await client.productsV3.getProduct(id);
    return r.product ?? r;
  };
  const setVisible = async (id, visible) => {
    const p = await fetchP(id);
    await client.productsV3.updateProduct(id, { revision: p.revision, visible });
    return p;
  };

  if (process.argv.includes("--restore")) {
    const backup = JSON.parse(await readFile(BACKUP, "utf8"));
    for (const b of backup) {
      await setVisible(b.id, b.priorVisible);
      console.log(`restored ${b.id} -> visible=${b.priorVisible}`);
    }
    return;
  }

  const backup = [];
  for (const id of UNHIDE) {
    const p = await setVisible(id, true);
    backup.push({ id, priorVisible: p.visible !== false, name: p.name });
    console.log(`UNHIDE ${id}  "${p.name}"`);
  }
  for (const id of HIDE) {
    const p = await setVisible(id, false);
    backup.push({ id, priorVisible: p.visible !== false, name: p.name });
    console.log(`HIDE   ${id}  "${p.name}"`);
  }
  await writeFile(BACKUP, JSON.stringify(backup, null, 2), "utf8");
  console.log(`\nDone. Un-hid ${UNHIDE.length}, hid ${HIDE.length}. Backup -> ${BACKUP} (--restore to undo).`);
};

main().catch((e) => { console.error(e); process.exit(1); });
