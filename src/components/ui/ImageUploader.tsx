"use client";

import { useRef, useState } from "react";
import { IoClose, IoCloudUploadOutline } from "react-icons/io5";
import { uploadImageAction } from "@/app/admin/actions";
import { Input } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";

const ImageUploader = ({
  value,
  onChange,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
}) => {
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const addUrl = () => {
    const u = urlInput.trim();
    if (u) {
      onChange([...value, u]);
      setUrlInput("");
    }
  };

  const removeAt = (i: number) => onChange(value.filter((_, idx) => idx !== i));

  const uploadFiles = async (files: FileList | File[]) => {
    setUploading(true);
    const added: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadImageAction(fd);
      if (res.success) added.push(res.data.url);
      else toast({ type: "error", message: `Upload lỗi: ${res.error}` });
    }
    if (added.length) onChange([...value, ...added]);
    setUploading(false);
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

      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {value.map((url, i) => (
            <div
              key={`${url}-${i}`}
              className="group relative aspect-square overflow-hidden rounded-md border border-stone-200 bg-stone-50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeAt(i)}
                aria-label="Xoá ảnh"
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                <IoClose />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
