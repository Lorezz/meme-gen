import type Konva from "konva";
import { Text } from "react-konva";
import type { TextElement } from "./types.ts";

const MIN_WIDTH = 30;

type Props = {
  el: TextElement;
  onSelect: () => void;
  onEdit: () => void;
  onChange: (patch: Partial<TextElement>) => void;
};

export default function TextNode({ el, onSelect, onEdit, onChange }: Props) {
  // Side anchors change the wrapping width live; corner anchors scale the
  // node and the scale is folded back into fontSize on transform end.
  function handleTransform(e: Konva.KonvaEventObject<Event>) {
    const node = e.target as Konva.Text;
    if (Math.abs(node.scaleY() - 1) < 0.001) {
      node.setAttrs({
        width: Math.max(MIN_WIDTH, node.width() * node.scaleX()),
        scaleX: 1,
      });
    }
  }

  function handleTransformEnd(e: Konva.KonvaEventObject<Event>) {
    const node = e.target as Konva.Text;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scale({ x: 1, y: 1 });
    onChange({
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      width: Math.max(MIN_WIDTH, node.width() * scaleX),
      fontSize: Math.max(8, el.fontSize * scaleY),
    });
  }

  return (
    <Text
      id={el.id}
      x={el.x}
      y={el.y}
      rotation={el.rotation}
      text={el.text}
      width={el.width}
      align={el.align}
      fontSize={el.fontSize}
      fontFamily={el.fontFamily}
      fill={el.fill}
      stroke={el.stroke}
      strokeEnabled={el.outline}
      // the fill is painted over the stroke, so only the outer half shows
      strokeWidth={Math.max(2, el.fontSize * 0.12)}
      fillAfterStrokeEnabled
      lineJoin='round'
      draggable
      onMouseDown={onSelect}
      onTouchStart={onSelect}
      onDblClick={onEdit}
      onDblTap={onEdit}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransform={handleTransform}
      onTransformEnd={handleTransformEnd}
    />
  );
}
