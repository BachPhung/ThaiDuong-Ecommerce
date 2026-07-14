"use client";

import { useEffect, useState } from "react";
import Drawer from "@/components/ui/Drawer";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import ProductImagesField, {
  imageKey,
} from "@/components/admin/ProductImagesField";
import DescriptionEditor, {
  SpecRowWithId,
} from "@/components/admin/DescriptionEditor";
import CategoryMultiSelect from "@/components/admin/CategoryMultiSelect";
import {
  parseDescription,
  serializeDescription,
} from "@/lib/productDescription";
import { useToast } from "@/components/ui/Toast";
import {
  createProductAction,
  updateProductAction,
} from "@/app/admin/actions";
import type {
  AdminProduct,
  CategoryOption,
  ProductFormInput,
} from "@/app/admin/types";

type Discount = "" | "AMOUNT" | "PERCENT";

const emptyForm = {
  name: "",
  price: "",
  discountType: "" as Discount,
  discountValue: "",
  sku: "",
  brand: "",
  inStock: true,
  descIntro: "",
  specs: [] as SpecRowWithId[],
  visible: true,
  imageUrls: [] as string[],
  removedImageKeys: [] as string[],
  categoryIds: [] as string[],
};

/**
 * The form stores the base price; an active discount (price vs discountedPrice)
 * is loaded as an equivalent AMOUNT discount so saving doesn't silently drop it.
 */
const formFromProduct = (product: AdminProduct): typeof emptyForm => {
  const hasDiscount =
    product.price != null && product.discountedPrice != null;
  // The stored description is HTML; the form shows it as intro + spec rows
  // so the admin never edits raw markup.
  const { intro, specs } = parseDescription(product.description);
  return {
    ...emptyForm,
    name: product.name,
    price: product.price != null ? String(product.price) : "",
    discountType: hasDiscount ? "AMOUNT" : "",
    discountValue: hasDiscount
      ? String((product.price ?? 0) - (product.discountedPrice ?? 0))
      : "",
    sku: product.sku,
    brand: product.brand,
    inStock: product.inStock,
    descIntro: intro,
    specs: specs.map((s, i) => ({ id: i + 1, ...s })),
    visible: product.visible,
    categoryIds: product.categoryIds,
  };
};

const ProductDrawerForm = ({
  open,
  onClose,
  categories,
  product,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  categories: CategoryOption[];
  product: AdminProduct | null;
  onSaved: () => void;
}) => {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();
  const isEdit = Boolean(product);
  const existingImages = product?.images ?? [];

  useEffect(() => {
    if (!open) return;
    setForm(product ? formFromProduct(product) : emptyForm);
    setUploading(false);
  }, [open, product]);

  const set = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const toggleRemovedImage = (key: string) =>
    set(
      "removedImageKeys",
      form.removedImageKeys.includes(key)
        ? form.removedImageKeys.filter((k) => k !== key)
        : [...form.removedImageKeys, key]
    );

  const submit = async () => {
    const price = Number(form.price);
    if (!form.name.trim()) {
      toast({ type: "error", message: "Vui lòng nhập tên sản phẩm" });
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      toast({ type: "error", message: "Giá không hợp lệ" });
      return;
    }

    const input: ProductFormInput = {
      name: form.name.trim(),
      price,
      discountType: form.discountType,
      discountValue: form.discountValue ? Number(form.discountValue) : 0,
      sku: form.sku.trim(),
      brand: form.brand.trim(),
      inStock: form.inStock,
      description: serializeDescription({
        intro: form.descIntro,
        specs: form.specs,
      }),
      visible: form.visible,
      imageUrls: form.imageUrls,
      ...(isEdit
        ? {
            keepMedia: existingImages.filter(
              (img) => !form.removedImageKeys.includes(imageKey(img))
            ),
          }
        : {}),
      categoryIds: form.categoryIds,
    };

    setSaving(true);
    const res =
      isEdit && product
        ? await updateProductAction(product.id, input)
        : await createProductAction(input);
    setSaving(false);

    if (res.success) {
      toast({
        type: "success",
        message: isEdit ? "Đã cập nhật sản phẩm" : "Đã tạo sản phẩm",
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
      title={isEdit ? "Sửa sản phẩm" : "Thêm sản phẩm"}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving || uploading}>
            {saving && <Spinner />}
            {isEdit ? "Lưu thay đổi" : "Tạo sản phẩm"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Tên sản phẩm" htmlFor="p-name" required>
          <Input
            id="p-name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Giá (₫)" htmlFor="p-price" required>
            <Input
              id="p-price"
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </Field>
          <Field label="SKU / Mã" htmlFor="p-sku">
            <Input
              id="p-sku"
              value={form.sku}
              onChange={(e) => set("sku", e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Giảm giá" htmlFor="p-dtype">
            <Select
              id="p-dtype"
              value={form.discountType}
              onChange={(e) => set("discountType", e.target.value as Discount)}
            >
              <option value="">Không</option>
              <option value="AMOUNT">Số tiền (₫)</option>
              <option value="PERCENT">Phần trăm (%)</option>
            </Select>
          </Field>
          <Field label="Giá trị giảm" htmlFor="p-dval">
            <Input
              id="p-dval"
              type="number"
              min={0}
              disabled={!form.discountType}
              value={form.discountValue}
              onChange={(e) => set("discountValue", e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Thương hiệu" htmlFor="p-brand">
            <Input
              id="p-brand"
              value={form.brand}
              onChange={(e) => set("brand", e.target.value)}
            />
          </Field>
          <Field
            label="Tình trạng kho"
            htmlFor="p-stock"
            hint="Không cần nhập số lượng."
          >
            <Select
              id="p-stock"
              value={form.inStock ? "in" : "out"}
              onChange={(e) => set("inStock", e.target.value === "in")}
            >
              <option value="in">Còn hàng</option>
              <option value="out">Hết hàng</option>
            </Select>
          </Field>
        </div>

        <DescriptionEditor
          intro={form.descIntro}
          specs={form.specs}
          onIntroChange={(intro) => set("descIntro", intro)}
          onSpecsChange={(specs) => set("specs", specs)}
        />

        <Field label="Danh mục">
          <CategoryMultiSelect
            options={categories}
            value={form.categoryIds}
            onChange={(ids) => set("categoryIds", ids)}
          />
        </Field>

        <Field
          label="Ảnh sản phẩm"
          hint="Ảnh đầu tiên là ảnh bìa hiển thị trên website."
        >
          <ProductImagesField
            existingImages={existingImages}
            removedKeys={form.removedImageKeys}
            newUrls={form.imageUrls}
            onToggleRemoved={toggleRemovedImage}
            onNewUrlsChange={(urls) => set("imageUrls", urls)}
            onUploadingChange={setUploading}
          />
        </Field>

        <Checkbox
          label="Hiển thị trên website"
          checked={form.visible}
          onChange={(e) => set("visible", e.target.checked)}
        />
      </div>
    </Drawer>
  );
};

export default ProductDrawerForm;
