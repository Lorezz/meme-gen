import type { Ref } from "react";
import {
  FONTS,
  type ElementPatch,
  type MemeElement,
  type OrderDirection,
  type TextElement,
} from "../editor/types.ts";
import { CloseIcon, CopyIcon, TrashIcon } from "./icons.tsx";

export type PanelTab = "text" | "style" | "layer";

/** Height of the mobile bottom sheet (h-60); App sizes the canvas to stay above it. */
export const MOBILE_SHEET_HEIGHT = 240;

type Props = {
  element: MemeElement;
  maxFontSize: number;
  textAreaRef: Ref<HTMLTextAreaElement>;
  /** Active section in the mobile sheet; on desktop every section is shown. */
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  onChange: (patch: ElementPatch) => void;
  onOrder: (direction: OrderDirection) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClose: () => void;
  className?: string;
};

const TABS: { id: PanelTab; label: string }[] = [
  { id: "text", label: "Text" },
  { id: "style", label: "Style" },
  { id: "layer", label: "Layer" },
];

const ORDER_BUTTONS: { direction: OrderDirection; label: string; title: string }[] = [
  { direction: "back", label: "Bottom", title: "Send to back" },
  { direction: "backward", label: "Down", title: "Send backward" },
  { direction: "forward", label: "Up", title: "Bring forward" },
  { direction: "front", label: "Top", title: "Bring to front" },
];

const ALIGNS: TextElement["align"][] = ["left", "center", "right"];

// The default btn background is base-200, the same as the card: lift it a step.
const BTN = "btn btn-sm border-base-300 bg-base-100";

/**
 * Bottom sheet with tabs on small screens, a regular card with every section
 * on desktop (lg+).
 */
export default function ElementPanel({
  element,
  maxFontSize,
  textAreaRef,
  tab,
  onTabChange,
  onChange,
  onOrder,
  onDuplicate,
  onDelete,
  onClose,
  className = "",
}: Props) {
  const isText = element.type === "text";
  // Stickers only have the layer section, so they need no tabs.
  const section = (id: PanelTab) =>
    !isText || tab === id ? "flex flex-col gap-3" : "hidden lg:flex lg:flex-col lg:gap-3";

  return (
    <div
      className={`card fixed inset-x-0 bottom-0 z-30 h-60 rounded-t-2xl rounded-b-none border-t border-base-300 bg-base-200 shadow-[0_-8px_24px_rgba(0,0,0,0.35)] lg:static lg:h-auto lg:rounded-box lg:border lg:border-primary/40 lg:shadow-none ${className}`}
    >
      <div className='card-body gap-3 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]'>
        <div className='flex items-center gap-2'>
          <h2 className={`card-title flex-1 text-base ${isText ? "hidden lg:flex" : ""}`}>
            {isText ? "Edit text" : "Edit sticker"}
          </h2>
          {isText && (
            <div
              role='tablist'
              aria-label='Text settings'
              className='tabs tabs-box tabs-sm flex-1 lg:hidden'
            >
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role='tab'
                  aria-selected={tab === t.id}
                  className={`tab flex-1 ${tab === t.id ? "tab-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <button
            className='btn btn-circle btn-ghost btn-sm'
            aria-label='Deselect'
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        {element.type === "text" && (
          <>
            <div className={section("text")}>
              <textarea
                ref={textAreaRef}
                className='textarea w-full text-base sm:text-sm'
                rows={2}
                value={element.text}
                onChange={(e) => onChange({ text: e.target.value })}
              />

              <label className='flex items-center gap-3'>
                <span className='w-12 text-sm'>Size</span>
                <input
                  type='range'
                  className='range range-primary range-sm flex-1'
                  min={8}
                  max={Math.max(maxFontSize, Math.round(element.fontSize))}
                  value={Math.round(element.fontSize)}
                  onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
                />
                <span className='w-10 text-right text-sm tabular-nums'>
                  {Math.round(element.fontSize)}
                </span>
              </label>
            </div>

            <div className={section("style")}>
              <label className='flex items-center gap-3'>
                <span className='w-12 text-sm'>Font</span>
                <select
                  className='select select-sm flex-1 text-base sm:text-sm'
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

              <div className='flex flex-wrap items-center gap-x-5 gap-y-2'>
                <label className='flex items-center gap-2 text-sm'>
                  Fill
                  <input
                    type='color'
                    className='h-7 w-9 cursor-pointer rounded'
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
                </label>
                <input
                  type='color'
                  aria-label='Outline color'
                  className='h-7 w-9 cursor-pointer rounded disabled:opacity-30'
                  value={element.stroke}
                  disabled={!element.outline}
                  onChange={(e) => onChange({ stroke: e.target.value })}
                />
              </div>

              <div className='join w-full'>
                {ALIGNS.map((align) => (
                  <button
                    key={align}
                    className={`join-item flex-1 capitalize ${
                      element.align === align ? "btn btn-sm btn-primary" : BTN
                    }`}
                    onClick={() => onChange({ align })}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className={section("layer")}>
          <div>
            <span className='mb-1 block text-sm'>Layer</span>
            <div className='join w-full'>
              {ORDER_BUTTONS.map((b) => (
                <button
                  key={b.direction}
                  className={`${BTN} join-item flex-1`}
                  title={b.title}
                  onClick={() => onOrder(b.direction)}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className='flex gap-2'>
            <button className={`${BTN} flex-1`} onClick={onDuplicate}>
              <CopyIcon width={16} height={16} /> Duplicate
            </button>
            <button className='btn btn-sm btn-error btn-soft flex-1' onClick={onDelete}>
              <TrashIcon width={16} height={16} /> Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
