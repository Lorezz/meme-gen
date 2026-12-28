export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Unable to load image"));
    img.src = src;
  });
}

export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Scale (w, h) down so the longest side is at most `max`. */
export function fitWithin(w: number, h: number, max: number) {
  const ratio = Math.min(1, max / Math.max(w, h));
  return { width: Math.round(w * ratio), height: Math.round(h * ratio) };
}

// crypto.randomUUID needs a secure context, which breaks testing on a phone over LAN http.
export const newId = () =>
  `el-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

/** Synchronous, so it can run inside a click handler before navigator.share. */
export function dataUrlToFile(dataUrl: string, name: string): File {
  const [header, base64] = dataUrl.split(",");
  const type = /data:([^;]+)/.exec(header)?.[1] ?? "image/png";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], name, { type });
}

/**
 * Touch devices that can share image files (iOS Safari, Android Chrome): there
 * the system share sheet is the natural way to save or send a meme.
 */
export const canShareImagesOnMobile = (() => {
  if (typeof window === "undefined" || !navigator.canShare) return false;
  if (!window.matchMedia("(pointer: coarse)").matches) return false;
  try {
    return navigator.canShare({ files: [new File([""], "meme.png", { type: "image/png" })] });
  } catch {
    return false;
  }
})();
