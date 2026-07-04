import ProductsClient from "@/components/admin/ProductsClient";
import { listCategoriesAction, listProductsAction } from "@/app/admin/actions";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const [productsRes, categoriesRes] = await Promise.all([
    listProductsAction(),
    listCategoriesAction(),
  ]);

  const products = productsRes.success ? productsRes.data : [];
  const categories = categoriesRes.success ? categoriesRes.data : [];
  const error = !productsRes.success
    ? productsRes.error
    : !categoriesRes.success
    ? categoriesRes.error
    : null;

  return (
    <>
      {error && (
        <div className="mx-auto mb-4 max-w-6xl rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Lỗi tải dữ liệu: {error}
        </div>
      )}
      <ProductsClient initialProducts={products} categories={categories} />
    </>
  );
}
