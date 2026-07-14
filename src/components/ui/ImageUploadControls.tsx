"use client";

import { useRef, useState } from "react";
import { IoCloudUploadOutline } from "react-icons/io5";
import { uploadImageAction } from "@/app/admin/actions";
import { Input } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";

/**
 * Upload image files to Wix media and return their public URLs. Non-image
 * files are skipped; failures are reported per file via onError. Shared by
 * the single-product gallery and the bulk-add grid rows.
 */
export async function uploadImageFiles(
  files: FileList | File[],
  onError: (message: string) => void
): Promise<string[]> {
  const added: string[] = [];
  for (const file of Array.from(files)) {
    if (!file.type.startsWith("image/")) continue;
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadImageAction(fd);
    if (res.success) added.push(res.data.url);
    else onError(`Upload lỗi: ${res.error}`);
  }
  return added;
}

/** URL input + drag-drop upload zone. Emits added image URLs via onAdd. */
const ImageUploadControls = ({
  onAdd,
  onUploadingChange,
}: {
  onAdd: (urls: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
}) => {
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const setUploadingState = (value: boolean) => {
    setUploading(value);
    onUploadingChange?.(value);
  };

  const addUrl = () => {
    const u = urlInput.trim();
    if (u) {
      onAdd([u]);
      setUrlInput("");
    }
  };

  const uploadFiles = async (files: FileList | File[]) => {
    setUploadingState(true);
    const added = await uploadImageFiles(files, (message) =>
      toast({ type: "error", message })
    );
    if (added.length) onAdd(added);
    setUploadingState(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input
          placeholder="Dán link ảnh (URL)"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addUrl();
            }
          }}
        />
        <Button type="button" variant="secondary" onClick={addUrl}>
          Thêm
        </Button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          uploadFiles(e.dataTransfer.files);
        }}
        onClick={() => fileRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-sm transition-colors ${
          dragOver
            ? "border-primary bg-primary/5 text-primary"
            : "border-stone-300 text-gray-500 hover:border-primary/50"
        }`}
      >
        {uploading ? (
          <Spinner className="text-primary" />
        ) : (
          <IoCloudUploadOutline className="text-2xl text-gray-400" />
        )}
        <span>{uploading ? "Đang tải lên…" : "Kéo-thả hoặc bấm để chọn ảnh"}</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
};

export default ImageUploadControls;
