"use client";

import { products } from "@wix/stores";
import { useEffect, useState } from "react";

const CustomizeProducts = ({
  productId,
  variants,
  productOptions,
}: {
  productId: string;
  variants: products.Variant[];
  productOptions: products.ProductOption[];
}) => {
  const [selectedOptions, setSelectedOptions] = useState<{
    [key: string]: string;
  }>({});
  const [selectedVariant, setSelectedVariant] = useState<products.Variant>();

  useEffect(() => {
    const variant = variants.find((v) => {
      const variantChoices = v.choices;
      if (!variantChoices) return false;
      return Object.entries(selectedOptions).every(
        ([key, value]) => variantChoices[key] === value
      );
    });
    setSelectedVariant(variant);
  }, [selectedOptions, variants]);

  const handleOptionSelect = (optionType: string, choice: string) => {
    setSelectedOptions((prev) => ({ ...prev, [optionType]: choice }));
  };

  // Untracked inventory ("còn hàng" without a quantity) has inStock=true and
  // no quantity — only an explicit out-of-stock signal disables a choice.
  const variantHasStock = (variant: products.Variant): boolean => {
    const stock = variant.stock;
    if (!stock) return true;
    if (stock.trackQuantity) return (stock.quantity ?? 0) > 0;
    return stock.inStock !== false;
  };

  const isVariantInStock = (choices: { [key: string]: string }) => {
    return variants.some((variant) => {
      const variantChoices = variant.choices;
      if (!variantChoices) return false;

      return (
        Object.entries(choices).every(
          ([key, value]) => variantChoices[key] === value
        ) && variantHasStock(variant)
      );
    });
  };

  const allOptionsSelected =
    Object.keys(selectedOptions).length === productOptions.length;
  const selectedOutOfStock =
    allOptionsSelected && !isVariantInStock(selectedOptions);

  return (
    <div className="flex flex-col gap-6">
      {productOptions.map((option) => (
        <div className="flex flex-col gap-4" key={option.name}>
          <h4 className="font-medium">Chọn {option.name}</h4>
          <ul className="flex items-center flex-wrap gap-3">
            {option.choices?.map((choice) => {
              const disabled = !isVariantInStock({
                ...selectedOptions,
                [option.name!]: choice.description!,
              });

              const selected =
                selectedOptions[option.name!] === choice.description;

              const clickHandler = disabled
                ? undefined
                : () => handleOptionSelect(option.name!, choice.description!);

              return option.name === "Color" ? (
                <li key={choice.description}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={clickHandler}
                    title={choice.description}
                    aria-label={`Màu ${choice.description}${
                      disabled ? " (hết hàng)" : ""
                    }`}
                    aria-pressed={selected}
                    className="w-11 h-11 flex items-center justify-center rounded-full disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <span
                      className={`w-8 h-8 rounded-full ring-1 ring-gray-300 relative overflow-hidden ${
                        selected ? "ring-2 ring-primary ring-offset-2" : ""
                      }`}
                      style={{ backgroundColor: choice.value }}
                    >
                      {disabled && (
                        <span className="absolute w-full h-[2px] bg-red-500 rotate-45 top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
                      )}
                    </span>
                  </button>
                </li>
              ) : (
                <li key={choice.description}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={clickHandler}
                    aria-pressed={selected}
                    className={`min-h-[44px] rounded-md py-1 px-4 text-sm ring-1 transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                      selected
                        ? "bg-primary text-white ring-primary"
                        : disabled
                        ? "bg-stone-100 text-gray-400 ring-stone-200"
                        : "bg-white text-primary ring-primary hover:bg-primary/5"
                    }`}
                  >
                    {choice.description}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {selectedOutOfStock && (
        <p className="text-sm text-red-600" role="status">
          Tạm hết hàng - liên hệ để được tư vấn.
        </p>
      )}
    </div>
  );
};

export default CustomizeProducts;
