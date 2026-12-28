import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import BackgroundDrawer, { type MemeResult } from "./components/BackgroundDrawer.tsx";
import ConfirmDialog, { type DialogAction } from "./components/ConfirmDialog.tsx";
import ElementPanel, { MOBILE_SHEET_HEIGHT, type PanelTab } from "./components/ElementPanel.tsx";
import {
  DownloadIcon,
  PlusIcon,
  RedoIcon,
  ShareIcon,
  TrashIcon,
  UndoIcon,
  UploadIcon,
} from "./components/icons.tsx";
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
import useElementsHistory from "./editor/useElementsHistory.ts";
import {
  canShareImagesOnMobile,
  dataUrlToFile,
  fitWithin,
  loadImage,
  newId,
  readFileAsDataURL,
} from "./editor/utils.ts";
import useElementWidth, { useViewportSize } from "./hooks/useElementWidth.ts";

// Konva lives in its own chunk, so the page renders before it loads.
const MemeStage = lazy(() => import("./editor/MemeStage.tsx"));

/** Longest side of the working/export resolution for uploaded photos. */
const MAX_BACKGROUND_SIDE = 1600;
const DRAWER_ID = "background-drawer";
const LG_BREAKPOINT = 1024;
const HEADER_HEIGHT = 56; // min-h-14
const CANVAS_TOOLBAR_HEIGHT = 32; // undo/redo/clear row under the canvas, incl. gap

type Snapshot = { background: Background | null; elements: MemeElement[] };

/** Input types where keys don't edit text, so editor shortcuts stay active. */
const NON_TEXT_INPUTS = new Set(["range", "checkbox", "radio", "color", "button", "file"]);

/** True where Delete/Backspace/Cmd+Z belong to the field, not to the editor. */
function isTypingTarget(target: HTMLElement) {
  if (target.closest("textarea, select, [contenteditable], dialog")) return true;
  return target instanceof HTMLInputElement && !NON_TEXT_INPUTS.has(target.type);
}

