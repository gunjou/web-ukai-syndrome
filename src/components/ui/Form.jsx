import { useId, useState } from "react";
import { FiSearch, FiX, FiChevronDown } from "react-icons/fi";
import { Listbox, optionsFromChildren } from "./Dropdown";

const cn = (...c) => c.filter(Boolean).join(" ");

export const controlClass =
  "w-full h-10 rounded-[10px] border border-line bg-white px-3 text-sm text-fg placeholder:text-fg-subtle transition " +
  "focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-surface disabled:text-fg-subtle " +
  "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15";

// Field: label di atas, teks bantu / error di bawah. children = satu kontrol (Input/Select/Textarea/react-select).
export function Field({ label, hint, error, required, children, className, htmlFor }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-fg">
          {label} {required && <span className="text-danger" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : hint && <p className="text-xs text-fg-subtle">{hint}</p>}
    </div>
  );
}

export function Input({ className, invalid, ...props }) {
  return <input aria-invalid={invalid || undefined} className={cn(controlClass, className)} {...props} />;
}

export function Textarea({ className, invalid, rows = 4, ...props }) {
  return <textarea rows={rows} aria-invalid={invalid || undefined} className={cn(controlClass, "h-auto py-2.5 leading-relaxed", className)} {...props} />;
}

// Dropdown form: API sama dengan <select> (value, onChange(e), <option> anak), tampilan panel brand.
// > 8 opsi → otomatis ada kolom cari. searchable={false} untuk mematikan.
export function Select({ className, invalid, children, value, onChange, defaultValue, placeholder, searchable, disabled, id, name, ...rest }) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const controlled = value !== undefined;
  const options = optionsFromChildren(children);
  return (
    <Listbox
      value={controlled ? value : inner}
      onChange={(e) => {
        if (!controlled) setInner(e.target.value);
        onChange?.(e);
      }}
      options={options}
      placeholder={placeholder}
      searchable={searchable}
      disabled={disabled}
      id={id}
      name={name}
      ariaLabel={rest["aria-label"]}
      renderTrigger={({ ref, open, label, isPlaceholder, ...t }) => (
        <button
          ref={ref}
          {...t}
          aria-invalid={invalid || undefined}
          className={cn(
            controlClass,
            "flex items-center justify-between gap-2 text-left",
            open && "border-accent ring-4 ring-accent/20",
            className
          )}
        >
          <span className={cn("truncate", isPlaceholder && "text-fg-subtle")}>{label}</span>
          <FiChevronDown className={cn("shrink-0 text-fg-subtle transition-transform", open && "rotate-180 text-fg")} size={16} />
        </button>
      )}
    />
  );
}

// Status berbentuk pil berwarna (Open/Hold/Close…) dengan panel dropdown kustom.
// options: [{ value, label, tone: "success"|"warning"|"danger"|"neutral" }]. onChange menerima event { target: { value } }.
const STATUS_TONE = {
  success: ["border-success/30 bg-success/10 text-success", "bg-success"],
  warning: ["border-warning/30 bg-warning/10 text-warning", "bg-warning"],
  danger: ["border-danger/30 bg-danger/10 text-danger", "bg-danger"],
  neutral: ["border-line bg-surface text-fg-muted", "bg-fg-subtle"],
};
export function StatusSelect({ value, onChange, options, disabled, className, ...rest }) {
  const cur = options.find((o) => String(o.value) === String(value)) || options[0];
  const [pill, dot] = STATUS_TONE[cur?.tone] || STATUS_TONE.neutral;
  return (
    <Listbox
      value={value}
      onChange={onChange}
      searchable={false}
      disabled={disabled}
      ariaLabel={rest["aria-label"]}
      options={options.map((o) => ({
        value: String(o.value),
        label: (
          <span className="inline-flex items-center gap-2">
            <span className={cn("h-2 w-2 rounded-full", (STATUS_TONE[o.tone] || STATUS_TONE.neutral)[1])} />
            {o.label}
          </span>
        ),
      }))}
      renderTrigger={({ ref, open, label, isPlaceholder, ...t }) => (
        <button
          ref={ref}
          {...t}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border pl-2.5 pr-2 text-xs font-bold transition",
            "focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/25 disabled:cursor-not-allowed disabled:opacity-50",
            pill,
            open && "ring-4 ring-accent/20",
            className
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
          {cur?.label}
          <FiChevronDown className={cn("shrink-0 opacity-70 transition-transform", open && "rotate-180")} size={13} />
        </button>
      )}
    />
  );
}

