import { FiAlertTriangle, FiCheckCircle, FiInfo, FiXCircle, FiInbox } from "react-icons/fi";

const cn = (...c) => c.filter(Boolean).join(" ");

export function Spinner({ size = 20, className }) {
  return (
    <svg className={cn("animate-spin", className)} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Badge: tone sesuai makna. Paket peserta → pakai paketTone().
const TONES = {
  neutral: "bg-surface text-fg-muted border-line",
  brand: "bg-brand-50 text-brand border-brand-100",
  accent: "bg-accent-50 text-accent-dark border-[#fde68a]",
  success: "bg-success-50 text-[#15803d] border-[#bbf7d0]",
  info: "bg-info-50 text-[#005ba6] border-[#cfe3fb]",
  danger: "bg-danger-50 text-[#b00326] border-[#fbd0d4]",
  warning: "bg-warning-50 text-[#9f5103] border-[#f8d6bd]",
};
export function Badge({ tone = "neutral", children, className }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold", TONES[tone], className)}>
      {children}
    </span>
  );
}
export const paketTone = (paket = "") =>
  ({ private: "brand", diamond: "info", premium: "accent", gold: "warning", berlian: "info" }[paket.toLowerCase()] || "neutral");

const ALERT = {
  info: ["bg-info-50 border-[#cfe3fb] text-[#005ba6]", FiInfo],
  success: ["bg-success-50 border-[#bbf7d0] text-[#15803d]", FiCheckCircle],
  warning: ["bg-warning-50 border-[#f8d6bd] text-[#9f5103]", FiAlertTriangle],
  danger: ["bg-danger-50 border-[#fbd0d4] text-[#b00326]", FiXCircle],
};
export function Alert({ tone = "info", title, children, className }) {
  const [cls, Icon] = ALERT[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-xl border px-4 py-3 text-sm", cls, className)}>
      <Icon className="mt-0.5 shrink-0" size={16} />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-fg-muted">{children}</div>}
      </div>
    </div>
  );
}

export function LoadingState({ label = "Memuat data…" }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-fg-subtle" role="status">
      <Spinner size={28} className="text-accent" />
      {label}
    </div>
  );
}

export function EmptyState({ title = "Belum ada data", description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-surface text-fg-subtle"><FiInbox size={22} /></span>
      <p className="font-semibold text-fg">{title}</p>
      {description && <p className="max-w-sm text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// Blok placeholder dengan kilau bergerak (.skeleton di index.css; diam bila prefers-reduced-motion). circle → bulat.
// tone="dark" → untuk di atas latar merah (hero/sidebar).
export function Skeleton({ className, circle, tone }) {
  return <span aria-hidden="true" className={cn("skeleton block", tone === "dark" && "skeleton-dark", circle ? "rounded-full" : "rounded-md", className)} />;
}

const SK_W = ["w-[92%]", "w-[68%]", "w-[80%]", "w-[54%]", "w-[74%]"];
// lebar placeholder bervariasi tapi tetap (tidak acak) supaya tidak berkedip saat render ulang
export const skeletonWidth = (i) => SK_W[i % SK_W.length];

// Beberapa baris teks; baris terakhir lebih pendek.
export function SkeletonText({ lines = 3, className }) {
  return (
    <div className={cn("space-y-2", className)} role="status" aria-label="Memuat">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-[45%]" : skeletonWidth(i))} />
      ))}
    </div>
  );
}
