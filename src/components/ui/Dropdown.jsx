import { Children, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCheck, FiSearch } from "react-icons/fi";

const cn = (...c) => c.filter(Boolean).join(" ");

// Ambil opsi dari anak <option value>label</option> (termasuk hasil .map), supaya API sama dengan <select>.
export const optionsFromChildren = (children) =>
  Children.toArray(children)
    .filter((c) => isValidElement(c) && c.type === "option")
    .map((c) => ({
      value: String(c.props.value ?? ""),
      label: c.props.children,
      disabled: !!c.props.disabled,
    }));

// Panel pilihan bergaya brand. Dirender lewat portal (tidak terpotong Card overflow-hidden).
// Mengembalikan onChange({ target: { value } }) agar handler lama `e.target.value` tetap jalan.
export function Listbox({ value, onChange, options, renderTrigger, searchable, placeholder = "Pilih…", disabled, id, name, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState("");
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);
  const listId = useId();
  const current = String(value ?? "");
  const selected = options.find((o) => o.value === current);
  const canSearch = searchable ?? options.length > 8;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => String(o.label).toLowerCase().includes(q)) : options;
  }, [options, query]);

  const place = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < 300 && r.top > below; // buka ke atas bila ruang bawah sempit
    const w = Math.min(Math.max(r.width, 200), 360, window.innerWidth - 24); // geser ke kiri bila panel akan keluar layar
    setPos({ left: Math.max(12, Math.min(r.left, window.innerWidth - w - 12)), width: r.width, ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
  };

  useLayoutEffect(() => {
    if (!open) return;
    place();
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.value === current)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !btnRef.current?.contains(e.target) && !panelRef.current?.contains(e.target) && setOpen(false);
    const onMove = (e) => !panelRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open]);

  useEffect(() => {
    if (open) panelRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = (o) => {
    if (!o || o.disabled) return;
    setOpen(false);
    btnRef.current?.focus();
    if (o.value !== current) onChange?.({ target: { value: o.value, name } });
  };

  const onKey = (e) => {
    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      return setOpen(true);
    }
    if (!open) return;
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(shown.length - 1, a + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    if (e.key === "Enter") { e.preventDefault(); choose(shown[active]); }
    if (e.key === "Tab") setOpen(false);
  };

  return (
    <>
      {renderTrigger({
        ref: btnRef,
        id,
        type: "button",
        disabled,
        "aria-haspopup": "listbox",
        "aria-expanded": open,
        "aria-controls": open ? listId : undefined,
        "aria-label": ariaLabel,
        onClick: () => setOpen((o) => !o),
        onKeyDown: onKey,
        open,
        label: selected ? selected.label : placeholder,
        isPlaceholder: !selected,
      })}
      {open && pos &&
        createPortal(
          <div
            ref={panelRef}
            onKeyDown={onKey}
            style={{ position: "fixed", left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: Math.max(pos.width, 200) }}
            className="z-[70] max-w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_16px_36px_-12px_rgba(31,26,26,.25),0_2px_6px_rgba(31,26,26,.06)]"
          >
            {canSearch && (
              <div className="relative border-b border-line p-2">
                <FiSearch className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-fg-subtle" size={14} />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                  placeholder="Cari…"
                  aria-label="Cari pilihan"
                  className="h-9 w-full rounded-lg bg-surface pl-8 pr-3 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>
            )}
            <ul id={listId} role="listbox" className="max-h-[264px] overflow-y-auto overscroll-contain p-1.5">
              {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-fg-subtle">Tidak ada pilihan</li>}
              {shown.map((o, i) => {
                const isSel = o.value === current;
                return (
                  <li
                    key={o.value + i}
                    data-i={i}
                    role="option"
                    aria-selected={isSel}
                    aria-disabled={o.disabled || undefined}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(o)}
                    className={cn(
                      "relative flex cursor-pointer items-center gap-2 rounded-lg py-2 pl-3 pr-8 text-sm transition-colors",
                      o.disabled && "cursor-not-allowed opacity-40",
                      i === active && !o.disabled ? "bg-surface" : "",
                      isSel ? "font-semibold text-fg" : "text-fg-muted"
                    )}
                  >
                    <span className="truncate">{o.label}</span>
                    {isSel && <FiCheck className="absolute right-2.5 text-accent-dark" size={15} />}
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
}
