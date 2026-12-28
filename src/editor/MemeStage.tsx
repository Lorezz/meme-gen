import type Konva from "konva";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Image as KonvaImage, Layer, Rect, Stage, Transformer } from "react-konva";
import ImageNode from "./ImageNode.tsx";
import TextNode from "./TextNode.tsx";
import {
  DEFAULT_SIZE,
  type Background,
  type ElementPatch,
  type MemeElement,
} from "./types.ts";
import useImage from "./useImage.ts";

export type MemeStageHandle = {
  /** PNG data URL at the full logical (image) resolution, without selection handles. */
  toDataURL: () => string | null;
};

type Props = {
  ref?: Ref<MemeStageHandle>;
  background: Background | null;
  elements: MemeElement[];
  selectedId: string | null;
  availableWidth: number;
  availableHeight: number;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: ElementPatch) => void;
  onEditText: (id: string) => void;
};

const TEXT_ANCHORS = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "middle-left",
  "middle-right",
];
const IMAGE_ANCHORS = ["top-left", "top-right", "bottom-left", "bottom-right"];

const isTouch =
  typeof window !== "undefined" &&
  window.matchMedia("(pointer: coarse)").matches;

export default function MemeStage({
  ref,
  background,
  elements,
  selectedId,
  availableWidth,
  availableHeight,
  onSelect,
  onChange,
  onEditText,
}: Props) {
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const bgImage = useImage(background?.src);
  const [fontsReady, setFontsReady] = useState(false);

  // Elements live in image pixels; the stage is only scaled for display.
  const width = background?.width ?? DEFAULT_SIZE.width;
  const height = background?.height ?? DEFAULT_SIZE.height;
  const scale = Math.max(
    0.05,
    Math.min(availableWidth / width, availableHeight / height)
  );
  const selected = elements.find((el) => el.id === selectedId);

  // Canvas text is measured once; re-measure when the webfont arrives.
  useEffect(() => {
    document.fonts
      .load("64px Anton")
      .catch(() => undefined)
      .then(() => setFontsReady(true));
  }, []);

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const node = selectedId ? stage.findOne(`#${selectedId}`) : undefined;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedId, elements, fontsReady, scale]);

  useImperativeHandle(
    ref,
    () => ({
      toDataURL() {
        const stage = stageRef.current;
        if (!stage) return null;
        // Render at scale 1 so the export is exactly width x height,
        // with no rounding from the display size.
        const tr = trRef.current;
        const display = { width: stage.width(), height: stage.height(), scale: stage.scaleX() };
        tr?.visible(false);
        stage.setAttrs({ width, height, scaleX: 1, scaleY: 1 });
        const url = stage.toDataURL({ pixelRatio: 1 });
        stage.setAttrs({
          width: display.width,
          height: display.height,
          scaleX: display.scale,
          scaleY: display.scale,
        });
        tr?.visible(true);
        stage.draw();
        return url;
      },
    }),
    [width, height]
  );

  function handlePointerDown(e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    // The canvas isn't focusable: move focus off any panel field so keyboard
    // shortcuts reach the editor again (and the mobile keyboard closes).
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.matches("input, textarea, select")) {
      active.blur();
    }
    const target = e.target;
    if (target === target.getStage() || target.hasName("background")) {
      onSelect(null);
    }
  }

  if (availableWidth <= 0) return null;

  return (
    <Stage
      ref={stageRef}
      width={Math.round(width * scale)}
      height={Math.round(height * scale)}
      scaleX={scale}
      scaleY={scale}
      onMouseDown={handlePointerDown}
      onTouchStart={handlePointerDown}
    >
      <Layer listening={true}>
        {/* preventDefault={false}: touching the background still scrolls the page */}
        {background && bgImage ? (
          <KonvaImage
            name='background'
            image={bgImage}
            width={width}
            height={height}
            preventDefault={false}
          />
        ) : (
          <Rect
            name='background'
            width={width}
            height={height}
            fill='white'
            preventDefault={false}
          />
        )}
      </Layer>
      <Layer>
        {elements.map((el) =>
          el.type === "text" ? (
            <TextNode
              key={`${el.id}-${fontsReady}`}
              el={el}
              onSelect={() => onSelect(el.id)}
              onEdit={() => onEditText(el.id)}
              onChange={(patch) => onChange(el.id, patch)}
            />
          ) : (
            <ImageNode
              key={el.id}
              el={el}
              onSelect={() => onSelect(el.id)}
              onChange={(patch) => onChange(el.id, patch)}
            />
          )
        )}
        <Transformer
          ref={trRef}
          keepRatio
          flipEnabled={false}
          rotationSnaps={[0, 90, 180, 270]}
          enabledAnchors={selected?.type === "text" ? TEXT_ANCHORS : IMAGE_ANCHORS}
          anchorSize={isTouch ? 22 : 10}
          anchorCornerRadius={isTouch ? 11 : 2}
          rotateAnchorOffset={isTouch ? 36 : 24}
          padding={isTouch ? 8 : 4}
          borderStroke='#bd93f9'
          anchorStroke='#bd93f9'
          boundBoxFunc={(oldBox, newBox) =>
            Math.abs(newBox.width) < 20 || Math.abs(newBox.height) < 10
              ? oldBox
              : newBox
          }
        />
      </Layer>
    </Stage>
  );
}
