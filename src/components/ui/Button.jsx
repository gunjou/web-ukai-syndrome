import { Spinner } from "./Feedback";

export const cn = (...c) => c.filter(Boolean).join(" ");

// Satu aksi utama per area → variant="primary". Hapus/aksi berbahaya → "danger".
const VARIANTS = {
  primary: "bg-accent text-ink hover:bg-accent-hover shadow-[0_6px_14px_-8px_rgba(161,98,7,.9)]",
  secondary: "bg-white text-fg border border-line hover:bg-surface",
  ghost: "text-fg-muted hover:bg-surface hover:text-fg",
  danger: "bg-danger text-white hover:bg-[#b00326]",
  brand: "bg-brand text-white hover:bg-brand-dark",
};
const SIZES = {
  sm: "h-8 px-3 text-[13px] gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
};

export function Button({ variant = "primary", size = "md", loading = false, icon, children, className, disabled, type = "button", ...props }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    >
      {loading ? <Spinner size={14} /> : icon}
      {children}
    </button>
  );
}

// Tombol ikon: label wajib (dibaca screen reader & muncul sebagai tooltip).
// size="md" = 40px bulat, sejajar kontrol toolbar; default "sm" (32px) untuk aksi baris tabel.
export function IconButton({ label, tone = "default", size = "sm", children, className, type = "button", ...props }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-grid shrink-0 place-items-center border",
        size === "md" ? "h-10 w-10 rounded-full" : "h-8 w-8 rounded-lg",
        "border-line bg-white text-fg-muted transition-colors disabled:opacity-50",
        tone === "danger" ? "hover:border-danger/30 hover:bg-danger-50 hover:text-danger" : "hover:bg-surface hover:text-fg",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
