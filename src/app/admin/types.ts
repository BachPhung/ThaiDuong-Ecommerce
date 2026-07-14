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

export type ProductImage = {
  /** Wix media item id (null when the item only has a URL). */
  id: string | null;
  url: string;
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
  /** Availability toggle — no quantity tracking, just còn hàng / hết hàng. */
  inStock: boolean;
  imageUrl: string | null;
  /** All media items, in display order (first = main image). */
  images: ProductImage[];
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
  /** Availability toggle; omitted (e.g. bulk add) means còn hàng. */
  inStock?: boolean;
  imageUrls: string[];
  /**
   * Update only: existing media items to keep. Items the admin removed in the
   * form are simply absent. Omit entirely to keep all existing media.
   */
  keepMedia?: ProductImage[];
  categoryIds: string[];
};

export type BulkEditInput = {
  visible?: boolean;
  /** Availability toggle (còn hàng / hết hàng) — no quantity tracking. */
  inStock?: boolean;
  addCategoryIds?: string[];
  removeCategoryIds?: string[];
  /** type NONE clears any existing discount (value is ignored). */
  discount?: { type: "AMOUNT" | "PERCENT" | "NONE"; value: number };
};

export type BulkActionFailure = {
  id: string;
  error: string;
};

export type BulkActionSummary = {
  total: number;
  succeeded: number;
  failures: BulkActionFailure[];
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
