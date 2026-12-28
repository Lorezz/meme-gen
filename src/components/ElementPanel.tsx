import type { Ref } from "react";
import {
  FONTS,
  type ElementPatch,
  type MemeElement,
  type OrderDirection,
  type TextElement,
} from "../editor/types.ts";

type Props = {
  element: MemeElement;
  maxFontSize: number;
  textAreaRef: Ref<HTMLTextAreaElement>;
  onChange: (patch: ElementPatch) => void;
  onOrder: (direction: OrderDirection) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

const ORDER_BUTTONS: { direction: OrderDirection; label: string; title: string }[] = [
  { direction: "back", label: "⇊", title: "Send to back" },
  { direction: "backward", label: "↓", title: "Send backward" },
  { direction: "forward", label: "↑", title: "Bring forward" },
  { direction: "front", label: "⇈", title: "Bring to front" },
];

const ALIGNS: TextElement["align"][] = ["left", "center", "right"];

export default function ElementPanel({
  element,
  maxFontSize,
  textAreaRef,
  onChange,
  onOrder,
  onDuplicate,
  onDelete,
}: Props) {
  return (
    <div className='card bg-base-200'>
      <div className='card-body gap-3 p-4'>
        <h3 className='card-title text-base'>
          {element.type === "text" ? "Selected text" : "Selected sticker"}
        </h3>

        {element.type === "text" && (
          <>
            <textarea
              ref={textAreaRef}
              className='textarea w-full'
              rows={2}
              value={element.text}
              onChange={(e) => onChange({ text: e.target.value })}
            />

            <label className='flex items-center gap-3'>
              <span className='w-12 text-sm'>Size</span>
              <input
                type='range'
                className='range range-sm flex-1'
                min={8}
                max={Math.max(maxFontSize, Math.round(element.fontSize))}
                value={Math.round(element.fontSize)}
                onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
              />
              <span className='w-10 text-right text-sm'>
                {Math.round(element.fontSize)}
              </span>
            </label>

            <label className='flex items-center gap-3'>
              <span className='w-12 text-sm'>Font</span>
              <select
                className='select select-sm flex-1'
                value={element.fontFamily}
                onChange={(e) => onChange({ fontFamily: e.target.value })}
              >
                {FONTS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>

            <div className='flex flex-wrap items-center gap-4'>
              <label className='flex items-center gap-2 text-sm'>
                Fill
                <input
                  type='color'
                  value={element.fill}
                  onChange={(e) => onChange({ fill: e.target.value })}
                />
              </label>
              <label className='flex items-center gap-2 text-sm'>
                <input
                  type='checkbox'
                  className='checkbox checkbox-sm'
                  checked={element.outline}
                  onChange={(e) => onChange({ outline: e.target.checked })}
                />
                Outline
                <input
                  type='color'
                  value={element.stroke}
                  disabled={!element.outline}
                  onChange={(e) => onChange({ stroke: e.target.value })}
                />
              </label>
            </div>

            <div className='join'>
              {ALIGNS.map((align) => (
                <button
                  key={align}
                  className={`btn btn-sm join-item ${
                    element.align === align ? "btn-active" : ""
                  }`}
                  onClick={() => onChange({ align })}
                >
                  {align}
                </button>
              ))}
            </div>
          </>
        )}

        <div className='flex flex-wrap items-center gap-2'>
          <span className='text-sm'>Layer</span>
          <div className='join'>
            {ORDER_BUTTONS.map((b) => (
              <button
                key={b.direction}
                className='btn btn-sm join-item'
                title={b.title}
                aria-label={b.title}
                onClick={() => onOrder(b.direction)}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div className='flex gap-2'>
          <button className='btn btn-sm flex-1' onClick={onDuplicate}>
            Duplicate
          </button>
          <button className='btn btn-sm btn-error flex-1' onClick={onDelete}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
