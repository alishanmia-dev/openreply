"use client";

/**
 * Image attachments for a campaign DM step. Each image is uploaded to
 * /api/media and sent as its own DM, in order. Photos are resized in the
 * browser first so uploads stay small and inside Instagram's limits.
 */

import { useI18n } from "@/lib/i18n/provider";
import { useRef, useState } from "react";

const MAX_IMAGES = 3;
const MAX_EDGE = 1440;

async function shrinkImage(file: File): Promise<Blob> {
  // GIFs keep their animation; send them as they are.
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.86)
  );
  return blob ?? file;
}

export default function ImageAttachments({
  urls,
  onChange,
  hint,
}: {
  urls: string[];
  onChange: (urls: string[]) => void;
  hint?: string;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);
    const next = [...urls];
    try {
      for (const file of Array.from(files)) {
        if (next.length >= MAX_IMAGES) break;
        if (!file.type.startsWith("image/")) {
          setError(t("Use a JPG, PNG or GIF image"));
          continue;
        }
        const blob = await shrinkImage(file);
        const form = new FormData();
        const name = blob.type === "image/gif" ? "image.gif" : blob.type === "image/png" ? "image.png" : "image.jpg";
        form.append("file", blob, name);
        const res = await fetch("/api/media", { method: "POST", body: form });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          setError(
            data?.error === "Use a JPG, PNG or GIF image"
              ? t("Use a JPG, PNG or GIF image")
              : data?.error === "Image must be under 4 MB"
                ? t("Image must be under 4 MB")
                : t("Upload failed. Try again.")
          );
          continue;
        }
        next.push(data.url as string);
      }
      onChange(next);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= urls.length) return;
    const next = [...urls];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-2">
      {urls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {urls.map((url, i) => (
            <div
              key={url}
              className="relative h-20 w-20 overflow-hidden rounded-lg border border-border bg-surface"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange(urls.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 rounded-full bg-black/60 px-1.5 text-xs text-white"
                aria-label={t("Remove image")}
              >
                ×
              </button>
              {urls.length > 1 && (
                <div className="absolute bottom-1 left-1 right-1 flex justify-between">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="rounded bg-black/60 px-1 text-xs text-white disabled:opacity-30"
                    aria-label={t("Move earlier")}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === urls.length - 1}
                    className="rounded bg-black/60 px-1 text-xs text-white disabled:opacity-30"
                    aria-label={t("Move later")}
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {urls.length < MAX_IMAGES && (
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="w-full rounded-lg border border-border py-2 text-sm text-muted hover:text-foreground disabled:opacity-50"
        >
          {uploading ? t("Uploading…") : t("+ Add An Image")}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
