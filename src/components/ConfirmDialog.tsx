import { useEffect, useRef } from "react";

export type DialogAction = {
  label: string;
  className?: string;
  onClick: () => void;
};

type Props = {
  open: boolean;
  title: string;
  message: string;
  actions: DialogAction[];
  onClose: () => void;
};

/** daisyUI modal on a native <dialog>: Esc and the backdrop close it. */
export default function ConfirmDialog({ open, title, message, actions, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className='modal modal-bottom sm:modal-middle' onClose={onClose}>
      <div className='modal-box'>
        <h3 className='text-lg font-bold'>{title}</h3>
        <p className='py-4'>{message}</p>
        <div className='modal-action flex-wrap'>
          {actions.map((action) => (
            <button
              key={action.label}
              className={`btn ${action.className ?? ""}`}
              onClick={() => {
                onClose();
                action.onClick();
              }}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
      <form method='dialog' className='modal-backdrop'>
        <button>close</button>
      </form>
    </dialog>
  );
}
