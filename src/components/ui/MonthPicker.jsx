import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCalendar, FiChevronLeft, FiChevronRight } from "react-icons/fi";

const cn = (...c) => c.filter(Boolean).join(" ");
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const parse = (v) => {
  const [y, m] = String(v || "").split("-").map(Number);
  const now = new Date();
  return y && m ? { y, m } : { y: now.getFullYear(), m: now.getMonth() + 1 };
};
const fmt = (y, m) => `${y}-${String(m).padStart(2, "0")}`;
const geser = (v, d) => {
  const { y, m } = parse(v);
  const t = y * 12 + (m - 1) + d;
  return fmt(Math.floor(t / 12), (t % 12) + 1);
};

// Pemilih bulan: ‹ Bulan Tahun › + panel grid 12 bulan. Nilai "YYYY-MM".
// onChange({ target: { value } }) → kompatibel dengan handler lama `e.target.value` dari <input type="month">.
export function MonthPicker({ value, onChange, label = "Pilih bulan", className }) {
  const [open, setOpen] = useState(false);
  const [tahun, setTahun] = useState(parse(value).y);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);
  const { y, m } = parse(value);
  const now = new Date();
  const emit = (v) => onChange?.({ target: { value: v } });

  useLayoutEffect(() => {
    if (!open) return;
    setTahun(y);
    const r = btnRef.current.getBoundingClientRect();
    const w = 288;
    const up = window.innerHeight - r.bottom < 300 && r.top > 300;
    setPos({ left: Math.max(12, Math.min(r.left, window.innerWidth - w - 12)), width: w, ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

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

  const arrow = "grid h-10 w-9 shrink-0 place-items-center text-fg-muted transition-colors hover:bg-surface hover:text-fg";

  return (
    <div className={cn("inline-flex h-10 items-stretch overflow-hidden rounded-full border border-line bg-white", className)}>
      <button type="button" className={arrow} onClick={() => emit(geser(value, -1))} aria-label="Bulan sebelumnya" title="Bulan sebelumnya">
        <FiChevronLeft />
      </button>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${BULAN[m - 1]} ${y}`}
        className={cn(
          "flex min-w-[164px] flex-1 items-center justify-center gap-2 border-x border-line px-3 text-sm font-semibold text-fg transition-colors",
          open ? "bg-accent-50" : "hover:bg-surface",
        )}
      >
        <FiCalendar className="text-accent-dark" />
        <span className="tabular-nums">{BULAN[m - 1]} {y}</span>
      </button>
      <button type="button" className={arrow} onClick={() => emit(geser(value, 1))} aria-label="Bulan berikutnya" title="Bulan berikutnya">
        <FiChevronRight />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={label}
            style={pos}
            className="fixed z-[80] rounded-2xl border border-line bg-white p-3 shadow-[0_16px_36px_-12px_rgba(31,26,26,.25),0_2px_6px_rgba(31,26,26,.06)]"
          >
            <div className="mb-2 flex items-center justify-between">
              <button type="button" onClick={() => setTahun((t) => t - 1)} aria-label="Tahun sebelumnya" className="grid h-8 w-8 place-items-center rounded-full text-fg-muted hover:bg-surface hover:text-fg">
                <FiChevronLeft />
              </button>
              <span className="text-sm font-extrabold tabular-nums text-fg">{tahun}</span>
              <button type="button" onClick={() => setTahun((t) => t + 1)} aria-label="Tahun berikutnya" className="grid h-8 w-8 place-items-center rounded-full text-fg-muted hover:bg-surface hover:text-fg">
                <FiChevronRight />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {BULAN.map((nama, i) => {
                const terpilih = tahun === y && i + 1 === m;
                const sekarang = tahun === now.getFullYear() && i === now.getMonth();
                return (
                  <button
                    key={nama}
                    type="button"
                    aria-pressed={terpilih}
                    onClick={() => {
                      emit(fmt(tahun, i + 1));
                      setOpen(false);
                    }}
                    className={cn(
                      "relative h-10 rounded-xl text-[13px] font-semibold transition-colors",
                      terpilih ? "bg-accent text-ink" : "text-fg hover:bg-surface",
                    )}
                  >
                    {nama.slice(0, 3)}
                    {sekarang && !terpilih && <span aria-hidden="true" className="absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent-dark" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex justify-end border-t border-line pt-2">
              <button
                type="button"
                onClick={() => {
                  emit(fmt(now.getFullYear(), now.getMonth() + 1));
                  setOpen(false);
                }}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-accent-dark hover:bg-accent-50"
              >
                Bulan ini
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
