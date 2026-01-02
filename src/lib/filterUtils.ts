import { products } from "@wix/stores";
import { FilterConfig } from "@/components/Filter";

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
  {
    key: "productType",
    label: "Loại sản phẩm",
    getValue: (product) => product.productType,
  },
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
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

  const productOptionFilters = extractProductOptionsAsFilters(productsData);
  filters.push(...productOptionFilters);

  return filters;
}

export { generateDynamicFilters, slugify };
