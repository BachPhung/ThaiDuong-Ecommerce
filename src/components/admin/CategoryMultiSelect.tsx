"use client";

import type { CategoryOption } from "@/app/admin/types";

const CategoryMultiSelect = ({
  options,
  value,
  onChange,
}: {
  options: CategoryOption[];
  value: string[];
  onChange: (ids: string[]) => void;
}) => {
  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id]
    );

  return (
    <div className="flex flex-wrap gap-2 rounded-md border border-stone-300 p-2">
      {options.length === 0 && (
        <span className="px-1 py-0.5 text-sm text-gray-400">
          Chưa có danh mục
        </span>
      )}
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(o.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              on
                ? "bg-primary text-white"
                : "bg-stone-100 text-gray-600 hover:bg-stone-200"
            }`}
          >
            {o.name}
          </button>
        );
      })}
    </div>
  );
};

export default CategoryMultiSelect;
