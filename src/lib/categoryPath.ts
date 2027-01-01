/**
 * Pure helpers to derive a category breadcrumb path from the Wix categories
 * tree. Shared by the list page (path from a slug) and the product page (path
 * from a product's collectionIds).
 */

type CategoryNode = {
  _id?: string | null;
  name?: string | null;
  slug?: string | null;
  parentCategory?: { _id?: string | null } | null;
};

export type CategoryCrumb = { name: string; slug: string };

/** Slug of the store's catch-all category, which Wix puts every product in. */
export const ALL_PRODUCTS_SLUG = "tat-ca-san-pham";

/** Ancestor-to-self path for a category id, e.g. [Parent, Child]. */
export function buildCategoryPath(
  all: CategoryNode[],
  startId: string | null | undefined
): CategoryCrumb[] {
  const byId = new Map(all.map((c) => [c._id, c]));
  const path: CategoryCrumb[] = [];
  const seen = new Set<string>();
  let node = startId ? byId.get(startId) : undefined;
  while (node?._id && !seen.has(node._id)) {
    seen.add(node._id);
    path.unshift({ name: node.name || "", slug: node.slug || "" });
    const parentId = node.parentCategory?._id;
    node = parentId ? byId.get(parentId) : undefined;
  }
  return path;
}

/** Category id for a category slug. */
export function categoryIdBySlug(
  all: CategoryNode[],
  slug: string
): string | null {
  return all.find((c) => c.slug === slug)?._id ?? null;
}

/**
 * Choose the most specific category id for a product from its collectionIds:
 * ignore the catch-all "Tất cả sản phẩm" when possible, then prefer the
 * deepest (a category that has a parent) over a root.
 */
export function pickProductCategoryId(
  all: CategoryNode[],
  collectionIds: string[] | undefined
): string | null {
  const matched = (collectionIds ?? [])
    .map((id) => all.find((c) => c._id === id))
    .filter((c): c is CategoryNode => Boolean(c));
  if (matched.length === 0) return null;

  const nonAll = matched.filter((c) => c.slug !== ALL_PRODUCTS_SLUG);
  const pool = nonAll.length ? nonAll : matched;
  const deepestFirst = [...pool].sort(
    (a, b) => (b.parentCategory?._id ? 1 : 0) - (a.parentCategory?._id ? 1 : 0)
  );
  return deepestFirst[0]?._id ?? null;
}
