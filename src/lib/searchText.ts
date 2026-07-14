/**
 * Diacritic-insensitive search matching for Vietnamese product names.
 * "gach" must match "Gạch ốp lát", "thiet bi" must match "Thiết bị vệ sinh".
 *
 * Single source of truth for search normalization — used by the /list page
 * server filtering and the /api/search suggestion endpoint.
 */

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritics
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

/** Substring match after normalization; every word of the query must appear. */
export function matchesSearch(
  text: string | null | undefined,
  query: string
): boolean {
  if (!text) return false;
  const haystack = normalizeSearchText(text);
  const words = normalizeSearchText(query).split(" ").filter(Boolean);
  if (words.length === 0) return false;
  return words.every((word) => haystack.includes(word));
}

/** Lightweight product DTO returned by /api/search for the preview dropdown. */
export type SearchSuggestion = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  price: number | null;
  discountedPrice: number | null;
};

/** Runtime guard so the client never trusts the API response blindly. */
export function isSearchSuggestion(value: unknown): value is SearchSuggestion {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    typeof v.slug === "string" &&
    (v.imageUrl === null || typeof v.imageUrl === "string") &&
    (v.price === null || typeof v.price === "number") &&
    (v.discountedPrice === null || typeof v.discountedPrice === "number")
  );
}
