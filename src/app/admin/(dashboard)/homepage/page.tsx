import HomepageRailsAdmin from "@/components/admin/HomepageRailsAdmin";
import { getHomepageConfig } from "@/lib/homepageConfigRepo";
import { getCategoriesList } from "@/lib/productCatalog";

export const runtime = "edge";
// Same reason as the storefront homepage: without this, Next wraps each Wix
// request in two cache requests that fail on Cloudflare Pages yet still count
// against the Worker subrequest limit.
export const fetchCache = "force-no-store";

/**
 * Admin › Trang chủ — configure the homepage product rails. Lives inside the
 * (dashboard) group so it shares the admin sidebar with Sản phẩm / Khuyến mãi.
 * Access is gated by middleware (redirects to /admin/login without a session).
 */
export default async function AdminHomepagePage() {
  const [config, categories] = await Promise.all([
    getHomepageConfig(),
    getCategoriesList(),
  ]);
  const collections = categories
    .filter((c) => c.slug && c.name)
    .map((c) => ({ slug: c.slug, name: c.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));

  return <HomepageRailsAdmin initialConfig={config} collections={collections} />;
}