// Pencarian di toolbar: ikon kaca pembesar + tombol hapus (onClear) saat ada isi. className → lebar pembungkus.
export function SearchInput({ className, onClear, value, ...props }) {
  return (
    <div className={cn("relative", className)}>
      <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle" size={16} />
      <input
        type="search"
        value={value}
        className={cn(controlClass, "rounded-full bg-surface pl-10 pr-9 focus:bg-white [&::-webkit-search-cancel-button]:hidden")}
        {...props}
      />
      {onClear && value && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Hapus pencarian"
          className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-fg-subtle hover:bg-line hover:text-fg"
        >
          <FiX size={14} />
        </button>
      )}
    </div>
  );
}

// Filter berbentuk pil dengan label di depan ("Batch: Semua"). Aktif (value terisi) → tersorot kuning lembut (bukan merah: merah = error).
// API sama dengan <select>: value, onChange(e), <option> anak.
export function FilterSelect({ label, value, onChange, children, className, searchable, ...rest }) {
  const active = value !== "" && value != null;
  return (
    <Listbox
      value={value}
      onChange={onChange}
      options={optionsFromChildren(children)}
      searchable={searchable}
      ariaLabel={rest["aria-label"] || label}
      renderTrigger={({ ref, open, label: chosen, isPlaceholder, ...t }) => (
        <button
          ref={ref}
          {...t}
          className={cn(
            "inline-flex h-10 min-w-0 items-center gap-1.5 rounded-full border pl-4 pr-3 text-sm transition focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/20",
            active ? "border-accent/50 bg-accent-50 text-ink" : "border-line bg-white text-fg hover:border-[#d8d3cf]",
            open && "ring-4 ring-accent/20",
            className
          )}
        >
          <span className={cn("shrink-0 text-[13px]", active ? "text-accent-dark" : "text-fg-subtle")}>{label}</span>
          <span className="min-w-0 flex-1 truncate text-left font-semibold">{chosen}</span>
          <FiChevronDown className={cn("shrink-0 opacity-60 transition-transform", open && "rotate-180")} size={15} />
        </button>
      )}
    />
  );
}

// Pilihan sedikit (2–4) yang saling eksklusif → kontrol segmen. Di layar sempit bisa digeser.
export function SegmentedControl({ options, value, onChange, label, className }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex max-w-full overflow-x-auto rounded-full bg-surface p-1 [scrollbar-width:none]", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-8 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition",
              active ? "bg-white text-ink shadow-[0_1px_3px_rgba(31,26,26,.15)]" : "text-fg-muted hover:text-fg"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Checkbox({ label, className, ...props }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn("inline-flex cursor-pointer items-center gap-2 text-sm text-fg", className)}>
      <input id={id} type="checkbox" className="h-4 w-4 cursor-pointer rounded border-line accent-[#a11d1d]" {...props} />
      {label}
    </label>
  );
}

export function Radio({ label, className, ...props }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn("inline-flex cursor-pointer items-center gap-2 text-sm text-fg", className)}>
      <input id={id} type="radio" className="h-4 w-4 cursor-pointer accent-[#a11d1d]" {...props} />
      {label}
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <label className={cn("inline-flex items-center gap-2 text-sm text-fg", disabled ? "opacity-60" : "cursor-pointer")}>
      <button
        type="button"
        role="switch"
        aria-checked={!!checked}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cn("relative h-6 w-11 rounded-full transition-colors", checked ? "bg-brand" : "bg-line")}
      >
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </button>
      {label}
    </label>
  );
}

