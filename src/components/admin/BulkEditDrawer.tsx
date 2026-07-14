"use client";

import { useEffect, useState } from "react";
import Drawer from "@/components/ui/Drawer";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import CategoryMultiSelect from "@/components/admin/CategoryMultiSelect";
import { useToast } from "@/components/ui/Toast";
import { bulkEditProductsAction } from "@/app/admin/actions";
import type {
  BulkActionFailure,
  BulkActionSummary,
  BulkEditInput,
  CategoryOption,
} from "@/app/admin/types";

const emptyForm = {
  updateVisibility: false,
  visibleChoice: "show" as "show" | "hide",
  updateStock: false,
  stockChoice: "in" as "in" | "out",
  updateCategories: false,
  categoryMode: "add" as "add" | "remove",
  categoryIds: [] as string[],
  updateDiscount: false,
  discountType: "NONE" as "NONE" | "AMOUNT" | "PERCENT",
  discountValue: "",
};

const GroupToggle = ({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) => (
  <Checkbox
    label={label}
    checked={checked}
    onChange={(e) => onChange(e.target.checked)}
  />
);

/**
 * Bulk-edit drawer: each field group is opt-in via its toggle — groups left
 * off are not touched on the selected products.
 */
const BulkEditDrawer = ({
  open,
  onClose,
  ids,
  categories,
  nameOf,
  onApplied,
}: {
  open: boolean;
  onClose: () => void;
  ids: string[];
  categories: CategoryOption[];
  nameOf: (id: string) => string;
  onApplied: (summary: BulkActionSummary) => void;
}) => {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [failures, setFailures] = useState<BulkActionFailure[] | null>(null);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setForm(emptyForm);
    setFailures(null);
  }, [open]);

  const set = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const anyEnabled =
    form.updateVisibility ||
    form.updateStock ||
    form.updateCategories ||
    form.updateDiscount;

  const submit = async () => {
    if (form.updateCategories && form.categoryIds.length === 0) {
      toast({ type: "error", message: "Vui lòng chọn ít nhất một danh mục" });
      return;
    }
    const discountValue = Number(form.discountValue);
    if (
      form.updateDiscount &&
      form.discountType !== "NONE" &&
      !(discountValue > 0)
    ) {
      toast({ type: "error", message: "Vui lòng nhập giá trị giảm" });
      return;
    }

    const patch: BulkEditInput = {
      ...(form.updateVisibility
        ? { visible: form.visibleChoice === "show" }
        : {}),
      ...(form.updateStock ? { inStock: form.stockChoice === "in" } : {}),
      ...(form.updateCategories && form.categoryMode === "add"
        ? { addCategoryIds: form.categoryIds }
        : {}),
      ...(form.updateCategories && form.categoryMode === "remove"
        ? { removeCategoryIds: form.categoryIds }
        : {}),
      ...(form.updateDiscount
        ? {
            discount: {
              type: form.discountType,
              value: form.discountType === "NONE" ? 0 : discountValue,
            },
          }
        : {}),
    };

    setSaving(true);
    setFailures(null);
    const res = await bulkEditProductsAction(ids, patch);
    setSaving(false);

    if (!res.success) {
      toast({ type: "error", message: res.error });
      return;
    }

    const summary = res.data;
    onApplied(summary);
    if (summary.failures.length === 0) {
      toast({ type: "success", message: `Đã cập nhật ${summary.total} sản phẩm` });
      onClose();
    } else {
      toast({
        type: "error",
        message: `Đã cập nhật ${summary.succeeded}/${summary.total} sản phẩm`,
      });
      setFailures(summary.failures);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Sửa ${ids.length} sản phẩm`}
      footer={
        <div className="flex items-center justify-end gap-2">
          {!anyEnabled && (
            <span className="mr-auto text-xs text-gray-400">
              Bật ít nhất một mục để áp dụng.
            </span>
          )}
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving || !anyEnabled}>
            {saving && <Spinner />}
            {saving ? "Đang áp dụng…" : `Áp dụng cho ${ids.length} sản phẩm`}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-xs text-gray-500">
          Chỉ các mục được bật bên dưới mới được thay đổi — mục khác giữ nguyên.
        </p>

        <div className="flex flex-col gap-3">
          <GroupToggle
            label="Cập nhật hiển thị"
            checked={form.updateVisibility}
            onChange={(v) => set("updateVisibility", v)}
          />
          {form.updateVisibility && (
            <div className="flex gap-4 pl-6" role="radiogroup" aria-label="Hiển thị">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="bulk-visibility"
                  className="h-4 w-4 border-stone-300 text-primary focus:ring-primary"
                  checked={form.visibleChoice === "show"}
                  onChange={() => set("visibleChoice", "show")}
                />
                Hiện trên website
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="bulk-visibility"
                  className="h-4 w-4 border-stone-300 text-primary focus:ring-primary"
                  checked={form.visibleChoice === "hide"}
                  onChange={() => set("visibleChoice", "hide")}
                />
                Ẩn khỏi website
              </label>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-stone-100 pt-4">
          <GroupToggle
            label="Cập nhật tình trạng kho"
            checked={form.updateStock}
            onChange={(v) => set("updateStock", v)}
          />
          {form.updateStock && (
            <div
              className="flex gap-4 pl-6"
              role="radiogroup"
              aria-label="Tình trạng kho"
            >
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="bulk-stock"
                  className="h-4 w-4 border-stone-300 text-primary focus:ring-primary"
                  checked={form.stockChoice === "in"}
                  onChange={() => set("stockChoice", "in")}
                />
                Còn hàng
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="bulk-stock"
                  className="h-4 w-4 border-stone-300 text-primary focus:ring-primary"
                  checked={form.stockChoice === "out"}
                  onChange={() => set("stockChoice", "out")}
                />
                Hết hàng
              </label>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-stone-100 pt-4">
          <GroupToggle
            label="Cập nhật danh mục"
            checked={form.updateCategories}
            onChange={(v) => set("updateCategories", v)}
          />
          {form.updateCategories && (
            <div className="flex flex-col gap-2 pl-6">
              <Select
                aria-label="Cách cập nhật danh mục"
                value={form.categoryMode}
                onChange={(e) =>
                  set("categoryMode", e.target.value === "remove" ? "remove" : "add")
                }
              >
                <option value="add">Thêm vào danh mục đã chọn</option>
                <option value="remove">Gỡ khỏi danh mục đã chọn</option>
              </Select>
              <CategoryMultiSelect
                options={categories}
                value={form.categoryIds}
                onChange={(catIds) => set("categoryIds", catIds)}
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-stone-100 pt-4">
          <GroupToggle
            label="Cập nhật giảm giá"
            checked={form.updateDiscount}
            onChange={(v) => set("updateDiscount", v)}
          />
          {form.updateDiscount && (
            <div className="grid grid-cols-2 gap-3 pl-6">
              <Field label="Loại giảm giá" htmlFor="bulk-dtype">
                <Select
                  id="bulk-dtype"
                  value={form.discountType}
                  onChange={(e) =>
                    set(
                      "discountType",
                      e.target.value === "AMOUNT" || e.target.value === "PERCENT"
                        ? e.target.value
                        : "NONE"
                    )
                  }
                >
                  <option value="NONE">Không (xoá giảm giá)</option>
                  <option value="AMOUNT">Số tiền (₫)</option>
                  <option value="PERCENT">Phần trăm (%)</option>
                </Select>
              </Field>
              <Field label="Giá trị giảm" htmlFor="bulk-dval">
                <Input
                  id="bulk-dval"
                  type="number"
                  min={0}
                  disabled={form.discountType === "NONE"}
                  value={form.discountValue}
                  onChange={(e) => set("discountValue", e.target.value)}
                />
              </Field>
            </div>
          )}
        </div>

        {ids.length > 100 && (
          <p className="text-xs text-gray-500">
            Trên 100 sản phẩm — hệ thống sẽ xử lý thành nhiều đợt, vui lòng đợi
            lâu hơn một chút.
          </p>
        )}

        {failures && failures.length > 0 && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <p className="mb-1 font-medium">Một số sản phẩm lỗi:</p>
            <ul className="list-disc pl-4">
              {failures.map((f) => (
                <li key={f.id}>
                  {nameOf(f.id)}: {f.error}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Drawer>
  );
};

export default BulkEditDrawer;
