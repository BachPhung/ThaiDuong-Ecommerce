import { products } from "@wix/stores";

const PAGE_SIZE = 100;

/**
 * Drain a Wix product query to completion (the API caps each page at 100
 * items). Shared by the /list page, ProductList and the /api/search route so
 * the pagination loop lives in exactly one place.
 */
export async function fetchAllProducts(
  query: products.ProductsQueryBuilder
): Promise<products.Product[]> {
  const all: products.Product[] = [];
  let result = await query.limit(PAGE_SIZE).find();
  all.push(...result.items);
  while (result.hasNext()) {
    result = await result.next();
    all.push(...result.items);
  }
  return all;
}
