/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    // Wix CDN resizes/encodes images on the fly (see src/lib/wixImageLoader.ts).
    // Required on Cloudflare Pages where next/image's default optimizer is unavailable.
    loader: "custom",
    loaderFile: "./src/lib/wixImageLoader.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "static.wixstatic.com",
      },
    ],
  },
};

export default nextConfig;
