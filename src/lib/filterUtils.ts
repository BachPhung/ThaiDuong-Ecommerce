import { products } from "@wix/stores";
import { FilterConfig } from "@/components/Filter";
import { slugify } from "./slug";

type FilterFieldConfig = {
  key: string;
  label: string;
  getValue: (product: products.Product) => string | string[] | undefined;
  formatLabel?: (value: string) => string;
};

const filterFieldConfigs: FilterFieldConfig[] = [
  {
    key: "brand",
    label: "Thương hiệu",
    getValue: (product) => product.brand || [],
  },
];

// ---- Price-range filter -----------------------------------------------------

const PRICE_FILTER_KEY = "price";

type PriceRange = {
  value: string;
  label: string;
  min: number;
  /** Exclusive upper bound; omitted for the open-ended top range. */
  max?: number;
};

const PRICE_RANGES: PriceRange[] = [
  { value: "0-1000000", label: "Dưới 1 triệu", min: 0, max: 1_000_000 },
  {
    value: "1000000-3000000",
    label: "1 – 3 triệu",
    min: 1_000_000,
    max: 3_000_000,
  },
  {
    value: "3000000-5000000",
    label: "3 – 5 triệu",
    min: 3_000_000,
    max: 5_000_000,
  },
  {
    value: "5000000-10000000",
    label: "5 – 10 triệu",
    min: 5_000_000,
    max: 10_000_000,
  },
  { value: "10000000-", label: "Trên 10 triệu", min: 10_000_000 },
];

/** The price a customer sees: sale price when set, else the list price. */
const displayPrice = (product: products.Product): number | null =>
  product.price?.discountedPrice ?? product.price?.price ?? null;

const isInRange = (price: number, range: PriceRange) =>
  price >= range.min && (range.max == null || price < range.max);

/**
 * True when the product's display price falls inside any selected range.
 * "Liên hệ" products (no price) never match a price filter.
 */
function productMatchesPriceRanges(
  product: products.Product,
  selectedValues: string[]
): boolean {
  const price = displayPrice(product);
  if (price == null || price <= 0) return false;
  return PRICE_RANGES.some(
    (range) => selectedValues.includes(range.value) && isInRange(price, range)
  );
}

/** Only ranges that actually contain products become filter options. */
function buildPriceFilter(
  productsData: products.Product[]
): FilterConfig | null {
  const options = PRICE_RANGES.filter((range) =>
    productsData.some((product) => {
      const price = displayPrice(product);
      return price != null && price > 0 && isInRange(price, range);
    })
  ).map(({ value, label }) => ({ value, label }));

  if (options.length === 0) return null;
  return { key: PRICE_FILTER_KEY, label: "Khoảng giá", options };
}

function extractFilterOptions(
  products: products.Product[],
  fieldConfig: FilterFieldConfig
): FilterConfig | null {
  const valuesSet = new Set<string>();

  for (const product of products) {
    const value = fieldConfig.getValue(product);
    if (value) {
      if (Array.isArray(value)) {
        value.forEach((v) => v && valuesSet.add(v));
      } else {
        valuesSet.add(value);
      }
    }
  }

  if (valuesSet.size === 0) {
    return null;
  }

  const options = Array.from(valuesSet)
    .sort((a, b) => a.localeCompare(b, "vi"))
    .map((value) => ({
      value: slugify(value),
      label: fieldConfig.formatLabel ? fieldConfig.formatLabel(value) : value,
      originalValue: value,
    }));

  return {
    key: fieldConfig.key,
    label: fieldConfig.label,
    options,
  };
}

function extractProductOptionsAsFilters(
  products: products.Product[]
): FilterConfig[] {
  const optionsMap = new Map<
    string,
    { label: string; values: Map<string, string> }
  >();

  for (const product of products) {
    if (product.productOptions) {
      for (const option of product.productOptions) {
        if (option.name && option.choices) {
          if (!optionsMap.has(option.name)) {
            optionsMap.set(option.name, {
              label: option.name,
              values: new Map(),
            });
          }

          const optionData = optionsMap.get(option.name)!;
          for (const choice of option.choices) {
            if (choice.value && choice.description) {
              optionData.values.set(
                slugify(choice.value),
                choice.description || choice.value
              );
            }
          }
        }
      }
    }
  }

  const filters: FilterConfig[] = [];
  for (const [name, data] of Array.from(optionsMap.entries())) {
    // A product option literally named "Price" would slugify to the reserved
    // price-range filter key and silently break both filters — skip it.
    if (slugify(name) === PRICE_FILTER_KEY) continue;
    if (data.values.size > 0) {
      filters.push({
        key: slugify(name),
        label: data.label,
        options: Array.from(data.values.entries())
          .sort((a: any, b: any) => a[1].localeCompare(b[1], "vi"))
          .map(([value, label]: any) => ({
            value,
            label,
            originalValue: label,
          })),
      });
    }
  }

  return filters;
}

function generateDynamicFilters(
  productsData: products.Product[]
): FilterConfig[] {
  const filters: FilterConfig[] = [];

  for (const fieldConfig of filterFieldConfigs) {
    const filter = extractFilterOptions(productsData, fieldConfig);
    if (filter) {
      filters.push(filter);
    }
  }

  const priceFilter = buildPriceFilter(productsData);
  if (priceFilter) {
    filters.push(priceFilter);
  }

  const productOptionFilters = extractProductOptionsAsFilters(productsData);
  filters.push(...productOptionFilters);

  return filters;
}

export {
  generateDynamicFilters,
  productMatchesPriceRanges,
  PRICE_FILTER_KEY,
  slugify,
};
