import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCalendar, FiClock, FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight, FiX } from "react-icons/fi";
import { controlClass } from "./Form";

// Pemilih tanggal seragam: DatePicker (1 tanggal) & DateRangePicker (rentang) berbagi kalender & panel yang sama.
// Nilai selalu "YYYY-MM-DD" (sama dengan <input type="date">).

const cn = (...c) => c.filter(Boolean).join(" ");
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = (s) => {
  const [y, m, d] = String(s || "").split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const fmt = (s, withYear = true) => {
  const d = toDate(s);
  return d ? `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}${withYear ? ` ${d.getFullYear()}` : ""}` : "";
};

const PANEL = "fixed z-[80] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_16px_36px_-12px_rgba(31,26,26,.25),0_2px_6px_rgba(31,26,26,.06)]";
const PILL = "flex w-full items-center gap-2 rounded-full border border-line bg-white pl-3.5 text-sm transition-colors";
const navBtn = "grid h-8 w-8 place-items-center rounded-full text-fg-muted hover:bg-surface hover:text-fg";

// Panel portal di bawah/atas tombol; tutup saat klik luar, Esc (tidak ikut menutup modal), scroll, resize.
function usePopover(width) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);

  useLayoutEffect(() => {
    if (!open) return;
    const r = btnRef.current.getBoundingClientRect();
    const w = Math.min(width, window.innerWidth - 24);
    const below = window.innerHeight - r.bottom;
    const up = below < 360 && r.top > below; // buka ke sisi yang ruangnya lebih lega
    setPos({ left: Math.max(12, Math.min(r.left, window.innerWidth - w - 12)), width: w, ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
  }, [open, width]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !btnRef.current?.contains(e.target) && !panelRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && (e.stopPropagation(), setOpen(false));
    const onMove = (e) => !panelRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open]);

  return { open, setOpen, pos, btnRef, panelRef };
}

// Kalender 1 bulan (Senin di kolom pertama). lo/hi = ujung sorotan; min/max membatasi tanggal.
function Calendar({ view, setView, lo, hi, min, max, onPick, onHover, footer }) {
  const today = iso(new Date());
  const y = view.getFullYear();
  const m = view.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => iso(new Date(y, m, i + 1)))];

  return (
    <div className="flex-1 p-3" onMouseLeave={() => onHover?.("")}>
      <div className="mb-2 flex items-center gap-0.5">
        <button type="button" onClick={() => setView(new Date(y - 1, m, 1))} aria-label="Tahun sebelumnya" title="Tahun sebelumnya" className={navBtn}>
          <FiChevronsLeft />
        </button>
        <button type="button" onClick={() => setView(new Date(y, m - 1, 1))} aria-label="Bulan sebelumnya" className={navBtn}>
          <FiChevronLeft />
        </button>
        <span className="flex-1 text-center text-sm font-extrabold text-fg">{BULAN[m]} {y}</span>
        <button type="button" onClick={() => setView(new Date(y, m + 1, 1))} aria-label="Bulan berikutnya" className={navBtn}>
          <FiChevronRight />
        </button>
        <button type="button" onClick={() => setView(new Date(y + 1, m, 1))} aria-label="Tahun berikutnya" title="Tahun berikutnya" className={navBtn}>
          <FiChevronsRight />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-fg-subtle">
        {HARI.map((h) => <span key={h} className="py-1">{h}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const off = (min && d < min) || (max && d > max);
          const ujung = d === lo || d === hi;
          const dalam = lo && hi && d > lo && d < hi;
          return (
            <button
              key={d}
              type="button"
              disabled={off}
              onClick={() => onPick(d)}
              onMouseEnter={() => onHover?.(d)}
              aria-pressed={ujung}
              className={cn(
                "relative h-9 text-[13px] tabular-nums transition-colors disabled:cursor-not-allowed disabled:text-line",
                ujung ? "rounded-xl bg-accent font-bold text-ink" : dalam ? "bg-accent-50 text-fg" : "rounded-xl text-fg enabled:hover:bg-surface",
              )}
            >
              {Number(d.slice(8))}
              {d === today && !ujung && <span aria-hidden="true" className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent-dark" />}
            </button>
          );
        })}
      </div>
      {footer && <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2 text-xs text-fg-subtle">{footer}</div>}
    </div>
  );
}

