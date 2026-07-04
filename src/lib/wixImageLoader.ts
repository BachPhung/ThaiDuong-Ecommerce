type WixLoaderArgs = { src: string; width: number; quality?: number };

/**
 * Custom next/image loader that offloads resizing + format conversion to Wix's
 * own image CDN. next/image's built-in optimizer (`/_next/image`) does not run
 * on Cloudflare Pages, so instead we rewrite Wix media URLs to request the exact
 * display width — Wix serves a right-sized, auto-encoded (WebP/AVIF via
 * `enc_auto`) image. `fit` preserves the whole image (no crop); CSS object-fit
 * handles final framing. Non-Wix sources (local assets, fallbacks) pass through.
 */
export default function wixImageLoader({
  src,
  width,
  quality,
}: WixLoaderArgs): string {
  if (!src.includes("static.wixstatic.com/media/")) return src;
  const q = quality ?? 80;
  // Drop any existing transform segment so we control the requested size.
  const base = src.split("/v1/")[0];
  const fileName = base.slice(base.lastIndexOf("/") + 1);
  return `${base}/v1/fit/w_${width},h_${width},q_${q},enc_auto/${fileName}`;
}
