export type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string };

export type CategoryOption = {
  id: string;
  name: string;
  slug: string;
};

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  price: number | null;
  discountedPrice: number | null;
  sku: string;
  brand: string;
  description: string;
  visible: boolean;
  imageUrl: string | null;
  categoryIds: string[];
};

export type ProductFormInput = {
  name: string;
  price: number;
  discountType?: "AMOUNT" | "PERCENT" | "";
  discountValue?: number;
  sku?: string;
  brand?: string;
  description?: string;
  visible: boolean;
  imageUrls: string[];
  categoryIds: string[];
};

export type BulkRowResult = {
  name: string;
  success: boolean;
  error?: string;
};
