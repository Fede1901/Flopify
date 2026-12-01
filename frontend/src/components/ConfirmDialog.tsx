import { useEffect, useRef } from "react";

interface Props {
  title: string; message: string; confirmLabel: string;
  onConfirm: () => void; onCancel: () => void;
}

export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: Props) {
  const cancelBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelBtn.current?.focus(); // el foco arranca en la opción segura
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-msg"
        onClick={(e) => e.stopPropagation()}>
        <h2 id="dlg-title">{title}</h2>
        <p id="dlg-msg" className="muted">{message}</p>
        <div className="row end">
          <button ref={cancelBtn} className="btn" onClick={onCancel} data-testid="confirm-cancel">Cancelar</button>
          <button className="btn danger solid" onClick={onConfirm} data-testid="confirm-accept">{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
