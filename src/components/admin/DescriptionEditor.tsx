"use client";

import { IoAddOutline, IoTrashOutline } from "react-icons/io5";
import Button from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";

export type SpecRowWithId = { id: number; label: string; value: string };

const nextId = (specs: SpecRowWithId[]): number =>
  specs.reduce((max, s) => Math.max(max, s.id), 0) + 1;

/**
 * Editable label/value spec rows with add/remove. Reused by the single-product
 * form (inside DescriptionEditor) and by each row of the bulk-add grid.
 */
export const SpecRowsEditor = ({
  specs,
  onChange,
}: {
  specs: SpecRowWithId[];
  onChange: (specs: SpecRowWithId[]) => void;
}) => {
  const updateRow = (id: number, key: "label" | "value", val: string) =>
    onChange(
      specs.map((row) => (row.id === id ? { ...row, [key]: val } : row))
    );

  const addRow = () =>
    onChange([...specs, { id: nextId(specs), label: "", value: "" }]);

  const removeRow = (id: number) =>
    onChange(specs.filter((row) => row.id !== id));

  return (
    <div className="flex flex-col gap-2">
      {specs.length === 0 && (
        <p className="rounded-md border border-dashed border-stone-300 px-3 py-3 text-center text-sm text-gray-400">
          Chưa có thông số nào — bấm “Thêm thông số” để nhập.
        </p>
      )}
      {specs.map((row) => (
        <div key={row.id} className="flex items-center gap-2">
          <Input
            aria-label="Tên thông số"
            placeholder="Tên (vd: Kích thước)"
            value={row.label}
            onChange={(e) => updateRow(row.id, "label", e.target.value)}
            className="w-2/5"
          />
          <Input
            aria-label="Giá trị thông số"
            placeholder="Giá trị (vd: 600×600 mm)"
            value={row.value}
            onChange={(e) => updateRow(row.id, "value", e.target.value)}
          />
          <button
            type="button"
            aria-label="Xoá thông số"
            onClick={() => removeRow(row.id)}
            className="rounded p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <IoTrashOutline />
          </button>
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={addRow}>
        <IoAddOutline /> Thêm thông số
      </Button>
    </div>
  );
};

/**
 * Non-technical description editor: a short intro textarea + one row per
 * spec (label/value). The HTML serialization lives in the form submit —
 * admins never see markup here.
 */
const DescriptionEditor = ({
  intro,
  specs,
  onIntroChange,
  onSpecsChange,
}: {
  intro: string;
  specs: SpecRowWithId[];
  onIntroChange: (intro: string) => void;
  onSpecsChange: (specs: SpecRowWithId[]) => void;
}) => (
  <div className="flex flex-col gap-4">
    <Field
      label="Giới thiệu ngắn"
      htmlFor="p-desc-intro"
      hint="Vài câu mô tả sản phẩm cho khách đọc (không cần thông số — nhập ở bảng dưới)."
    >
      <Textarea
        id="p-desc-intro"
        rows={3}
        value={intro}
        onChange={(e) => onIntroChange(e.target.value)}
      />
    </Field>

    <Field
      label="Thông số kỹ thuật"
      hint="Mỗi dòng một thông số, ví dụ: Kích thước — 600×600 mm."
    >
      <SpecRowsEditor specs={specs} onChange={onSpecsChange} />
    </Field>
  </div>
);

export default DescriptionEditor;
