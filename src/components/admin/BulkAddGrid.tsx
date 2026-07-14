"use client";

import { useRef, useState } from "react";
import {
  IoAddOutline,
  IoChevronDownOutline,
  IoChevronForwardOutline,
  IoClose,
  IoCloudUploadOutline,
  IoTrashOutline,
} from "react-icons/io5";
import Drawer from "@/components/ui/Drawer";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { Input, Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { uploadImageFiles } from "@/components/ui/ImageUploadControls";
import { bulkCreateProductsAction } from "@/app/admin/actions";
import {
  SpecRowsEditor,
  SpecRowWithId,
} from "@/components/admin/DescriptionEditor";
import { serializeDescription } from "@/lib/productDescription";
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
  /** Images uploaded by dropping/choosing files, already on Wix media. */
  uploadedUrls: string[];
  specs: SpecRowWithId[];
  specsOpen: boolean;
};

const makeRow = (id: number): Row => ({
  id,
  name: "",
  price: "",
  sku: "",
  categoryId: "",
  imageUrl: "",
  uploadedUrls: [],
  specs: [],
  specsOpen: false,
});

const dragHasFiles = (e: React.DragEvent): boolean =>
  Array.from(e.dataTransfer.types).includes("Files");

const filledSpecs = (specs: SpecRowWithId[]): SpecRowWithId[] =>
  specs.filter((s) => s.label.trim() || s.value.trim());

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
  const [uploadingRowIds, setUploadingRowIds] = useState<Set<number>>(
    () => new Set()
  );
  const [dragRowId, setDragRowId] = useState<number | null>(null);
  const filePickRef = useRef<HTMLInputElement>(null);
  const filePickRowRef = useRef<number | null>(null);
  const toast = useToast();

  const setRowUploading = (rowId: number, uploading: boolean) =>
    setUploadingRowIds((prev) => {
      const next = new Set(prev);
      if (uploading) next.add(rowId);
      else next.delete(rowId);
      return next;
    });

  const uploadToRow = async (rowId: number, files: FileList | File[]) => {
    setRowUploading(rowId, true);
    const added = await uploadImageFiles(files, (message) =>
      toast({ type: "error", message })
    );
    if (added.length) {
      setRows((r) =>
        r.map((row) =>
          row.id === rowId
            ? { ...row, uploadedUrls: [...row.uploadedUrls, ...added] }
            : row
        )
      );
    }
    setRowUploading(rowId, false);
  };

  const removeUploadedImage = (rowId: number, url: string) =>
    setRows((r) =>
      r.map((row) =>
        row.id === rowId
          ? { ...row, uploadedUrls: row.uploadedUrls.filter((u) => u !== url) }
          : row
      )
    );

  const anyUploading = uploadingRowIds.size > 0;

  const update = (i: number, key: keyof Row, val: string) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [key]: val } : row)));
  const updateSpecs = (i: number, specs: SpecRowWithId[]) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, specs } : row)));
  const toggleSpecs = (i: number) =>
    setRows((r) =>
      r.map((row, idx) =>
        idx === i ? { ...row, specsOpen: !row.specsOpen } : row
      )
    );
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
      ...(filledSpecs(r.specs).length
        ? {
            description: serializeDescription({
              intro: "",
              specs: filledSpecs(r.specs),
            }),
          }
        : {}),
      imageUrls: [
        ...(r.imageUrl.trim() ? [r.imageUrl.trim()] : []),
        ...r.uploadedUrls,
      ],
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
            <Button onClick={submit} disabled={saving || anyUploading}>
              {saving && <Spinner />}
              {anyUploading ? "Đang tải ảnh…" : "Lưu tất cả"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <input
          ref={filePickRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const rowId = filePickRowRef.current;
            if (e.target.files && rowId != null) {
              uploadToRow(rowId, e.target.files);
            }
            e.target.value = "";
          }}
        />
        <p className="text-xs text-gray-500">
          Nhập nhanh nhiều sản phẩm. Chỉ cần tên + giá; ảnh dán URL hoặc
          kéo-thả file vào dòng.
        </p>
        {rows.map((row, i) => (
          <div
            key={row.id}
            onDragOver={(e) => {
              if (!dragHasFiles(e)) return;
              e.preventDefault();
              setDragRowId(row.id);
            }}
            onDragLeave={() =>
              setDragRowId((d) => (d === row.id ? null : d))
            }
            onDrop={(e) => {
              if (!dragHasFiles(e)) return;
              e.preventDefault();
              setDragRowId(null);
              uploadToRow(row.id, e.dataTransfer.files);
            }}
            className={`flex flex-col gap-2 rounded-lg border p-3 transition-colors ${
              dragRowId === row.id
                ? "border-primary bg-primary/5"
                : "border-stone-200"
            }`}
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
            <div className="flex items-center gap-2">
              <Input
                placeholder="Link ảnh (URL) — hoặc kéo-thả ảnh vào dòng này"
                value={row.imageUrl}
                onChange={(e) => update(i, "imageUrl", e.target.value)}
              />
              <button
                type="button"
                aria-label="Chọn ảnh từ máy"
                title="Chọn ảnh từ máy"
                disabled={uploadingRowIds.has(row.id)}
                onClick={() => {
                  filePickRowRef.current = row.id;
                  filePickRef.current?.click();
                }}
                className="rounded-md border border-stone-300 p-2.5 text-gray-500 transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {uploadingRowIds.has(row.id) ? (
                  <Spinner />
                ) : (
                  <IoCloudUploadOutline />
                )}
              </button>
            </div>
            {row.uploadedUrls.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {row.uploadedUrls.map((url) => (
                  <span
                    key={url}
                    className="relative h-12 w-12 overflow-hidden rounded-md border border-stone-200 bg-stone-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Xoá ảnh"
                      onClick={() => removeUploadedImage(row.id, url)}
                      className="absolute right-0 top-0 rounded-bl bg-black/60 p-0.5 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <IoClose className="text-xs" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => toggleSpecs(i)}
              aria-expanded={row.specsOpen}
              className="flex w-max items-center gap-1 rounded px-1 py-1 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {row.specsOpen ? (
                <IoChevronDownOutline aria-hidden />
              ) : (
                <IoChevronForwardOutline aria-hidden />
              )}
              Thông số kỹ thuật
              {filledSpecs(row.specs).length > 0 &&
                ` (${filledSpecs(row.specs).length})`}
            </button>
            {row.specsOpen && (
              <SpecRowsEditor
                specs={row.specs}
                onChange={(specs) => updateSpecs(i, specs)}
              />
            )}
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
