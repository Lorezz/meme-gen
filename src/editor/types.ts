type ElementBase = {
  id: string;
  x: number;
  y: number;
  rotation: number;
};

export type TextElement = ElementBase & {
  type: "text";
  text: string;
  /** Wrapping box width, in image pixels. */
  width: number;
  fontSize: number;
  fontFamily: string;
  fill: string;
  stroke: string;
  outline: boolean;
  align: "left" | "center" | "right";
};

/** Raster or SVG overlay (stickers, uploaded images). */
export type ImageElement = ElementBase & {
  type: "image";
  src: string;
  width: number;
  height: number;
};

export type MemeElement = TextElement | ImageElement;
export type ElementPatch = Partial<TextElement> | Partial<ImageElement>;

export type Background = {
  src: string;
  /** Logical meme size in image pixels: the export resolution. */
  width: number;
  height: number;
};

export type OrderDirection = "front" | "forward" | "backward" | "back";

export const DEFAULT_SIZE = { width: 800, height: 600 };

export const FONTS = [
  { label: "Impact", value: "Impact, Anton, sans-serif" },
  { label: "Anton", value: "Anton, Impact, sans-serif" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
];

export const DEFAULT_FONT = FONTS[0].value;
