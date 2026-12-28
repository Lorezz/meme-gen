import { useEffect, useState } from "react";
import { BlankIcon, CloseIcon, SearchIcon, UploadIcon } from "./icons.tsx";

export type MemeResult = {
  id: string;
  name: string;
  url: string;
  width: number;
  height: number;
  box_count: number;
  captions: number;
};

type Props = {
  selectedId?: string;
  /** Each handler rejects on failure; the error is shown in the drawer. */
  onPickTemplate: (meme: MemeResult) => Promise<void>;
  onUpload: (file: File) => Promise<void>;
  onBlank: () => void;
  onClose: () => void;
};

type Status = "loading" | "ready" | "error";

export default function BackgroundDrawer({
  selectedId,
  onPickTemplate,
  onUpload,
  onBlank,
  onClose,
}: Props) {
  const [memes, setMemes] = useState<MemeResult[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    fetch("https://api.imgflip.com/get_memes")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (cancelled) return;
        setMemes(json.data.memes);
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function run(id: string, task: () => Promise<void>) {
    setBusy(id);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(`Couldn't load that image: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? memes.filter((m) => m.name.toLowerCase().includes(needle))
    : memes;

  return (
    <div className='flex min-h-full w-80 flex-col gap-3 bg-base-200 p-4 sm:w-96'>
      <div className='flex items-center justify-between'>
        <h2 className='text-lg font-bold'>New meme</h2>
        <button
          className='btn btn-circle btn-ghost btn-sm'
          aria-label='Close'
          onClick={onClose}
        >
          <CloseIcon />
        </button>
      </div>

      <label className={`btn btn-primary btn-block ${busy === "upload" ? "btn-disabled" : ""}`}>
        {busy === "upload" ? <span className='loading loading-spinner loading-sm' /> : <UploadIcon />}
        Upload your image
        <input
          type='file'
          accept='image/jpeg,image/png,image/webp'
          className='hidden'
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // allow picking the same file again
            if (file) run("upload", () => onUpload(file));
          }}
        />
      </label>
      <button className='btn btn-outline btn-block' onClick={onBlank}>
        <BlankIcon /> Start with a blank canvas
      </button>

      {error && (
        <div role='alert' className='alert alert-error alert-soft text-sm'>
          {error}
        </div>
      )}

      <div className='divider my-1 text-xs opacity-70'>OR PICK A TEMPLATE</div>

      <label className='input input-sm w-full text-base sm:text-sm'>
        <SearchIcon className='opacity-50' />
        <input
          type='search'
          className='grow'
          placeholder='Search templates'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      {status === "loading" && (
        <div className='grid grid-cols-2 gap-2'>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className='skeleton aspect-square' />
          ))}
        </div>
      )}

      {status === "error" && (
        <div role='alert' className='alert alert-error alert-soft text-sm'>
          Couldn't load the templates.
          <button className='btn btn-xs' onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}

      {status === "ready" && (
        <div className='grid grid-cols-2 gap-2'>
          {filtered.map((meme) => (
            <button
              key={meme.id}
              title={meme.name}
              disabled={busy !== null}
              onClick={() => run(meme.id, () => onPickTemplate(meme))}
              className={`group relative aspect-square overflow-hidden rounded-box bg-base-300 ${
                selectedId === meme.id ? "ring-2 ring-primary" : ""
              }`}
            >
              <img
                src={meme.url}
                alt={meme.name}
                loading='lazy'
                className='h-full w-full object-cover transition-transform group-hover:scale-105'
              />
              <span className='absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-1 text-left text-xs text-white'>
                {meme.name}
              </span>
              {busy === meme.id && (
                <span className='absolute inset-0 grid place-items-center bg-black/40'>
                  <span className='loading loading-spinner text-white' />
                </span>
              )}
            </button>
          ))}
          {filtered.length === 0 && (
            <p className='col-span-2 py-4 text-center text-sm opacity-60'>
              No templates match “{query}”.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
