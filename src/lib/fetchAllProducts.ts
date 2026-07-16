import { products } from "@wix/stores";

const PAGE_SIZE = 100; // Wix caps each product page at 100 items.

/**
 * Drain a Wix product query to completion.
 *
 * Wix limits each page to 100 items, so a ~700-product catalogue needs ~8
 * pages. The first page also reports `totalCount`, which lets us fire the
 * remaining pages *in parallel* (via `skip`) instead of walking the cursor one
 * page at a time — turning ~8 sequential round-trips (several seconds) into
 * roughly one. Falls back to sequential cursor paging if `totalCount` is
 * unavailable.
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

  // Pages 2..N fetched concurrently by offset; order is preserved by index.
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) =>
      query
        .skip((i + 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .find()
    )
  );
  for (const page of rest) all.push(...page.items);
  return all;
}
