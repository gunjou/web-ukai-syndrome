// Notifikasi (toast) & konfirmasi buatan sendiri — pengganti react-toastify.
// API toast sengaja sama dengan react-toastify agar pemanggil lama tidak berubah:
//   toast.success(msg, { autoClose, toastId }) · toast.error · toast.warning/warn · toast.info · toast(msg | ({closeToast}) => jsx)
//   toast.dismiss(id) · toast.update(id, { render })
// Konfirmasi: await confirm({ title, message, confirmLabel, tone, onConfirm }) → true/false.
// Pasang <Toaster /> sekali di App.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FiCheck, FiX, FiAlertTriangle, FiInfo, FiTrash2, FiHelpCircle } from "react-icons/fi";
import { Button } from "./Button";

const cn = (...c) => c.filter(Boolean).join(" ");
const DEFAULT_MS = 3500;

// ── store kecil (tanpa library) ──
let toasts = [];
let dialog = null;
let seq = 0;
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};
const useStore = (get) => useSyncExternalStore(subscribe, get);

function push(type, content, opts = {}) {
  const id = opts.toastId ?? `t${++seq}`;
  const item = {
    id,
    type,
    content,
    title: opts.title,
    autoClose: opts.autoClose === undefined ? (type === "error" ? 5000 : DEFAULT_MS) : opts.autoClose,
    createdAt: Date.now(),
  };
  const i = toasts.findIndex((t) => t.id === id);
  toasts = i >= 0 ? toasts.map((t) => (t.id === id ? item : t)) : [...toasts, item].slice(-5);
  emit();
  return id;
}

export const toast = (content, opts) => push(opts?.type || "default", content, opts);
toast.success = (c, o) => push("success", c, o);
toast.error = (c, o) => push("error", c, o);
toast.warning = (c, o) => push("warning", c, o);
toast.warn = toast.warning;
toast.info = (c, o) => push("info", c, o);
toast.dismiss = (id) => {
  toasts = id == null ? [] : toasts.filter((t) => t.id !== id);
  emit();
};
toast.update = (id, { render, type, autoClose } = {}) => {
  toasts = toasts.map((t) =>
    t.id === id ? { ...t, content: render ?? t.content, type: type ?? t.type, autoClose: autoClose ?? t.autoClose } : t
  );
  emit();
};
toast.isActive = (id) => toasts.some((t) => t.id === id);

// Konfirmasi. onConfirm (opsional, boleh async) dijalankan dengan tombol loading; dialog tutup setelah selesai.
export function confirm({ title, message, confirmLabel = "Ya, lanjutkan", cancelLabel = "Batal", tone = "danger", onConfirm } = {}) {
  return new Promise((resolve) => {
    dialog = { title, message, confirmLabel, cancelLabel, tone, onConfirm, resolve, key: ++seq };
    emit();
  });
}

const TONE = {
  success: { icon: FiCheck, chip: "bg-success text-white", bar: "bg-success", label: "Berhasil" },
  error: { icon: FiX, chip: "bg-danger text-white", bar: "bg-danger", label: "Gagal" },
  warning: { icon: FiAlertTriangle, chip: "bg-accent text-ink", bar: "bg-accent", label: "Perhatian" },
  info: { icon: FiInfo, chip: "bg-info text-white", bar: "bg-info", label: "Info" },
  default: { icon: FiInfo, chip: "bg-white/15 text-white", bar: "bg-white/40", label: null },
};

