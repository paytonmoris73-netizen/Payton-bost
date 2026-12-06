/* Upload helpers for Shorts, long-form videos, carousels and stories. Files live in IndexedDB (src/media.ts);
   in production they go to object storage with signed URLs, server-side checks and transcoded renditions. */
import { checkVideo, imageToBlob, putMedia } from "../media";

export const MAX_SHORT_SECONDS = 60;
export const MAX_LONG_SECONDS = 3 * 3600, MAX_LONG_MB = 800, MAX_IMAGES = 10;
export { checkVideo as checkShort, imageToBlob };

export interface VideoInfo { seconds: number; width: number; height: number }
function probe(file: Blob): Promise<VideoInfo> {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file); const v = document.createElement("video"); v.preload = "metadata"; v.muted = true;
    const done = (fn: () => void) => { URL.revokeObjectURL(u); fn(); };
    v.onloadedmetadata = () => done(() => res({ seconds: v.duration, width: v.videoWidth, height: v.videoHeight }));
    v.onerror = () => done(() => rej(new Error("Couldn't read that video. MP4 (H.264) or WebM work everywhere.")));
    v.src = u;
  });
}
/** Long-form upload rules: type, size, length, and that it actually decodes. */
export async function checkLong(file: File): Promise<VideoInfo> {
  if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) throw new Error("Please choose an MP4, WebM or MOV video.");
  if (file.size > MAX_LONG_MB * 1024 * 1024) throw new Error(`That video is over ${MAX_LONG_MB} MB. Export it at 1080p or lower.`);
  const info = await probe(file);
  if (!Number.isFinite(info.seconds) || info.seconds < 1) throw new Error("That video seems to be empty.");
  if (info.seconds > MAX_LONG_SECONDS) throw new Error("Videos can be up to 3 hours long.");
  return info;
}
export async function shortInfo(file: Blob): Promise<VideoInfo> { return probe(file); }

/** Grabs one frame as a JPEG (cover frames and auto thumbnails). */
export function captureFrame(src: Blob, at: number, max = 960): Promise<Blob> {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(src); const v = document.createElement("video"); v.muted = true; v.preload = "auto"; v.playsInline = true;
    const fail = () => { URL.revokeObjectURL(u); rej(new Error("Couldn't capture a frame from that video.")); };
    v.onloadedmetadata = () => { v.currentTime = Math.min(Math.max(0, at), Math.max(0, v.duration - 0.1)); };
    v.onseeked = () => {
      const k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight)); const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k));
      try { c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height); } catch { return fail(); }
      URL.revokeObjectURL(u); c.toBlob((b) => (b ? res(b) : fail()), "image/jpeg", 0.82);
    };
    v.onerror = fail; v.src = u;
  });
}

/** Reads a file in chunks so the progress bar reflects real bytes processed. */
export async function readWithProgress(file: Blob, onProgress: (f: number) => void, signal?: AbortSignal): Promise<Blob> {
  if (!("stream" in file)) { onProgress(1); return file; }
  const reader = file.stream().getReader(); const parts: BlobPart[] = []; let got = 0;
  for (;;) {
    if (signal?.aborted) { reader.cancel().catch(() => undefined); throw new DOMException("Cancelled", "AbortError"); }
    const { done, value } = await reader.read(); if (done) break;
    parts.push(value); got += value.byteLength; onProgress(Math.min(1, got / Math.max(1, file.size)));
  }
  return new Blob(parts, { type: file.type });
}

/** Saves a file and turns storage errors into something a person can act on. */
export async function store(id: string, blob: Blob): Promise<void> {
  try {
    const est = await navigator.storage?.estimate?.();
    if (est?.quota && est.usage !== undefined && est.quota - est.usage < blob.size * 1.1) throw new Error("Not enough storage on this device for that file. Free some space or choose a smaller file.");
    await putMedia(id, blob);
  } catch (e) {
    const m = (e as Error).message || "";
    throw new Error(/storage|quota/i.test(m) ? m : "Couldn't save that file on this device. Try again, or choose a smaller file.");
  }
}
export const mediaId = () => "m_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
