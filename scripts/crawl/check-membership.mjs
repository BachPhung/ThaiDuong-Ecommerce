// Read-only root-cause probe. Paginates listItemsInCategory (the app's
// getCategoryItemIds does NOT paginate) to get the TRUE membership of
// "Tất cả sản phẩm" and the sen category, and checks whether the 19 new
// sen-cây products are members. Cache-independent.
//   node scripts/crawl/check-membership.mjs
import { readFile } from "node:fs/promises";
import { createClient, OAuthStrategy } from "@wix/sdk";
import { products } from "@wix/stores";
import { categories } from "@wix/categories";

const loadEnv = async () => {
  for (const f of [".env.local", ".env"]) {
    try {
      for (const l of (await readFile(f, "utf8")).split("\n")) {
        const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.+?)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    } catch {}
  }
};

const CHECK = {
  "BFV-70S (new)": "6754d900-823d-48dc-8369-c0ba23185b4f",
  "BFV-CL3 (new)": "83043f94-737f-44cc-b611-a9fe980c9a6d",
  "BFV-655T Cao Cấp (new)": "b706f8e7-aba8-46a3-a575-b4c078bdf1aa",
  "STUB BFV-655T (pre-existing)": "209df6b9-da7f-47f7-a19a-a724d8ea9f5b",
  "BFV-635S (old-8)": "a4b00a84-bf35-40a0-9885-dce2993c27f5",
};

const main = async () => {
  await loadEnv();
  const c = createClient({
    modules: { products, categories },
    auth: OAuthStrategy({
      clientId: process.env.NEXT_PUBLIC_WIX_CLIENT_ID,
      tokens: { refreshToken: { role: "visitor", value: "" }, accessToken: { value: "", expiresAt: 0 } },
    }),
  });

  for (const slug of ["tat-ca-san-pham", "sen-vòi-phòng-tắm"]) {
    const res = await c.products.getCollectionBySlug(slug);
    const id = res.collection?._id;
    const name = res.collection?.name;

    // What the APP sees (single call, no paging):
    const first = await c.categories.listItemsInCategory(
      id, { appNamespace: "@wix/stores" }, { includeItemsFromSubcategories: true }
    );
    const appIds = new Set((first.items ?? []).map((i) => i.catalogItemId).filter(Boolean));

    // TRUE membership (paginate via offset).
    const allIds = new Set();
    let offset = 0;
    for (let i = 0; i < 40; i++) {
      const page = await c.categories.listItemsInCategory(
        id, { appNamespace: "@wix/stores" },
        { includeItemsFromSubcategories: true, paging: { limit: 100, offset } }
      );
      const items = page.items ?? [];
      items.forEach((it) => it.catalogItemId && allIds.add(it.catalogItemId));
      if (items.length < 100) break;
      offset += 100;
    }

    console.log(`\n=== "${name}" (${slug}) id=${id} ===`);
    console.log(`   app single-call members = ${appIds.size}   |   TRUE members (paginated) = ${allIds.size}`);
    for (const [label, pid] of Object.entries(CHECK)) {
      console.log(`   ${allIds.has(pid) ? "IN " : "OUT"} (app: ${appIds.has(pid) ? "in100" : "not"})  ${label}`);
    }
  }
};

main().catch((e) => { console.error(e); process.exit(1); });
