"use client";

import { useRef, useState } from "react";
import { IoAddOutline, IoTrashOutline } from "react-icons/io5";
import Drawer from "@/components/ui/Drawer";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { Input, Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { bulkCreateProductsAction } from "@/app/admin/actions";
import type {
  BulkRowResult,
  CategoryOption,
  ProductFormInput,
} from "@/app/admin/types";

type Row = {
  id: number;
  name: string;
  price: string;
  sku: string;
  categoryId: string;
  imageUrl: string;
};

const makeRow = (id: number): Row => ({
  id,
  name: "",
  price: "",
  sku: "",
  categoryId: "",
  imageUrl: "",
});

const BulkAddGrid = ({
  open,
  onClose,
  categories,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  categories: CategoryOption[];
  onSaved: () => void;
}) => {
  const idRef = useRef(0);
  const nextId = () => (idRef.current += 1);
  const [rows, setRows] = useState<Row[]>(() => [
    makeRow(nextId()),
    makeRow(nextId()),
  ]);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<BulkRowResult[] | null>(null);
  const toast = useToast();

  const update = (i: number, key: keyof Row, val: string) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [key]: val } : row)));
  const addRow = () => setRows((r) => [...r, makeRow(nextId())]);
  const removeRow = (i: number) =>
    setRows((r) => (r.length > 1 ? r.filter((_, idx) => idx !== i) : r));

  const submit = async () => {
    const filled = rows.filter((r) => r.name.trim());
    if (filled.length === 0) {
      toast({ type: "error", message: "Chưa có dòng nào có tên sản phẩm" });
      return;
    }
    const inputs: ProductFormInput[] = filled.map((r) => ({
      name: r.name.trim(),
      price: Number(r.price) || 0,
      visible: true,
      sku: r.sku.trim(),
      imageUrls: r.imageUrl.trim() ? [r.imageUrl.trim()] : [],
      categoryIds: r.categoryId ? [r.categoryId] : [],
    }));

    setSaving(true);
    setResults(null);
    const res = await bulkCreateProductsAction(inputs);
    setSaving(false);

    if (!res.success) {
      toast({ type: "error", message: res.error });
      return;
    }
    setResults(res.data);
    const ok = res.data.filter((r) => r.success).length;
    toast({
      type: ok === res.data.length ? "success" : "error",
      message: `Đã tạo ${ok}/${res.data.length} sản phẩm`,
    });
    if (ok > 0) onSaved();
    if (ok === res.data.length) {
      setRows([makeRow(nextId()), makeRow(nextId())]);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Thêm nhiều sản phẩm"
      footer={
        <div className="flex items-center justify-between">
          <Button variant="secondary" onClick={addRow} disabled={saving}>
            <IoAddOutline /> Thêm dòng
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Đóng
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving && <Spinner />} Lưu tất cả
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-xs text-gray-500">
          Nhập nhanh nhiều sản phẩm. Chỉ cần tên + giá; ảnh dán bằng URL.
        </p>
        {rows.map((row, i) => (
          <div
            key={row.id}
            className="flex flex-col gap-2 rounded-lg border border-stone-200 p-3"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-400">#{i + 1}</span>
              <Input
                placeholder="Tên sản phẩm *"
                value={row.name}
                onChange={(e) => update(i, "name", e.target.value)}
              />
              <button
                type="button"
                aria-label="Xoá dòng"
                onClick={() => removeRow(i)}
                className="rounded p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600"
              >
                <IoTrashOutline />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input
                type="number"
                min={0}
                placeholder="Giá (₫)"
                value={row.price}
                onChange={(e) => update(i, "price", e.target.value)}
              />
              <Input
                placeholder="SKU"
                value={row.sku}
                onChange={(e) => update(i, "sku", e.target.value)}
              />
              <Select
                value={row.categoryId}
                onChange={(e) => update(i, "categoryId", e.target.value)}
              >
                <option value="">— Danh mục —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <Input
              placeholder="Link ảnh (URL)"
              value={row.imageUrl}
              onChange={(e) => update(i, "imageUrl", e.target.value)}
            />
          </div>
        ))}

        {results && results.some((r) => !r.success) && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <p className="mb-1 font-medium">Một số dòng lỗi:</p>
            <ul className="list-disc pl-4">
              {results
                .filter((r) => !r.success)
                .map((r, i) => (
                  <li key={i}>
                    {r.name}: {r.error}
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    </Drawer>
  );
};

export default BulkAddGrid;