// ── satu toast: kartu gelap, chip ikon, bilah waktu yang berhenti saat disorot ──
function ToastCard({ t }) {
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const left = useRef(t.autoClose);
  const started = useRef(Date.now());
  const close = () => {
    setLeaving(true);
    setTimeout(() => toast.dismiss(t.id), 180);
  };

  useEffect(() => {
    left.current = t.autoClose;
  }, [t.createdAt, t.autoClose]);

  useEffect(() => {
    if (!t.autoClose || paused) return;
    started.current = Date.now();
    const timer = setTimeout(close, left.current);
    return () => {
      clearTimeout(timer);
      left.current -= Date.now() - started.current;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, t.createdAt, t.autoClose]);

  const tone = TONE[t.type] || TONE.default;
  const Icon = tone.icon;
  const custom = typeof t.content === "function";
  const body = custom ? t.content({ closeToast: close }) : t.content;
  const isText = typeof body === "string";
  const [head, ...rest] = isText ? body.split("\n") : [];

  return (
    <div
      role={t.type === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={cn(
        "pointer-events-auto relative w-full overflow-hidden rounded-2xl shadow-[0_18px_40px_-14px_rgba(31,26,26,.55)]",
        custom ? "bg-white text-fg ring-1 ring-line" : "bg-ink text-white",
        leaving ? "notify-out" : "notify-in"
      )}
    >
      {custom ? (
        <div className="p-4 text-sm">{body}</div>
      ) : (
        <div className="flex items-start gap-3 py-3 pl-3 pr-10">
          <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", tone.chip)}>
            <Icon size={16} strokeWidth={2.6} />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            {(t.title || tone.label) && (
              <p className="text-[11px] font-bold uppercase tracking-[.12em] text-white/50">{t.title || tone.label}</p>
            )}
            {isText ? (
              <>
                <p className="text-sm font-semibold leading-snug">{head}</p>
                {rest.length > 0 && <p className="mt-0.5 whitespace-pre-line text-[13px] text-white/70">{rest.join("\n")}</p>}
              </>
            ) : (
              <div className="text-sm font-semibold leading-snug">{body}</div>
            )}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Tutup notifikasi"
            className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
          >
            <FiX size={14} />
          </button>
        </div>
      )}
      {t.autoClose ? (
        <span
          key={t.createdAt}
          className={cn("notify-bar absolute bottom-0 left-0 h-[3px] w-full origin-left", tone.bar)}
          style={{ animationDuration: `${t.autoClose}ms`, animationPlayState: paused ? "paused" : "running" }}
        />
      ) : null}
    </div>
  );
}

// ── dialog konfirmasi ──
const DIALOG_TONE = {
  danger: { icon: FiTrash2, ring: "bg-danger-50 text-danger", btn: "danger" },
  warning: { icon: FiAlertTriangle, ring: "bg-accent-50 text-accent-dark", btn: "primary" },
  primary: { icon: FiHelpCircle, ring: "bg-surface text-fg", btn: "primary" },
};

function ConfirmHost({ d }) {
  const [loading, setLoading] = useState(false);
  const okRef = useRef(null);
  const tone = DIALOG_TONE[d.tone] || DIALOG_TONE.danger;
  const Icon = tone.icon;

  const finish = (ok) => {
    dialog = null;
    emit();
    d.resolve(ok);
  };
  const accept = async () => {
    if (loading) return;
    if (!d.onConfirm) return finish(true);
    setLoading(true);
    try {
      await d.onConfirm();
    } catch (err) {
      console.error("Confirm error:", err);
      toast.error("Terjadi kesalahan");
    }
    finish(true);
  };

  useEffect(() => {
    okRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && !loading) finish(false);
      if (e.key === "Enter") {
        e.preventDefault();
        accept();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center">
      <div className="notify-fade absolute inset-0 bg-[#1f1a1a]/55 backdrop-blur-[2px]" onClick={() => !loading && finish(false)} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={d.title || d.message}
        className="notify-pop relative w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex flex-col items-center px-6 pb-5 pt-7 text-center">
          <span className={cn("relative grid h-14 w-14 place-items-center rounded-full", tone.ring)}>
            <span className={cn("notify-ring absolute inset-0 rounded-full", tone.ring)} />
            <Icon size={22} className="relative" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold leading-tight text-fg">{d.title || "Yakin?"}</h2>
          {d.message && <p className="mt-1.5 whitespace-pre-line text-sm text-fg-muted">{d.message}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-line bg-surface/60 px-4 py-3.5">
          <Button variant="secondary" onClick={() => finish(false)} disabled={loading}>
            {d.cancelLabel}
          </Button>
          <Button ref={okRef} variant={tone.btn} onClick={accept} loading={loading}>
            {loading ? "Memproses…" : d.confirmLabel}
          </Button>
        </div>
        <p className="pb-3 text-center text-[11px] text-fg-subtle">
          <kbd className="font-mono">Enter</kbd> lanjut · <kbd className="font-mono">Esc</kbd> batal
        </p>
      </div>
    </div>
  );
}

export function Toaster() {
  const list = useStore(() => toasts);
  const d = useStore(() => dialog);
  return createPortal(
    <>
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] mx-auto flex w-full max-w-sm flex-col gap-2 px-3" aria-live="polite">
        {list.map((t) => (
          <ToastCard key={t.id} t={t} />
        ))}
      </div>
      {d && <ConfirmHost key={d.key} d={d} />}
    </>,
    document.body
  );
}
