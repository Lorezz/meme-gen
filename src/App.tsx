import { lazy, Suspense, useEffect, useRef, useState } from "react";
import ChooseMeme, { type MemeResult } from "./components/ChooseMeme.tsx";
import ElementPanel from "./components/ElementPanel.tsx";
import type { MemeStageHandle } from "./editor/MemeStage.tsx";
import { STICKERS, svgToDataUrl } from "./editor/stickers.ts";
import {
  DEFAULT_FONT,
  DEFAULT_SIZE,
  type Background,
  type ElementPatch,
  type ImageElement,
  type MemeElement,
  type OrderDirection,
  type TextElement,
} from "./editor/types.ts";
import { fitWithin, loadImage, newId, readFileAsDataURL } from "./editor/utils.ts";
import useElementWidth, { useViewportHeight } from "./hooks/useElementWidth.ts";

// Konva lives in its own chunk, so the page and gallery render before it loads.
const MemeStage = lazy(() => import("./editor/MemeStage.tsx"));

/** Longest side of the working/export resolution for uploaded photos. */
const MAX_BACKGROUND_SIDE = 1600;

function App() {
  const [background, setBackground] = useState<Background | null>(null);
  const [elements, setElements] = useState<MemeElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedMeme, setSelectedMeme] = useState<MemeResult>();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const stageRef = useRef<MemeStageHandle>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const [containerRef, containerWidth] = useElementWidth<HTMLDivElement>();
  const viewportHeight = useViewportHeight();

  const size = background ?? DEFAULT_SIZE;
  const selected = elements.find((el) => el.id === selectedId) ?? null;
  const availableHeight = viewportHeight * 0.75;
  // Same fit as MemeStage, so the loading placeholder has the stage's size.
  const displayScale = Math.min(containerWidth / size.width, availableHeight / size.height);

  // --- background -----------------------------------------------------------

  async function applyBackground(src: string) {
    try {
      setError(null);
      const img = await loadImage(src);
      const fitted = fitWithin(img.naturalWidth, img.naturalHeight, MAX_BACKGROUND_SIDE);
      setBackground({ src, ...fitted });
      setElements([]);
      setSelectedId(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleBackgroundUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;
    setSelectedMeme(undefined);
    applyBackground(await readFileAsDataURL(file));
  }

  async function chooseMeme(item: MemeResult) {
    setSelectedMeme(item);
    try {
      // Fetched as a blob so the canvas is not tainted and stays exportable.
      const response = await fetch(item.url);
      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const blob = await response.blob();
      if (background?.src.startsWith("blob:")) URL.revokeObjectURL(background.src);
      applyBackground(URL.createObjectURL(blob));
    } catch (e) {
      setError(`Unable to load template: ${(e as Error).message}`);
    }
  }

  // --- elements -------------------------------------------------------------

  function addElement(el: MemeElement) {
    setElements((els) => [...els, el]);
    setSelectedId(el.id);
  }

  function updateElement(id: string, patch: ElementPatch) {
    setElements((els) =>
      els.map((el) => (el.id === id ? ({ ...el, ...patch } as MemeElement) : el))
    );
  }

  function addText() {
    const fontSize = Math.round(size.height / 9);
    const margin = size.height * 0.03;
    // Classic layout: first caption on top, second at the bottom, then middle.
    const count = elements.filter((el) => el.type === "text").length;
    const y =
      count === 0
        ? margin
        : count === 1
        ? size.height - fontSize * 1.1 - margin
        : size.height / 2 - fontSize / 2;
    const text: TextElement = {
      id: newId(),
      type: "text",
      text: draft.trim() || "YOUR TEXT",
      x: size.width * 0.05,
      y,
      width: size.width * 0.9,
      rotation: 0,
      fontSize,
      fontFamily: DEFAULT_FONT,
      fill: "#ffffff",
      stroke: "#000000",
      outline: true,
      align: "center",
    };
    addElement(text);
    setDraft("");
  }

  async function addImage(src: string) {
    try {
      setError(null);
      const img = await loadImage(src);
      const w = img.naturalWidth || 200;
      const h = img.naturalHeight || 200;
      const ratio = (size.width * 0.3) / w;
      const el: ImageElement = {
        id: newId(),
        type: "image",
        src,
        width: w * ratio,
        height: h * ratio,
        x: (size.width - w * ratio) / 2,
        y: (size.height - h * ratio) / 2,
        rotation: 0,
      };
      addElement(el);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleStickerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    addImage(await readFileAsDataURL(file));
  }

  function deleteElement(id: string) {
    setElements((els) => els.filter((el) => el.id !== id));
    setSelectedId((current) => (current === id ? null : current));
  }

  function duplicateElement(id: string) {
    const original = elements.find((el) => el.id === id);
    if (!original) return;
    const offset = size.width * 0.03;
    addElement({ ...original, id: newId(), x: original.x + offset, y: original.y + offset });
  }

  function reorderElement(id: string, direction: OrderDirection) {
    setElements((els) => {
      const index = els.findIndex((el) => el.id === id);
      if (index < 0) return els;
      const next = [...els];
      const [item] = next.splice(index, 1);
      const target = {
        front: next.length,
        back: 0,
        forward: Math.min(next.length, index + 1),
        backward: Math.max(0, index - 1),
      }[direction];
      next.splice(target, 0, item);
      return next;
    });
  }

  function editText(id: string) {
    setSelectedId(id);
    requestAnimationFrame(() => {
      textAreaRef.current?.focus();
      textAreaRef.current?.select();
    });
  }

  // Delete / Backspace removes the selection, Escape deselects.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      if (!selectedId) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteElement(selectedId);
      } else if (e.key === "Escape") {
        setSelectedId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId]);

  // --- actions --------------------------------------------------------------

  function reset() {
    setElements([]);
    setSelectedId(null);
  }

  function download() {
    const url = stageRef.current?.toDataURL();
    if (!url) return;
    const link = document.createElement("a");
    link.download = `meme-${Date.now()}.png`;
    link.href = url;
    link.click();
  }

  return (
    <div className='p-4 md:p-10'>
      <ChooseMeme handleSelect={chooseMeme} selected={selectedMeme} />

      {error && (
        <div role='alert' className='alert alert-error mx-auto mt-4 max-w-3xl'>
          {error}
        </div>
      )}

      <div className='mx-auto mt-6 flex max-w-6xl flex-col items-start gap-6 lg:flex-row'>
        <div ref={containerRef} className='flex w-full min-w-0 justify-center lg:flex-1'>
          <Suspense
            fallback={
              <div
                className='skeleton rounded-none'
                style={{
                  width: Math.round(size.width * displayScale) || "100%",
                  height: Math.round(size.height * displayScale) || 300,
                }}
              />
            }
          >
            <MemeStage
              ref={stageRef}
              background={background}
              elements={elements}
              selectedId={selectedId}
              availableWidth={containerWidth}
              availableHeight={availableHeight}
              onSelect={setSelectedId}
              onChange={updateElement}
              onEditText={editText}
            />
          </Suspense>
        </div>

        <aside className='flex w-full flex-col gap-4 lg:w-80'>
          <fieldset className='fieldset'>
            <legend className='fieldset-legend'>Background</legend>
            <input
              className='file-input file-input-sm w-full'
              type='file'
              accept='image/jpeg,image/png,image/webp'
              onChange={handleBackgroundUpload}
            />
          </fieldset>

          <fieldset className='fieldset'>
            <legend className='fieldset-legend'>Text</legend>
            <div className='join w-full'>
              <input
                className='input input-sm join-item flex-1'
                value={draft}
                type='text'
                placeholder='Type a caption…'
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addText()}
              />
              <button className='btn btn-sm btn-primary join-item uppercase' onClick={addText}>
                add
              </button>
            </div>
          </fieldset>

          <fieldset className='fieldset'>
            <legend className='fieldset-legend'>Stickers</legend>
            <div className='grid grid-cols-6 gap-2'>
              {STICKERS.map((s) => (
                <button
                  key={s.name}
                  className='btn btn-square btn-sm p-1'
                  title={s.name}
                  aria-label={`Add ${s.name}`}
                  onClick={() => addImage(svgToDataUrl(s.svg))}
                >
                  <img src={svgToDataUrl(s.svg)} alt='' className='max-h-full max-w-full' />
                </button>
              ))}
            </div>
            <label className='label text-xs'>Or upload your own (SVG, PNG, WebP)</label>
            <input
              className='file-input file-input-sm w-full'
              type='file'
              accept='image/svg+xml,image/png,image/webp,image/jpeg'
              onChange={handleStickerUpload}
            />
          </fieldset>

          {selected && (
            <ElementPanel
              element={selected}
              maxFontSize={Math.round(size.height / 2)}
              textAreaRef={textAreaRef}
              onChange={(patch) => updateElement(selected.id, patch)}
              onOrder={(direction) => reorderElement(selected.id, direction)}
              onDuplicate={() => duplicateElement(selected.id)}
              onDelete={() => deleteElement(selected.id)}
            />
          )}

          <p className='text-xs opacity-60'>
            Tap or click to select, drag to move, use the handles to resize and
            rotate. Double-click a text to edit it.
          </p>

          <div className='flex gap-2'>
            <button className='btn flex-1 uppercase' onClick={reset}>
              reset
            </button>
            <button className='btn btn-primary flex-1 uppercase' onClick={download}>
              download
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
