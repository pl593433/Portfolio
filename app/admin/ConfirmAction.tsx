import { useId, useRef, type ReactNode } from "react";

export function ConfirmAction({
  label,
  confirmation,
  children,
  disabled,
  validate,
  onConfirm,
}: {
  label: string;
  confirmation: string;
  children: ReactNode;
  disabled?: boolean;
  validate?: () => boolean;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const description = useId();
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => {
          if (!validate || validate()) dialog.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        className="actionPrompt"
        aria-label={label}
        aria-describedby={description}
      >
        <h3>{label}</h3>
        <p id={description}>{children}</p>
        <div className="recordActions">
          <button type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
          >
            {confirmation}
          </button>
        </div>
      </dialog>
    </>
  );
}
