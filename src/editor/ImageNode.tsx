import type Konva from "konva";
import { Image as KonvaImage } from "react-konva";
import type { ImageElement } from "./types.ts";
import useImage from "./useImage.ts";

type Props = {
  el: ImageElement;
  onSelect: () => void;
  onChange: (patch: Partial<ImageElement>) => void;
};

export default function ImageNode({ el, onSelect, onChange }: Props) {
  const image = useImage(el.src);

  function handleTransformEnd(e: Konva.KonvaEventObject<Event>) {
    const node = e.target as Konva.Image;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scale({ x: 1, y: 1 });
    onChange({
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      width: Math.max(10, node.width() * scaleX),
      height: Math.max(10, node.height() * scaleY),
    });
  }

  if (!image) return null;

  return (
    <KonvaImage
      id={el.id}
      image={image}
      x={el.x}
      y={el.y}
      width={el.width}
      height={el.height}
      rotation={el.rotation}
      draggable
      onMouseDown={onSelect}
      onTouchStart={onSelect}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={handleTransformEnd}
    />
  );
}
