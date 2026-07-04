/**
 * Convert arbitrary text (incl. Vietnamese) into a URL-safe ASCII slug:
 * lowercase, strip diacritics, đ -> d, non-alphanumerics -> single hyphens.
 * Idempotent: slugify(slugify(x)) === slugify(x), so it is safe to use for
 * redirect canonicalization without looping.
 *
 * Single source of truth — imported by the storefront, admin, and middleware.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritics
    .replace(/[đ]/g, "d") // đ -> d
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
