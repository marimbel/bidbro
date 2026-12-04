"use client";
import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Button, Input, Label } from "@/components/ui/primitives";
import { useDemo } from "@/lib/demo/store";
import { useOnline } from "@/lib/use-online";
import * as D from "@/lib/demo/dataset";
import { putPhoto } from "@/lib/offline/idb";

/**
 * Re-encodes the image through a canvas: resizes to max 1600px and drops EXIF metadata (including GPS)
 * before anything leaves the device. Production uploads go to a private bucket via signed URLs.
 */
export async function compressImage(file: File, maxDim = 1600, quality = 0.82): Promise<{ dataUrl: string; blob: Blob; width: number; height: number; bytes: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode failed"))), "image/jpeg", quality));
  return { dataUrl: URL.createObjectURL(blob), blob, width: canvas.width, height: canvas.height, bytes: blob.size };
}

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic"];

export function PhotoCapture({ taskId, onDone }: { taskId?: string; onDone?: () => void }) {
  const { state, dispatch } = useDemo();
  const online = useOnline();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [caption, setCaption] = useState("");
  const [visible, setVisible] = useState(true);
  const [info, setInfo] = useState<string | null>(null);

  async function pick(f?: File) {
    if (!f) return;
    if (!ALLOWED.includes(f.type)) return setInfo("Unsupported file type.");
    if (f.size > 15 * 1024 * 1024) return setInfo("Photo is larger than 15 MB.");
    try {
      const out = await compressImage(f);
      setPreview(out.dataUrl); setBlob(out.blob);
      setInfo(`Compressed ${(f.size / 1024).toFixed(0)} KB → ${(out.bytes / 1024).toFixed(0)} KB · location metadata removed`);
    } catch { setInfo("Couldn't read that image."); }
  }

  async function save() {
    if (!preview || !blob) return;
    // The compressed image lives in IndexedDB on this device; production uploads it to private storage via a signed URL.
    const photoId = crypto.randomUUID();
    try { await putPhoto(photoId, blob); } catch { setInfo("Couldn't save the photo on this device."); return; }
    dispatch({ type: "photo", actorId: state.crewUserId, photo: { projectId: D.IDS.project, src: `idb:${photoId}`, caption: caption || "Progress photo",
      kind: "progress", phase: "Cabinets", by: state.crewUserId, customerVisible: visible } });
    setPreview(null); setBlob(null); setCaption(""); setInfo(online ? "Uploaded." : "Saved on this device — will sync when you're back online.");
    onDone?.();
    void taskId;
  }

  return (
    <div className="space-y-3">
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" id="photo-input" onChange={(e) => pick(e.target.files?.[0])} />
      {!preview ? (
        <Button size="xl" className="w-full" onClick={() => input.current?.click()}><Camera className="!size-6" /> Take or choose photo</Button>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Photo preview" className="w-full rounded-bb border border-line" />
          <div className="grid gap-1"><Label htmlFor="cap">Caption</Label><Input id="cap" className="h-11" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. North wall uppers installed" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={visible} onChange={(e) => setVisible(e.target.checked)} /> Share with homeowner</label>
          <Button size="xl" className="w-full" onClick={save}>Save photo</Button>
        </>
      )}
      {info && <p role="status" className="text-xs text-muted">{info}</p>}
    </div>
  );
}