export function FileInput({ className, ...props }) {
  return (
    <input
      type="file"
      className={cn(
        "block w-full cursor-pointer rounded-[10px] border border-dashed border-line bg-surface text-sm text-fg-muted",
        "file:mr-3 file:cursor-pointer file:border-0 file:bg-brand file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:bg-brand-dark",
        className
      )}
      {...props}
    />
  );
}

// Gaya react-select agar sama dengan Input. Pakai: <ReactSelect styles={reactSelectStyles} ... />
export const reactSelectStyles = {
  control: (b, s) => ({
    ...b,
    minHeight: 40,
    borderRadius: 10,
    borderColor: s.isFocused ? "#eab308" : "#e9e6e3",
    boxShadow: s.isFocused ? "0 0 0 4px rgba(234,179,8,.2)" : "none",
    "&:hover": { borderColor: s.isFocused ? "#eab308" : "#d8d3cf" },
    fontSize: 14,
  }),
  option: (b, s) => ({
    ...b,
    fontSize: 14,
    backgroundColor: s.isFocused ? "#f7f6f5" : "white",
    color: s.isSelected ? "#1f1a1a" : "#5f5755",
    fontWeight: s.isSelected ? 600 : 400,
  }),
  multiValue: (b) => ({ ...b, backgroundColor: "#fefbe8", border: "1px solid rgba(234,179,8,.5)", borderRadius: 999 }),
  multiValueLabel: (b) => ({ ...b, color: "#1f1a1a", fontWeight: 600 }),
  placeholder: (b) => ({ ...b, color: "#736b68" }),
  menu: (b) => ({ ...b, borderRadius: 12, overflow: "hidden", zIndex: 60 }),
  menuPortal: (b) => ({ ...b, zIndex: 70 }), // di atas ModalShell (z-60) saat pakai menuPortalTarget
};

// ── Bagian form di modal (Tambah/Edit Peserta & Mentor) ──

const initials = (name) =>
  (name || "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

// Kepala form: avatar inisial (ikut nama yang diketik), label kecil, judul, keterangan.
// icon → ubin ikon (untuk form tanpa orang, mis. upload bulk) menggantikan avatar.
export function FormHeader({ eyebrow, title, description, name, icon }) {
  const ini = initials(name);
  return (
    <div className="mb-6 flex items-center gap-4 pr-8">
      <span
        aria-hidden="true"
        className={cn(
          "grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-lg font-extrabold tracking-wide transition-colors",
          icon ? "bg-accent-50 text-accent-dark" : ini ? "bg-brand-dark text-[#f3dada]" : "border-2 border-dashed border-line text-fg-subtle"
        )}
      >
        {icon || ini || "?"}
      </span>
      <div className="min-w-0">
        {eyebrow && <p className="text-[11px] font-bold uppercase tracking-[.14em] text-fg-subtle">{eyebrow}</p>}
        <h2 className="truncate text-xl font-extrabold leading-tight text-fg">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-fg-muted">{description}</p>}
      </div>
    </div>
  );
}

// Kelompok field bernomor: "01 Identitas ———". Isi 2 kolom mulai sm; pakai className="sm:col-span-2" untuk field lebar.
export function FormSection({ step, title, children }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs font-bold text-accent-dark">{step}</span>
        <h3 className="text-[13px] font-bold uppercase tracking-[.08em] text-fg">{title}</h3>
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

// Nilai yang terisi otomatis (tidak bisa diketik): ubin abu, bukan input mati.
export function AutoValue({ label, value, empty = "Terisi otomatis dari kelas" }) {
  return (
    <div className="rounded-xl bg-surface px-3.5 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[.08em] text-fg-subtle">{label}</p>
      <p className={cn("mt-0.5 truncate text-sm", value ? "font-semibold text-fg" : "italic text-fg-subtle")}>{value || empty}</p>
    </div>
  );
}

// Kaki form yang menempel di bawah ModalShell (p-6). note = teks kecil di kiri.
export function FormFooter({ note, children }) {
  return (
    <div className="sticky -bottom-6 -mx-6 -mb-6 mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white/95 px-6 py-4 backdrop-blur">
      <p className="text-xs text-fg-subtle">{note}</p>
      <div className="ml-auto flex flex-wrap justify-end gap-2">{children}</div>
    </div>
  );
}