// Tombol hapus kecil di sisi kanan pemicu.
const ClearBtn = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Hapus tanggal"
    className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-fg-subtle hover:bg-surface hover:text-fg"
  >
    <FiX size={14} />
  </button>
);

// 1 tanggal. variant "field" (form, gaya Input) | "pill" (toolbar filter).
// onChange({ target: { name, value } }) → kompatibel dengan handler <input type="date"> lama.
export function DatePicker({
  value,
  onChange,
  name,
  id,
  required,
  invalid,
  disabled,
  min,
  max,
  variant = "field",
  placeholder = "Pilih tanggal",
  clearable,
  label: ariaLabel = "Tanggal",
  className,
}) {
  const { open, setOpen, pos, btnRef, panelRef } = usePopover(312);
  const [view, setView] = useState(() => toDate(value) || new Date());
  const emit = (v) => onChange?.({ target: { name, value: v } });
  const canClear = (clearable ?? !required) && !!value && !disabled;
  const pill = variant === "pill";

  useLayoutEffect(() => {
    if (open) setView(toDate(value) || new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div className={cn("relative", pill ? "inline-flex h-10" : "w-full", className)}>
      <button
        ref={btnRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${value ? fmt(value) : placeholder}`}
        className={cn(
          pill ? PILL : cn(controlClass, "flex items-center gap-2 text-left", invalid && "border-danger"),
          pill && (value ? "font-semibold text-fg" : "text-fg-subtle"),
          canClear ? "pr-9" : pill ? "pr-4" : "",
          pill ? (open ? "bg-accent-50" : "hover:bg-surface") : open && "border-accent ring-4 ring-accent/20",
        )}
      >
        <FiCalendar className="shrink-0 text-accent-dark" />
        <span className={cn("truncate tabular-nums", !value && "text-fg-subtle")}>{value ? fmt(value) : placeholder}</span>
      </button>
      {canClear && <ClearBtn onClick={() => emit("")} />}
      {/* validasi bawaan form (required) tetap jalan */}
      {required && (
        <input tabIndex={-1} aria-hidden="true" required value={value || ""} onChange={() => {}} className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0" />
      )}

      {open &&
        pos &&
        createPortal(
          <div ref={panelRef} role="dialog" aria-label={ariaLabel} style={pos} className={PANEL}>
            <Calendar
              view={view}
              setView={setView}
              lo={value}
              hi={value}
              min={min}
              max={max}
              onPick={(d) => {
                emit(d);
                setOpen(false);
              }}
              footer={
                <>
                  <span>{value ? fmt(value) : "Belum dipilih"}</span>
                  <button
                    type="button"
                    disabled={(min && iso(new Date()) < min) || (max && iso(new Date()) > max)}
                    onClick={() => {
                      emit(iso(new Date()));
                      setOpen(false);
                    }}
                    className="rounded-full px-3 py-1.5 font-semibold text-accent-dark hover:bg-accent-50 disabled:opacity-40"
                  >
                    Hari ini
                  </button>
                </>
              }
            />
          </div>,
          document.body,
        )}
    </div>
  );
}

const PRESETS = [
  ["Hari ini", () => { const t = new Date(); return [t, t]; }],
  ["7 hari terakhir", () => { const t = new Date(); return [new Date(t.getFullYear(), t.getMonth(), t.getDate() - 6), t]; }],
  ["Bulan ini", () => { const t = new Date(); return [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)]; }],
  ["Bulan lalu", () => { const t = new Date(); return [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)]; }],
];

// Rentang: pil "1 Des – 31 Des 2026" + preset + kalender (klik awal lalu akhir). onChange(start, end), "" saat dihapus.
export function DateRangePicker({ start, end, onChange, placeholder = "Semua tanggal", label: ariaLabel = "Rentang tanggal", className }) {
  const { open, setOpen, pos, btnRef, panelRef } = usePopover(480);
  const [draftStart, setDraftStart] = useState("");
  const [hover, setHover] = useState("");
  const [view, setView] = useState(() => toDate(start) || new Date());

  useLayoutEffect(() => {
    if (!open) return;
    setDraftStart("");
    setView(toDate(start) || new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const apply = (s, e) => {
    onChange?.(s, e);
    setOpen(false);
  };
  const pick = (d) => {
    if (!draftStart) return setDraftStart(d);
    apply(...(d < draftStart ? [d, draftStart] : [draftStart, d]));
  };

  const [lo, hi] = draftStart ? [draftStart, hover || draftStart].sort() : [start || "", end || start || ""];
  const sameYear = toDate(start)?.getFullYear() === toDate(end)?.getFullYear();
  const text = start ? (!end || end === start ? fmt(start) : `${fmt(start, !sameYear)} – ${fmt(end)}`) : placeholder;

  return (
    <div className={cn("relative inline-flex h-10", className)}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${text}`}
        className={cn(PILL, "min-w-[200px]", start ? "pr-9 font-semibold text-fg" : "pr-4 text-fg-subtle", open ? "bg-accent-50" : "hover:bg-surface")}
      >
        <FiCalendar className="shrink-0 text-accent-dark" />
        <span className="truncate tabular-nums">{text}</span>
      </button>
      {start && <ClearBtn onClick={() => onChange?.("", "")} />}

      {open &&
        pos &&
        createPortal(
          <div ref={panelRef} role="dialog" aria-label={ariaLabel} style={pos} className={cn(PANEL, "flex flex-col sm:flex-row")}>
            <div className="flex gap-1 overflow-x-auto border-b border-line bg-surface p-2 sm:w-40 sm:flex-col sm:border-b-0 sm:border-r">
              {PRESETS.map(([nama, fn]) => (
                <button key={nama} type="button" onClick={() => apply(...fn().map(iso))} className="shrink-0 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-fg hover:bg-white">
                  {nama}
                </button>
              ))}
            </div>
            <Calendar
              view={view}
              setView={setView}
              lo={lo}
              hi={hi}
              onPick={pick}
              onHover={(d) => draftStart && setHover(d)}
              footer={<span>{draftStart ? `Mulai ${fmt(draftStart)} — pilih tanggal akhir.` : "Klik tanggal awal, lalu tanggal akhir."}</span>}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}

// Kolom angka yang bisa digulir (jam / menit); item terpilih digulir ke tengah saat panel dibuka.
function TimeColumn({ title, items, selected, onPick }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current?.querySelector('[aria-pressed="true"]');
    if (el) ref.current.scrollTop = el.offsetTop - ref.current.clientHeight / 2 + el.clientHeight / 2;
  }, []);
  return (
    <div className="flex-1">
      <p className="px-1 pb-1 text-center text-[11px] font-semibold uppercase text-fg-subtle">{title}</p>
      <div ref={ref} className="relative h-56 space-y-0.5 overflow-y-auto px-1">
        {items.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={v === selected}
            onClick={() => onPick(v)}
            className={cn(
              "h-9 w-full rounded-xl text-sm tabular-nums transition-colors",
              v === selected ? "bg-accent font-bold text-ink" : "text-fg hover:bg-surface",
            )}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

const JAM = Array.from({ length: 24 }, (_, i) => pad(i));

// Ketikan jam → "HH:MM" atau null bila tidak valid. "8"→08:00, "830"→08:30, "1330"/"13.30"/"13:30"→13:30.
export const parseJam = (text) => {
  const t = String(text || "").trim();
  if (!t) return "";
  let h, m;
  const parts = t.split(/[:.\s]/).filter(Boolean);
  if (parts.length === 2) [h, m] = parts;
  else if (/^\d{1,4}$/.test(t)) [h, m] = t.length <= 2 ? [t, "0"] : [t.slice(0, t.length - 2), t.slice(-2)];
  else return null;
  if (!/^\d{1,2}$/.test(h) || !/^\d{1,2}$/.test(m) || +h > 23 || +m > 59) return null;
  return `${pad(+h)}:${pad(+m)}`;
};

// Jam "HH:MM" (gaya sama dengan DatePicker field): bisa diketik langsung, atau pilih lewat panel (ikon jam / panah bawah).
// onChange({ target: { name, value } }) → kompatibel dengan handler <input type="time"> lama.
export function TimePicker({ value, onChange, name, id, required, invalid, disabled, step = 5, placeholder = "--:--", clearable = false, label: ariaLabel = "Jam", className }) {
  const { open, setOpen, pos, btnRef, panelRef } = usePopover(220);
  const cur = String(value || "").slice(0, 5);
  const [hh, mm] = cur ? cur.split(":") : ["", ""];
  const [draft, setDraft] = useState(null); // null = tidak sedang mengetik
  const emit = (v) => onChange?.({ target: { name, value: v } });
  const bad = draft !== null && parseJam(draft) === null;
  // menit kelipatan `step`, plus menit tersimpan bila bukan kelipatan (data lama tetap tampil terpilih)
  const MENIT = [...new Set([...Array.from({ length: 60 / step }, (_, i) => pad(i * step)), ...(mm ? [mm] : [])])].sort();

  const commit = () => {
    if (draft === null) return;
    const v = parseJam(draft);
    if (v !== null && v !== cur) emit(v);
    setDraft(null); // tidak valid → kembali ke nilai terakhir
  };

  return (
    <div className={cn("relative w-full", className)}>
      <div
        ref={btnRef}
        className={cn(
          controlClass,
          "flex items-center gap-1 pl-1.5",
          (invalid || bad) && "border-danger",
          clearable && cur && "pr-9",
          disabled && "cursor-not-allowed bg-surface",
          "focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20",
          open && "border-accent ring-4 ring-accent/20",
        )}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={`Pilih ${ariaLabel.toLowerCase()}`}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-accent-dark hover:bg-accent-50 disabled:text-fg-subtle"
        >
          <FiClock />
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={5}
          required={required}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={invalid || bad || undefined}
          title="Ketik jam, mis. 0830 atau 13:30"
          placeholder={placeholder}
          value={draft ?? cur}
          onChange={(e) => {
            let t = e.target.value.replace(/[^\d:.]/g, "");
            if (/^\d{3,4}$/.test(t) && t.length === 4) t = `${t.slice(0, 2)}:${t.slice(2)}`; // 4 angka → HH:MM
            setDraft(t);
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
            }
          }}
          className="min-w-0 flex-1 bg-transparent font-mono text-sm tabular-nums text-fg outline-none placeholder:text-fg-subtle disabled:cursor-not-allowed"
        />
      </div>
      {clearable && cur && !disabled && <ClearBtn onClick={() => emit("")} />}
      {bad && <p className="mt-1 text-xs text-danger">Format jam 00:00–23:59.</p>}

      {open &&
        pos &&
        createPortal(
          <div ref={panelRef} role="dialog" aria-label={ariaLabel} style={pos} className={cn(PANEL, "p-2")}>
            <div className="flex gap-1 divide-x divide-line">
              <TimeColumn title="Jam" items={JAM} selected={hh} onPick={(h) => emit(`${h}:${mm || "00"}`)} />
              <TimeColumn
                title="Menit"
                items={MENIT}
                selected={mm}
                onPick={(m) => {
                  emit(`${hh || "00"}:${m}`);
                  setOpen(false);
                }}
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
