import FlashSalesClient from "@/components/admin/FlashSalesClient";
import { listCategoriesAction, listProductsAction } from "@/app/admin/actions";
import { listFlashSalesAction } from "@/app/admin/flash-sales/actions";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function AdminFlashSalesPage() {
  const [campaignsRes, categoriesRes, productsRes] = await Promise.all([
    listFlashSalesAction(),
    listCategoriesAction(),
    listProductsAction(),
  ]);

  const campaigns = campaignsRes.success ? campaignsRes.data : [];
  const categories = categoriesRes.success ? categoriesRes.data : [];
  const products = productsRes.success
    ? productsRes.data.map((p) => ({ id: p.id, name: p.name }))
    : [];

  const error = !campaignsRes.success
    ? campaignsRes.error
    : !categoriesRes.success
    ? categoriesRes.error
    : !productsRes.success
    ? productsRes.error
    : null;

  return (
    <>
      {error && (
        <div className="mx-auto mb-4 max-w-6xl rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Lỗi tải dữ liệu: {error}
        </div>
      )}
      <FlashSalesClient
        initialCampaigns={campaigns}
        categories={categories}
        products={products}
      />
    </>
  );
}
