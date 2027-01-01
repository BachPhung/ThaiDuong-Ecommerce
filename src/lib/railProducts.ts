/**
 * Which products a homepage rail shows — pure selection, no I/O, so it can be
 * tested without Wix (see railProducts.test.mjs).
 */

type Identified = { _id?: string | null };

/**
 * `pinnedIds` first (in the given order), then the rest of the rail's
 * candidates in catalogue order, without duplicates, capped at `limit`.
 *
 * `memberIds` narrows the candidates to one collection; `null` means the whole
 * catalogue qualifies. Pinned products are looked up in the whole catalogue, so
 * an admin can pin a product that sits outside the rail's collection.
 */
export function selectRailProducts<T extends Identified>(
  catalogue: readonly T[],
  memberIds: ReadonlySet<string> | null,
  pinnedIds: readonly string[],
  limit: number
): T[] {
  const byId = new Map(catalogue.map((p) => [p._id ?? "", p]));
  const candidates = memberIds
    ? catalogue.filter((p) => memberIds.has(p._id ?? ""))
    : catalogue;

  const seen = new Set<string>();
  return [...pinnedIds.map((id) => byId.get(id)), ...candidates]
    .filter((p): p is T => {
      const id = p?._id ?? "";
      if (!p || !id || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, limit);
}
