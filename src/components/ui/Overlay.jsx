import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiX, FiAlertTriangle } from "react-icons/fi";
import { Button } from "./Button";

const cn = (...c) => c.filter(Boolean).join(" ");
const SIZES = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

// Modal standar: judul, isi bisa scroll, footer tombol di kanan (Batal = secondary, aksi = primary/danger).
// Tutup lewat Esc, klik latar, atau tombol X (kecuali dismissible=false saat proses simpan).
export function Modal({ open, onClose, title, description, children, footer, size = "md", dismissible = true }) {
  useEffect(() => {
    if (!open || !dismissible) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#1f1a1a]/55" onClick={dismissible ? onClose : undefined} />
      <div role="dialog" aria-modal="true" aria-label={title} className={cn("relative flex max-h-[90vh] w-full flex-col rounded-2xl bg-white shadow-2xl", SIZES[size])}>
        <div className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="flex-1">
            <h2 className="text-base font-bold text-fg">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-fg-muted">{description}</p>}
          </div>
          {dismissible && (
            <button onClick={onClose} aria-label="Tutup" className="-mr-1 grid h-8 w-8 place-items-center rounded-full text-fg-subtle hover:bg-surface hover:text-fg">
              <FiX />
            </button>
          )}
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

// Konfirmasi aksi (hapus, logout, dll.). tone="danger" untuk aksi yang tidak bisa dibatalkan.
export function ConfirmDialog({ open, onClose, onConfirm, title = "Yakin?", message, confirmLabel = "Ya, lanjutkan", tone = "danger", loading = false }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      dismissible={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>Batal</Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="flex gap-3">
        {tone === "danger" && (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger-50 text-danger"><FiAlertTriangle /></span>
        )}
        <p className="text-sm text-fg-muted">{message}</p>
      </div>
    </Modal>
  );
}

// Bingkai modal untuk form lama yang sudah punya judul sendiri (TambahPesertaForm, dll.).
// Perilaku sama dengan modal lama: tutup lewat klik latar atau tombol X.
export function ModalShell({ onClose, children, size = "md" }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#1f1a1a]/55 p-4" onClick={onClose}>
      <div className={cn("relative my-6 max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl", SIZES[size])} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Tutup" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-fg-subtle hover:bg-surface hover:text-fg">
          <FiX />
        </button>
        {children}
      </div>
    </div>
  );
}

// Menu aksi tambahan (Export, Cetak, dll.). items: [{ label, icon, onClick, tone: "danger" }]. trigger: elemen tombol.
export function DropdownMenu({ trigger, items, align = "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative inline-block">
      <span onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>{trigger}</span>
      {open && (
        <div role="menu" className={cn("absolute z-50 mt-2 min-w-[200px] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_16px_36px_-12px_rgba(31,26,26,.25),0_2px_6px_rgba(31,26,26,.06)]", align === "right" ? "right-0" : "left-0")}>
          <div className="p-1.5">
          {items.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                it.onClick?.();
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                it.tone === "danger" ? "mt-1 text-danger hover:bg-danger-50 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-line" : "text-fg hover:bg-surface"
              )}
            >
              {it.icon && <span className={it.tone === "danger" ? "" : "text-fg-subtle"}>{it.icon}</span>}
              {it.label}
            </button>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
