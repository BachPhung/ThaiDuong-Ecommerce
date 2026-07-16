import { products } from "@wix/stores";

const PAGE_SIZE = 100; // Wix caps each product page at 100 items.
const CONCURRENCY = 3; // Cap in-flight pages: full parallelism trips Cloudflare
// Workers' resource limits ("Worker exceeded resource limits") when many large
// Wix responses land at once; a small pool keeps peak memory/connections low
// while still overlapping the round-trips.

/**
 * Drain a Wix product query to completion.
 *
 * Wix limits each page to 100 items, so a ~700-product catalogue needs ~8
 * pages. The first page reports `totalCount`, so the remaining pages are
 * fetched by offset (`skip`) in small concurrent batches instead of walking
 * the cursor one page at a time. Falls back to sequential cursor paging if
 * `totalCount` is unavailable.
 *
 * Shared by the catalogue cache, the /list page and the search index.
 */
export async function fetchAllProducts(
  query: products.ProductsQueryBuilder
): Promise<products.Product[]> {
  const first = await query.limit(PAGE_SIZE).find();
  const all: products.Product[] = [...first.items];

  // Fallback: no total → walk the cursor sequentially (rare).
  if (first.totalCount == null) {
    let result = first;
    while (result.hasNext()) {
      result = await result.next();
      all.push(...result.items);
    }
    return all;
  }

  const pageCount = Math.ceil(first.totalCount / PAGE_SIZE);
  if (pageCount <= 1) return all;

  // Remaining page offsets (page 2..N), fetched in bounded-concurrency batches.
  const offsets = Array.from({ length: pageCount - 1 }, (_, i) => (i + 1) * PAGE_SIZE);
  for (let i = 0; i < offsets.length; i += CONCURRENCY) {
    const batch = offsets.slice(i, i + CONCURRENCY);
    const pages = await Promise.all(
      batch.map((skip) => query.skip(skip).limit(PAGE_SIZE).find())
    );
    for (const page of pages) all.push(...page.items);
  }
  return all;
}