function App() {
  const [background, setBackground] = useState<Background | null>(null);
  const {
    elements,
    setElements,
    undo,
    redo,
    reset: resetElements,
    canUndo,
    canRedo,
  } = useElementsHistory();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedMeme, setSelectedMeme] = useState<MemeResult>();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [confirm, setConfirm] = useState<"new" | "clear" | null>(null);
  const [saved, setSaved] = useState<Snapshot | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab>("text");

  const stageRef = useRef<MemeStageHandle>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const blobUrlRef = useRef<string | null>(null);
  const [containerRef, containerWidth] = useElementWidth<HTMLDivElement>();
  const viewport = useViewportSize();

  const size = background ?? DEFAULT_SIZE;
  const selected = elements.find((el) => el.id === selectedId) ?? null;
  const isDesktop = viewport.width >= LG_BREAKPOINT;
  // On mobile the canvas and its toolbar always fit between the header and the
  // edit sheet, so the canvas never resizes when something gets selected.
  const availableHeight = isDesktop
    ? viewport.height * 0.75
    : Math.max(
        200,
        viewport.height - HEADER_HEIGHT - MOBILE_SHEET_HEIGHT - CANVAS_TOOLBAR_HEIGHT - 32
      );
  const isPristine = !background && elements.length === 0;
  // Same fit as MemeStage, so the loading placeholder has the stage's size.
  const displayScale = Math.min(containerWidth / size.width, availableHeight / size.height);
  const isDirty =
    elements.length > 0 &&
    !(saved && saved.elements === elements && saved.background === background);

  // --- background -----------------------------------------------------------

  function replaceBackground(next: Background | null) {
    if (blobUrlRef.current && blobUrlRef.current !== next?.src) {
      URL.revokeObjectURL(blobUrlRef.current);
    }
    blobUrlRef.current = next?.src.startsWith("blob:") ? next.src : null;
    setBackground(next);
    resetElements(); // a new background starts a new meme: no undo across it
    setSelectedId(null);
    setError(null);
  }

  async function setBackgroundFromSrc(src: string) {
    const img = await loadImage(src);
    const fitted = fitWithin(img.naturalWidth, img.naturalHeight, MAX_BACKGROUND_SIDE);
    replaceBackground({ src, ...fitted });
  }

  async function pickTemplate(meme: MemeResult) {
    // Fetched as a blob so the canvas is not tainted and stays exportable.
    const response = await fetch(meme.url);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    try {
      await setBackgroundFromSrc(url);
    } catch (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
    setSelectedMeme(meme);
    setDrawerOpen(false);
  }

  async function uploadBackground(file: File) {
    await setBackgroundFromSrc(await readFileAsDataURL(file));
    setSelectedMeme(undefined);
    setDrawerOpen(false);
  }

  function startBlank() {
    replaceBackground(null);
    setSelectedMeme(undefined);
    setDrawerOpen(false);
  }

  function startNewMeme() {
    replaceBackground(null);
    setSelectedMeme(undefined);
    setDrawerOpen(true);
  }

  function requestNewMeme() {
    if (isDirty) setConfirm("new");
    else startNewMeme();
  }

  // --- elements -------------------------------------------------------------

  function addElement(el: MemeElement) {
    setElements((els) => [...els, el]);
    setSelectedId(el.id);
    if (el.type === "text") setPanelTab("text");
    if (!isDesktop) {
      // Close the keyboard and bring the canvas back above the edit sheet.
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  /**
   * `continuous` marks edits that arrive in bursts (typing, sliders, color
   * pickers): they merge into one undo step per element and field.
   */
  function updateElement(id: string, patch: ElementPatch, continuous = false) {
    const key = continuous ? `${id}:${Object.keys(patch).sort().join(",")}` : undefined;
    setElements((els) => {
      const target = els.find((el) => el.id === id);
      const record = target as Record<string, unknown> | undefined;
      // Skip no-op patches so they don't become empty undo steps.
      if (!record || Object.entries(patch).every(([k, v]) => record[k] === v)) return els;
      return els.map((el) => (el === target ? ({ ...el, ...patch } as MemeElement) : el));
    }, key);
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

  // Stable (only uses stable setters) so the keyboard effect can depend on it.
  const deleteElement = useCallback(
    (id: string) => {
      setElements((els) =>
        els.some((el) => el.id === id) ? els.filter((el) => el.id !== id) : els
      );
      setSelectedId((current) => (current === id ? null : current));
    },
    [setElements]
  );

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
      if (target === index) return els; // already there: no undo step
      next.splice(target, 0, item);
      return next;
    });
  }

  function editText(id: string) {
    setSelectedId(id);
    setPanelTab("text");
    requestAnimationFrame(() => {
      textAreaRef.current?.focus();
      textAreaRef.current?.select();
    });
  }

  function clearElements() {
    setElements(() => []);
    setSelectedId(null);
  }

  // --- export ---------------------------------------------------------------

  function download() {
    const url = stageRef.current?.toDataURL();
    if (!url) return;
    const link = document.createElement("a");
    link.download = `meme-${Date.now()}.png`;
    link.href = url;
    link.click();
    setSaved({ background, elements });
  }

  async function share() {
    const url = stageRef.current?.toDataURL();
    if (!url) return;
    // Everything before navigator.share stays synchronous: iOS Safari rejects
    // a share that doesn't start directly from the tap.
    const file = dataUrlToFile(url, `meme-${Date.now()}.png`);
    const snapshot: Snapshot = { background, elements };
    try {
      await navigator.share({ files: [file], title: "Meme" });
      setSaved(snapshot);
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // closed the share sheet
      setError(`Couldn't share the meme: ${(e as Error).message}. Try Download instead.`);
    }
  }

  // --- keyboard & unload ----------------------------------------------------

  // Cmd/Ctrl+Z undo, Shift+Cmd/Ctrl+Z or Ctrl+Y redo, Delete / Backspace
  // removes the selection, Escape deselects or closes the drawer. Inside text
  // fields the browser's own shortcuts apply.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (isTypingTarget(e.target as HTMLElement)) return;
      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && (key === "z" || key === "y")) {
        if (drawerOpen) return;
        e.preventDefault();
        if (key === "y" || e.shiftKey) redo();
        else undo();
      } else if (e.key === "Escape") {
        if (drawerOpen) setDrawerOpen(false);
        else setSelectedId(null);
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedId && !drawerOpen) {
        e.preventDefault();
        deleteElement(selectedId);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, drawerOpen, undo, redo, deleteElement]);

  // Warn before leaving the page with an unsaved meme.
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  // --- dialogs --------------------------------------------------------------

  const dialogs: Record<"new" | "clear", { title: string; message: string; actions: DialogAction[] }> = {
    new: {
      title: "Save your meme?",
      message: "This meme hasn't been downloaded yet. Save it before starting a new one?",
      actions: [
        { label: "Cancel", className: "btn-ghost", onClick: () => undefined },
        { label: "Discard", className: "btn-error btn-soft", onClick: startNewMeme },
        {
          label: "Download & new",
          className: "btn-primary",
          onClick: () => {
            download();
            startNewMeme();
          },
        },
      ],
    },
    clear: {
      title: "Clear the meme?",
      message: "All texts and stickers will be removed. The background stays.",
      actions: [
        { label: "Cancel", className: "btn-ghost", onClick: () => undefined },
        { label: "Clear", className: "btn-error", onClick: clearElements },
      ],
    },
  };
  const dialog = dialogs[confirm ?? "new"];

  return (
    <div className='drawer'>
      <input
        id={DRAWER_ID}
        type='checkbox'
        className='drawer-toggle'
        checked={drawerOpen}
        onChange={(e) => setDrawerOpen(e.target.checked)}
      />

      <div className='drawer-content flex min-h-screen flex-col'>
        <header className='navbar sticky top-0 z-30 min-h-14 gap-2 border-b border-base-300 bg-base-100/90 px-4 backdrop-blur'>
          <div className='flex flex-1 items-center gap-2'>
            <img src='/logo.png' alt='' className='h-7 w-7' />
            <span className='font-[Anton] text-2xl tracking-wider'>MEME GEN</span>
          </div>
          {/* On an untouched canvas the call to action is New meme; Download appears once there's something to save. */}
          <button className={`btn btn-sm ${isPristine ? "btn-primary" : ""}`} onClick={requestNewMeme}>
            <PlusIcon width={16} height={16} />
            New<span className='-ml-1 hidden sm:inline'>&nbsp;meme</span>
          </button>
          {/* Where the share sheet exists it's the main way out (Save to Photos, send to apps). */}
          {!isPristine && (
            <button
              className={`btn btn-sm ${canShareImagesOnMobile ? "" : "btn-primary"}`}
              aria-label='Download'
              onClick={download}
            >
              <DownloadIcon width={16} height={16} />
              <span className='hidden sm:inline'>Download</span>
            </button>
          )}
          {!isPristine && canShareImagesOnMobile && (
            <button className='btn btn-primary btn-sm' aria-label='Share' onClick={share}>
              <ShareIcon width={16} height={16} />
              <span className='hidden sm:inline'>Share</span>
            </button>
          )}
        </header>

        <main
          className={`mx-auto grid w-full max-w-6xl flex-1 content-start gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6 lg:p-8 ${
            selected ? "pb-64" : "" // room to scroll the tools out from under the mobile sheet
          }`}
        >
          {/* Desktop: the canvas stays in view while the sidebar scrolls to the edit panel. */}
          <section className='flex min-w-0 flex-col gap-2 lg:sticky lg:top-22 lg:self-start'>
            {error && (
              <div role='alert' className='alert alert-error alert-soft'>
                <span className='flex-1'>{error}</span>
                <button className='btn btn-ghost btn-xs' onClick={() => setError(null)}>
                  Dismiss
                </button>
              </div>
            )}

            <div ref={containerRef} className='flex justify-center rounded-box bg-base-200 p-2 sm:p-4'>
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

            {/* h-6 + gap-2 = CANVAS_TOOLBAR_HEIGHT */}
            <div className='flex h-6 items-center justify-between gap-2'>
              <div className='flex gap-1'>
                <button
                  className='btn btn-ghost btn-xs'
                  disabled={!canUndo}
                  title='Undo (Ctrl/Cmd+Z)'
                  onClick={undo}
                >
                  <UndoIcon width={14} height={14} /> Undo
                </button>
                <button
                  className='btn btn-ghost btn-xs'
                  disabled={!canRedo}
                  title='Redo (Shift+Ctrl/Cmd+Z)'
                  onClick={redo}
                >
                  <RedoIcon width={14} height={14} /> Redo
                </button>
              </div>
              <button
                className='btn btn-ghost btn-xs shrink-0'
                disabled={elements.length === 0}
                onClick={() => setConfirm("clear")}
              >
                <TrashIcon width={14} height={14} /> Clear
              </button>
            </div>
          </section>

          <aside className='flex flex-col gap-4'>
            {selected && (
              <ElementPanel
                element={selected}
                maxFontSize={Math.round(size.height / 2)}
                textAreaRef={textAreaRef}
                tab={panelTab}
                onTabChange={setPanelTab}
                className='lg:order-last'
                onChange={(patch) => updateElement(selected.id, patch, true)}
                onOrder={(direction) => reorderElement(selected.id, direction)}
                onDuplicate={() => duplicateElement(selected.id)}
                onDelete={() => deleteElement(selected.id)}
                onClose={() => setSelectedId(null)}
              />
            )}

            <div className='card bg-base-200'>
              <div className='card-body gap-3 p-4'>
                <h2 className='card-title text-base'>Add text</h2>
                <div className='join w-full'>
                  <input
                    className='input join-item flex-1 text-base sm:text-sm'
                    value={draft}
                    type='text'
                    placeholder='Type a caption…'
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addText()}
                  />
                  <button className='btn btn-primary join-item' onClick={addText}>
                    <PlusIcon width={16} height={16} /> Add
                  </button>
                </div>
              </div>
            </div>

            <div className='card bg-base-200'>
              <div className='card-body gap-3 p-4'>
                <h2 className='card-title text-base'>Stickers</h2>
                <div className='grid grid-cols-6 gap-2'>
                  {STICKERS.map((s) => (
                    <button
                      key={s.name}
                      className='btn aspect-square h-auto w-full bg-base-100 p-1.5'
                      title={s.name}
                      aria-label={`Add ${s.name}`}
                      onClick={() => addImage(svgToDataUrl(s.svg))}
                    >
                      <img src={svgToDataUrl(s.svg)} alt='' className='max-h-full max-w-full' />
                    </button>
                  ))}
                </div>
                <label className='btn btn-outline btn-sm btn-block'>
                  <UploadIcon width={16} height={16} /> Upload sticker
                  <input
                    type='file'
                    className='hidden'
                    accept='image/svg+xml,image/png,image/webp,image/jpeg'
                    onChange={handleStickerUpload}
                  />
                </label>
                <p className='text-xs opacity-60'>SVG, PNG or WebP, ideally with transparency.</p>
              </div>
            </div>
          </aside>
        </main>
      </div>

      <div className='drawer-side z-40'>
        <label htmlFor={DRAWER_ID} aria-label='Close' className='drawer-overlay' />
        <BackgroundDrawer
          selectedId={selectedMeme?.id}
          onPickTemplate={pickTemplate}
          onUpload={uploadBackground}
          onBlank={startBlank}
          onClose={() => setDrawerOpen(false)}
        />
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={dialog.title}
        message={dialog.message}
        actions={dialog.actions}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}

export default App;
