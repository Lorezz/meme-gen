import { useEffect, useState } from "react";

/** Loads an image for Konva; returns undefined until the current `src` is ready. */
export default function useImage(src?: string) {
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement }>();

  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    const img = new window.Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:")) {
      img.crossOrigin = "anonymous"; // keep the canvas exportable
    }
    img.onload = () => {
      if (!cancelled) setLoaded({ src, img });
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return loaded && loaded.src === src ? loaded.img : undefined;
}
