"use client";

import { useState } from "react";
import {
  IoArrowUndoOutline,
  IoClose,
  IoImageOutline,
  IoWarningOutline,
} from "react-icons/io5";
import ImageUploadControls from "@/components/ui/ImageUploadControls";
import type { ProductImage } from "@/app/admin/types";

/** Stable key for an existing media item (Wix id when present, else URL). */
export const imageKey = (img: ProductImage): string => img.id ?? img.url;

const BADGE =
  "pointer-events-none absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-white";

const Thumb = ({ url }: { url: string }) => {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <span className="flex h-full w-full items-center justify-center bg-stone-50 text-2xl text-gray-300">
        <IoImageOutline />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      className="h-full w-full object-cover"
      onError={() => setBroken(true)}
    />
  );
};

/**
 * Unified product image gallery for the create/edit drawer: existing media
 * (removable, staged until save, with undo) + newly added images, followed by
 * the upload controls. The first surviving image is the website cover.
 */
const ProductImagesField = ({
  existingImages,
  removedKeys,
  newUrls,
  onToggleRemoved,
  onNewUrlsChange,
  onUploadingChange,
}: {
  existingImages: ProductImage[];
  removedKeys: string[];
  newUrls: string[];
  onToggleRemoved: (key: string) => void;
  onNewUrlsChange: (urls: string[]) => void;
  onUploadingChange: (uploading: boolean) => void;
}) => {
  const surviving = existingImages.filter(
    (img) => !removedKeys.includes(imageKey(img))
  );
  const removedCount = existingImages.length - surviving.length;
  const totalAfterSave = surviving.length + newUrls.length;
  const coverKey = surviving.length
    ? imageKey(surviving[0])
    : newUrls.length
      ? `new-${0}`
      : null;
  // In create mode (or a product without photos) everything is new — badges would be noise.
  const showNewBadges = existingImages.length > 0;

  const removeNewAt = (i: number) =>
    onNewUrlsChange(newUrls.filter((_, idx) => idx !== i));

  return (
    <div className="flex flex-col gap-3">
      {existingImages.length === 0 && newUrls.length === 0 && (
        <p className="text-sm text-gray-400">Chưa có ảnh nào — thêm ảnh bên dưới.</p>
      )}

      {(existingImages.length > 0 || newUrls.length > 0) && (
        <div className="grid grid-cols-3 gap-2">
          {existingImages.map((img) => {
            const key = imageKey(img);
            const isRemoved = removedKeys.includes(key);
            return (
              <div
                key={key}
                className="group relative aspect-square overflow-hidden rounded-md border border-stone-200 bg-stone-50"
              >
                <span className={isRemoved ? "block h-full w-full opacity-40 grayscale" : "block h-full w-full"}>
                  <Thumb url={img.url} />
                </span>
                {isRemoved && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      Sẽ xoá
                    </span>
                  </span>
                )}
                {!isRemoved && key === coverKey && (
                  <span className={`${BADGE} bg-primary`}>Ảnh bìa</span>
                )}
                {isRemoved ? (
                  <button
                    type="button"
                    onClick={() => onToggleRemoved(key)}
                    aria-label="Hoàn tác xoá ảnh"
                    className="absolute right-0 top-0 rounded-full p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="flex items-center justify-center rounded-full bg-primary p-1 text-white">
                      <IoArrowUndoOutline />
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleRemoved(key)}
                    aria-label="Xoá ảnh"
                    className="absolute right-0 top-0 rounded-full p-2.5 opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <span className="flex items-center justify-center rounded-full bg-black/60 p-1 text-white">
                      <IoClose />
                    </span>
                  </button>
                )}
              </div>
            );
          })}

          {newUrls.map((url, i) => (
            <div
              key={`${url}-${i}`}
              className="group relative aspect-square overflow-hidden rounded-md border border-stone-200 bg-stone-50"
            >
              <Thumb url={url} />
              {`new-${i}` === coverKey && (
                <span className={`${BADGE} bg-primary`}>Ảnh bìa</span>
              )}
              {showNewBadges && `new-${i}` !== coverKey && (
                <span className={`${BADGE} bg-accent-gold`}>Mới</span>
              )}
              <button
                type="button"
                onClick={() => removeNewAt(i)}
                aria-label="Xoá ảnh"
                className="absolute right-0 top-0 rounded-full p-2.5 opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:opacity-0 sm:group-hover:opacity-100"
              >
                <span className="flex items-center justify-center rounded-full bg-black/60 p-1 text-white">
                  <IoClose />
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      {removedCount > 0 && totalAfterSave === 0 && (
        <p className="flex items-center gap-1.5 text-xs text-red-600">
          <IoWarningOutline />
          Sản phẩm sẽ không còn ảnh nào trên website.
        </p>
      )}
      {removedCount > 0 && totalAfterSave > 0 && (
        <p className="text-xs text-gray-500">
          {removedCount} ảnh sẽ bị xoá khi bạn lưu thay đổi.
        </p>
      )}

      <ImageUploadControls
        onAdd={(urls) => onNewUrlsChange([...newUrls, ...urls])}
        onUploadingChange={onUploadingChange}
      />
    </div>
  );
};

export default ProductImagesField;
