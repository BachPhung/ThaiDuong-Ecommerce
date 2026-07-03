"use client";

import { useEffect, useState } from "react";
import Drawer from "@/components/ui/Drawer";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { Field, Input, Select } from "@/components/ui/Field";
import CategoryMultiSelect from "@/components/admin/CategoryMultiSelect";
import ProductMultiSelect from "@/components/admin/ProductMultiSelect";
import { useToast } from "@/components/ui/Toast";
import {
  createFlashSaleAction,
  updateFlashSaleAction,
} from "@/app/admin/flash-sales/actions";
import type {
  CategoryOption,
  DiscountType,
  FlashSale,
  FlashSaleFormInput,
  FlashSaleScope,
  ProductOption,
} from "@/app/admin/types";

/** ISO string -> value for <input type="datetime-local"> in local time. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

type FormState = {
  name: string;
  scope: FlashSaleScope;
  targetIds: string[];
  discountType: DiscountType;
  discountValue: string;
  startDate: string;
  endDate: string;
};

const emptyForm: FormState = {
  name: "",
  scope: "PRODUCT",
  targetIds: [],
  discountType: "PERCENT",
  discountValue: "",
  startDate: "",
  endDate: "",
};

const FlashSaleDrawerForm = ({
  open,
  onClose,
  categories,
  products,
  campaign,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  categories: CategoryOption[];
  products: ProductOption[];
  campaign: FlashSale | null;
  onSaved: () => void;
}) => {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const isEdit = Boolean(campaign);

  useEffect(() => {
    if (!open) return;
    setForm(
      campaign
        ? {
            name: campaign.name,
            scope: campaign.scope,
            targetIds: campaign.targetIds,
            discountType: campaign.discountType,
            discountValue: String(campaign.discountValue),
            startDate: toLocalInput(campaign.startDate),
            endDate: toLocalInput(campaign.endDate),
          }
        : emptyForm
    );
  }, [open, campaign]);

  const set = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  // Changing scope switches between id spaces (product vs category) → clear.
  const setScope = (scope: FlashSaleScope) =>
    setForm((f) => ({ ...f, scope, targetIds: [] }));

  const submit = async () => {
    const discountValue = Number(form.discountValue);
    if (!form.name.trim()) {
      toast({ type: "error", message: "Vui lòng nhập tên campaign" });
      return;
    }
    if (form.targetIds.length === 0) {
      toast({
        type: "error",
        message:
          form.scope === "PRODUCT"
            ? "Chọn ít nhất một sản phẩm"
            : "Chọn ít nhất một danh mục",
      });
      return;
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      toast({ type: "error", message: "Giá trị giảm phải lớn hơn 0" });
      return;
    }
    if (!form.startDate || !form.endDate) {
      toast({ type: "error", message: "Chọn ngày bắt đầu và kết thúc" });
      return;
    }
    const startISO = new Date(form.startDate).toISOString();
    const endISO = new Date(form.endDate).toISOString();
    if (new Date(endISO).getTime() <= new Date(startISO).getTime()) {
      toast({ type: "error", message: "Ngày kết thúc phải sau ngày bắt đầu" });
      return;
    }

    const input: FlashSaleFormInput = {
      name: form.name.trim(),
      scope: form.scope,
      targetIds: form.targetIds,
      discountType: form.discountType,
      discountValue,
      startDate: startISO,
      endDate: endISO,
    };

    setSaving(true);
    const res =
      isEdit && campaign
        ? await updateFlashSaleAction(campaign.id, input)
        : await createFlashSaleAction(input);
    setSaving(false);

    if (res.success) {
      toast({
        type: "success",
        message: isEdit ? "Đã cập nhật campaign" : "Đã tạo campaign",
      });
      onSaved();
      onClose();
    } else {
      toast({ type: "error", message: res.error });
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEdit ? "Sửa campaign" : "Tạo campaign"}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving && <Spinner />}
            {isEdit ? "Lưu thay đổi" : "Tạo campaign"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Tên campaign" htmlFor="fs-name" required>
          <Input
            id="fs-name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="VD: Flash Sale cuối tuần"
          />
        </Field>

        <Field label="Phạm vi áp dụng">
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={form.scope === "PRODUCT"}
              onClick={() => setScope("PRODUCT")}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                form.scope === "PRODUCT"
                  ? "bg-primary text-white"
                  : "bg-stone-100 text-gray-600 hover:bg-stone-200"
              }`}
            >
              Theo sản phẩm
            </button>
            <button
              type="button"
              aria-pressed={form.scope === "CATEGORY"}
              onClick={() => setScope("CATEGORY")}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                form.scope === "CATEGORY"
                  ? "bg-primary text-white"
                  : "bg-stone-100 text-gray-600 hover:bg-stone-200"
              }`}
            >
              Theo danh mục
            </button>
          </div>
        </Field>

        <Field label={form.scope === "PRODUCT" ? "Chọn sản phẩm" : "Chọn danh mục"} required>
          {form.scope === "PRODUCT" ? (
            <ProductMultiSelect
              options={products}
              value={form.targetIds}
              onChange={(ids) => set("targetIds", ids)}
            />
          ) : (
            <CategoryMultiSelect
              options={categories}
              value={form.targetIds}
              onChange={(ids) => set("targetIds", ids)}
            />
          )}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Kiểu giảm" htmlFor="fs-dtype">
            <Select
              id="fs-dtype"
              value={form.discountType}
              onChange={(e) => {
                const val = e.target.value;
                if (val === "PERCENT" || val === "AMOUNT")
                  set("discountType", val);
              }}
            >
              <option value="PERCENT">Phần trăm (%)</option>
              <option value="AMOUNT">Số tiền (₫)</option>
            </Select>
          </Field>
          <Field
            label="Giá trị giảm"
            htmlFor="fs-dval"
            required
            hint={
              form.discountType === "PERCENT"
                ? "Tối đa 100%"
                : "Không vượt quá giá sản phẩm"
            }
          >
            <Input
              id="fs-dval"
              type="number"
              min={0}
              value={form.discountValue}
              onChange={(e) => set("discountValue", e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Bắt đầu" htmlFor="fs-start" required>
            <Input
              id="fs-start"
              type="datetime-local"
              value={form.startDate}
              onChange={(e) => set("startDate", e.target.value)}
            />
          </Field>
          <Field label="Kết thúc" htmlFor="fs-end" required>
            <Input
              id="fs-end"
              type="datetime-local"
              value={form.endDate}
              onChange={(e) => set("endDate", e.target.value)}
            />
          </Field>
        </div>
      </div>
    </Drawer>
  );
};

export default FlashSaleDrawerForm;
