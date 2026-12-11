import { Skeleton } from "./Feedback";
import { TableSkeleton, CardSkeleton } from "./Table";
const cn = (...c) => c.filter(Boolean).join(" ");

// Kerangka halaman admin: tinggi pas layar (100dvh), halaman tidak scroll — yang scroll hanya isi tabel.
// Urutan anak: <Header />, <PageHero />, <PageSheet>…</PageSheet>.
export function AdminPage({ children, className }) {
  return <div className={cn("user flex h-[100dvh] flex-col overflow-hidden bg-brand px-4", className)}>{children}</div>;
}

// Pita hero halaman (di atas bingkai merah): breadcrumb, judul, ringkasan, aksi utama.
// loading → meta diganti skeleton terang (angka belum ada, jangan tampilkan "0").
export function PageHero({ crumb, title, meta, actions, loading }) {
  return (
    <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 px-1 pb-14 pt-4 text-white sm:pt-6 lg:px-4 lg:pb-16 lg:pt-7">
      <div className="min-w-0">
        {crumb && <p className="text-[12.5px] font-semibold text-[#f3dada]">{crumb}</p>}
        <h1 className="mt-0.5 truncate text-[22px] font-bold leading-tight tracking-tight sm:text-[28px]">{title}</h1>
        {loading ? (
          <Skeleton tone="dark" className="mt-1.5 h-3.5 w-36" />
        ) : (
          meta && <p className="mt-0.5 text-[13px] text-white/75">{meta}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// Lembaran kerja terang di bawah pita hero. Anak pertama naik 48px menumpuk ke pita.
// fill (default): mengisi sisa tinggi layar → pakai <Card fill> agar tabel yang scroll.
export function PageSheet({ children, className, fill = true }) {
  return (
    <div
      className={cn(
        "-mx-4 flex min-h-0 flex-col rounded-tl-[28px] bg-surface px-3 pb-3 sm:px-4 sm:pb-4 lg:rounded-tl-[36px] lg:px-8 lg:pb-6",
        fill ? "flex-1" : "min-h-[60vh]",
        className
      )}
    >
      <div className={cn("-mt-12 flex min-h-0 flex-col gap-6", fill && "flex-1")}>{children}</div>
    </div>
  );
}

// fill: kartu mengisi sisa tinggi PageSheet (tabel di dalamnya yang scroll).
export function Card({ children, className, padded = false, fill = false }) {
  return (
    <div
      className={cn(
        fill && "flex min-h-0 flex-1 flex-col",
        "overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(31,26,26,.06),0_22px_44px_-22px_rgba(83,29,29,.35)]",
        padded && "p-5",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, description, actions }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div>
        <h2 className="text-base font-bold text-fg">{title}</h2>
        {description && <p className="text-[13px] text-fg-muted">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

// Baris filter di atas tabel: cari & filter kiri, aksi kanan.
export function Toolbar({ children, actions }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2.5 border-b border-line px-3 py-3 sm:px-4">
      {children}
      {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// Aktif = teks gelap + garis kuning (merah ≠ aktif).
export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line px-4">
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold transition-colors",
              active ? "border-accent text-ink" : "border-transparent text-fg-muted hover:border-line hover:text-fg"
            )}
          >
            {t.label}
            {t.count != null && (
              <span className={cn("ml-2 rounded-full px-2 py-0.5 text-[11px]", active ? "bg-accent-50 text-accent-dark" : "bg-surface text-fg-muted")}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Ringkasan angka (beranda / laporan)
export function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <p className="text-[12.5px] font-semibold text-fg-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-fg">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-fg-subtle">{hint}</p>}
    </div>
  );
}

// Kerangka satu halaman admin selama kode halaman dimuat (fallback lazy route).
// header = <Header /> asli supaya sidebar tidak berkedip; sisanya hero + tabel skeleton.
export function PageSkeleton({ header }) {
  return (
    <AdminPage>
      {header}
      <div className="flex shrink-0 flex-col gap-2 px-1 pb-14 pt-4 sm:pt-6 lg:px-4 lg:pb-16 lg:pt-7" role="status" aria-label="Memuat halaman">
        <Skeleton tone="dark" className="h-3 w-20" />
        <Skeleton tone="dark" className="h-7 w-48" />
        <Skeleton tone="dark" className="h-3.5 w-36" />
      </div>
      <PageSheet>
        <Card fill>
          <div className="flex gap-2 border-b border-line p-3 sm:p-4">
            <Skeleton className="h-10 flex-1 rounded-full sm:max-w-sm" />
            <Skeleton className="h-10 w-28 rounded-full" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col lg:hidden">
            <CardSkeleton />
          </div>
          <div className="hidden min-h-0 flex-1 flex-col lg:flex">
            <TableSkeleton columns={6} rows={10} fill />
          </div>
        </Card>
      </PageSheet>
    </AdminPage>
  );
}
