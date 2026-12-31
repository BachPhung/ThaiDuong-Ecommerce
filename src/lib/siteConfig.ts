const rawBaseUrl = process.env.NEXT_PUBLIC_BASE_URL;

// Fail fast: a production build without the real domain would silently emit
// canonical/sitemap/robots URLs pointing at localhost — Google would index the
// wrong host for every page. A broken build is cheaper than a wrong canonical.
if (!rawBaseUrl && process.env.NODE_ENV === "production") {
  throw new Error(
    "NEXT_PUBLIC_BASE_URL chưa được cấu hình. Đặt biến môi trường này " +
      "(ví dụ https://thaiduong.pages.dev) trong Cloudflare Pages / môi trường build " +
      "trước khi build production."
  );
}

/** Site base URL, no trailing slash. Dev falls back to localhost. */
export const BASE_URL = (rawBaseUrl || "http://localhost:3000").replace(
  /\/+$/,
  ""
);

/** Host shown to visitors (no protocol), always in step with BASE_URL. */
export const SITE_HOST = new URL(BASE_URL).host;

export const SITE_NAME = "Thái Dương";

/**
 * Absolute, RFC-3986-encoded URL for a site-relative path. Vietnamese
 * diacritics in paths/queries are percent-encoded by the URL serializer.
 */
export const absoluteUrl = (path: string): string =>
  new URL(path, BASE_URL).href;
