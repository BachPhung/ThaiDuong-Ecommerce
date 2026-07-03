export type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string };

export type CategoryOption = {
  id: string;
  name: string;
  slug: string;
};

export type ProductOption = {
  id: string;
  name: string;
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

// ---------------------------------------------------------------------------
// Flash Sale ("Khuyến mãi nhanh")
// ---------------------------------------------------------------------------

export type DiscountType = "PERCENT" | "AMOUNT";
export type FlashSaleScope = "PRODUCT" | "CATEGORY";
export type FlashSaleStatus = "UPCOMING" | "ONGOING" | "EXPIRED";

export type FlashSale = {
  id: string;
  name: string;
  scope: FlashSaleScope;
  /** Product ids (scope=PRODUCT) or category ids (scope=CATEGORY). */
  targetIds: string[];
  discountType: DiscountType;
  discountValue: number;
  /** ISO 8601 strings. */
  startDate: string;
  endDate: string;
};

export type FlashSaleFormInput = Omit<FlashSale, "id">;
