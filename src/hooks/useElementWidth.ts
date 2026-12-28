import { useEffect, useRef, useState } from "react";

/** Tracks an element's content width with a ResizeObserver. */
export default function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}

const readViewport = () => ({ width: window.innerWidth, height: window.innerHeight });

export function useViewportSize() {
  const [size, setSize] = useState(readViewport);

  useEffect(() => {
    const update = () => setSize(readViewport());
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return size;
}
