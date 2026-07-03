"use client";

import { useMemo, useState } from "react";
import { IoSearchOutline } from "react-icons/io5";
import { Input } from "@/components/ui/Field";
import type { ProductOption } from "@/app/admin/types";

/**
 * Searchable multi-select for picking which products a flash-sale campaign
 * targets. Mirrors CategoryMultiSelect but scales to more items via search +
 * a scrollable checkbox list.
 */
const ProductMultiSelect = ({
  options,
  value,
  onChange,
}: {
  options: ProductOption[];
  value: string[];
  onChange: (ids: string[]) => void;
}) => {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? options.filter((o) => o.name.toLowerCase().includes(q)) : options;
  }, [options, search]);

  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id]
    );

  return (
    <div className="rounded-md border border-stone-300">
      <div className="relative border-b border-stone-200 p-2">
        <IoSearchOutline className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Tìm sản phẩm…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="max-h-56 overflow-y-auto p-1">
        {options.length === 0 && (
          <p className="px-3 py-4 text-center text-sm text-gray-400">
            Chưa có sản phẩm
          </p>
        )}
        {options.length > 0 && filtered.length === 0 && (
          <p className="px-3 py-4 text-center text-sm text-gray-400">
            Không tìm thấy sản phẩm
          </p>
        )}
        {filtered.map((o) => {
          const on = value.includes(o.id);
          return (
            <label
              key={o.id}
              className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-stone-50"
            >
              <input
                type="checkbox"
                checked={on}
                onChange={() => toggle(o.id)}
                className="h-4 w-4 rounded border-stone-300 text-primary focus:ring-primary"
              />
              <span className="flex-1">{o.name}</span>
            </label>
          );
        })}
      </div>
      {value.length > 0 && (
        <div className="border-t border-stone-200 px-3 py-2 text-xs text-gray-500">
          Đã chọn {value.length} sản phẩm
        </div>
      )}
    </div>
  );
};

export default ProductMultiSelect;
