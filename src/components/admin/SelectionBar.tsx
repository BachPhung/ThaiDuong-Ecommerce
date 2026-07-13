"use client";

import { IoCreateOutline, IoTrashOutline } from "react-icons/io5";
import Button from "@/components/ui/Button";

/** Floating bottom action bar shown while products are selected in the table. */
const SelectionBar = ({
  count,
  outsideFilterCount,
  disabled,
  onClear,
  onEdit,
  onDelete,
}: {
  count: number;
  outsideFilterCount: number;
  disabled: boolean;
  onClear: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) => {
  if (count === 0) return null;

  return (
    <div
      role="toolbar"
      aria-label="Thao tác với sản phẩm đã chọn"
      className="fixed bottom-4 left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 shadow-lg"
    >
      <span className="text-sm font-medium text-gray-800">
        Đã chọn {count}
        {outsideFilterCount > 0 && ` (${outsideFilterCount} ngoài kết quả lọc)`}
      </span>
      <Button variant="ghost" onClick={onClear} disabled={disabled}>
        Bỏ chọn
      </Button>
      <Button variant="secondary" onClick={onEdit} disabled={disabled}>
        <IoCreateOutline /> Sửa hàng loạt
      </Button>
      <Button variant="danger" onClick={onDelete} disabled={disabled}>
        <IoTrashOutline /> Xoá
      </Button>
    </div>
  );
};

export default SelectionBar;
