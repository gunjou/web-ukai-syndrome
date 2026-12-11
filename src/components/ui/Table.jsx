import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { EmptyState, Alert, Skeleton, skeletonWidth } from "./Feedback";
import { Select } from "./Form";

const cn = (...c) => c.filter(Boolean).join(" ");

// Tabel data padat. Bungkus dengan <Card>. Header menempel saat scroll.
// fill: mengisi sisa tinggi Card (fill) → hanya baris tabel yang scroll. maxHeight: batas tinggi tetap.
export function Table({ children, maxHeight, fill = false, className, style }) {
  return (
    <div className={cn("overflow-auto overscroll-contain", fill && "min-h-0 flex-1")} style={maxHeight ? { maxHeight } : undefined}>
      <table className={cn("w-full border-collapse text-sm", className)} style={style}>{children}</table>
    </div>
  );
}
// Kolom bisa diurutkan: beri onSort + sorted ("asc" | "desc" | null).
export function Th({ children, align = "left", className, onSort, sorted, ...props }) {
  return (
    <th
      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
      onClick={onSort}
      className={cn(
        onSort && "cursor-pointer select-none hover:text-fg",
        "sticky top-0 z-10 whitespace-nowrap border-b border-line bg-[#fcfbfa] px-3 py-2.5 text-[11.5px] xl:px-4 font-semibold uppercase tracking-wide text-fg-muted",
        align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left",
        className
      )}
      {...props}
    >
      {children}
      {onSort && <span className={cn("ml-1 text-[10px]", sorted ? "text-accent-dark" : "text-fg-subtle/50")}>{sorted === "desc" ? "▼" : "▲"}</span>}
    </th>
  );
}
// numeric → rata kanan + angka sejajar
export function Td({ children, numeric, muted, className, ...props }) {
  return (
    <td
      className={cn(
        "border-b border-[#f1eeeb] px-3 py-3 align-middle xl:px-4",
        numeric && "text-right tabular-nums",
        muted ? "text-fg-subtle" : "text-fg",
        className
      )}
      {...props}
    >
      {children}
    </td>
  );
}
export function Tr({ children, className, ...props }) {
  return (
    <tr className={cn("group transition-colors hover:bg-[#fdf9ef]", className)} {...props}>
      {children}
    </tr>
  );
}

// Pagination: "1–20 dari 4.558" + nomor halaman ringkas + pilihan jumlah per halaman.
export function Pagination({ page, totalPages, total, limit, onPageChange, onLimitChange, limits = [10, 20, 50, 100], unit = "data" }) {
  const from = total ? (page - 1) * limit + 1 : 0;
  const to = Math.min(page * limit, total);
  const pages = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  const fmt = (n) => n.toLocaleString("id-ID");
  const btn = "grid h-8 min-w-8 place-items-center rounded-lg border px-2 text-[13px] transition-colors";
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line px-3 py-2.5 text-[12.5px] text-fg-muted sm:px-4 sm:text-[13px]">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {onLimitChange && (
          <Select
            value={String(limit)}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            aria-label="Jumlah per halaman"
            searchable={false}
            className="!h-8 !w-auto shrink-0 rounded-lg px-2.5 text-[13px]"
          >
            {limits.map((l) => (
              <option key={l} value={String(l)}>{l} / hal</option>
            ))}
          </Select>
        )}
        <span className="truncate">
          <span className="hidden sm:inline">Menampilkan </span>
          {fmt(from)}–{fmt(to)} dari {fmt(total)} <span className="hidden sm:inline">{unit}</span>
        </span>
      </div>
      <nav className="flex items-center gap-1" aria-label="Halaman">
        <button className={cn(btn, "border-line hover:bg-surface disabled:opacity-40")} disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Sebelumnya">
          <FiChevronLeft />
        </button>
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`e${i}`} className="px-1">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={cn(btn, p === page ? "border-accent bg-accent font-semibold text-ink" : "border-line text-fg hover:bg-surface")}
            >
              {fmt(p)}
            </button>
          )
        )}
        <button className={cn(btn, "border-line hover:bg-surface disabled:opacity-40")} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Berikutnya">
          <FiChevronRight />
        </button>
      </nav>
    </div>
  );
}

// Kolom aksi menempel di kanan saat tabel digeser horizontal (selalu bisa diklik).
const STICKY_END = "sticky right-0 shadow-[-8px_0_12px_-10px_rgba(31,26,26,.25)]";

// ===== Skeleton tabel & kartu =====
// columns: kolom DataTable (header asli ikut tampil) atau angka jumlah kolom. Kolom "no" & "aksi" punya bentuk khusus.
export function TableSkeleton({ columns = 5, rows = 8, maxHeight, fill, minWidth }) {
  const cols = typeof columns === "number" ? Array.from({ length: columns }, (_, i) => ({ key: i })) : columns;
  return (
    <div role="status" aria-label="Memuat data" className={cn(fill && "flex min-h-0 flex-1 flex-col")}>
      <Table fill={fill} maxHeight={maxHeight} style={minWidth ? { minWidth } : undefined}>
        <thead>
          <tr>
            {cols.map((c, ci) => (
              <Th key={c.key ?? ci} align={c.align || (c.numeric ? "right" : "left")}>
                {c.header ?? <Skeleton className="h-3 w-16" />}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r} style={{ opacity: 1 - r * (0.6 / rows) }}>
              {cols.map((c, ci) => (
                <Td key={c.key ?? ci}>
                  {c.key === "aksi" ? (
                    <div className="flex justify-end gap-1.5">
                      <Skeleton className="h-8 w-8 rounded-lg" />
                      <Skeleton className="h-8 w-8 rounded-lg" />
                    </div>
                  ) : c.key === "no" ? (
                    <Skeleton className="h-3.5 w-5" />
                  ) : (
                    <Skeleton className={cn("h-3.5", skeletonWidth(r + ci * 2), (c.align === "center" || c.numeric) && "ml-auto mr-auto max-w-[3rem]")} />
                  )}
                </Td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

// Versi kartu (layar < lg), bentuknya sama dengan kartu DataTable.
export function CardSkeleton({ rows = 6, details = 3 }) {
  return (
    <ul role="status" aria-label="Memuat data" className="grid min-h-0 flex-1 grid-cols-1 content-start gap-2.5 overflow-hidden bg-surface/60 p-3 md:grid-cols-2">
      {Array.from({ length: rows }, (_, r) => (
        <li key={r} className="rounded-xl border border-line bg-white p-3.5">
          <div className="flex items-start gap-3">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-2.5 w-6" />
              <Skeleton className={cn("h-4", skeletonWidth(r))} />
            </div>
            <Skeleton className="h-8 w-16 rounded-lg" />
          </div>
          <div className="mt-3 space-y-2 border-t border-[#f1eeeb] pt-3">
            {Array.from({ length: details }, (_, d) => (
              <div key={d} className="flex justify-between gap-4">
                <Skeleton className="h-3 w-16" />
                <Skeleton className={cn("h-3", d % 2 ? "w-20" : "w-28")} />
              </div>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

// ===== DataTable: satu pola tabel untuk semua halaman daftar =====
// columns: [{ key, header, sortable, align, numeric, nowrap, muted, className, render(row, i),
//             primary (judul kartu di mobile; default kolom ke-2), mobile: false (sembunyikan di kartu mobile) }]
// Kolom "aksi" otomatis jadi tombol di pojok kartu. < lg (1024px: HP & tablet tegak) tampil kartu (2 kolom di tablet), ≥ lg tabel.
// Status: loading → skeleton (kartu < lg, tabel ≥ lg, header asli), error → Alert, rows kosong → EmptyState. pagination: props <Pagination>.
export function DataTable({
  columns, rows, rowKey = (r, i) => i, loading, error, empty = {}, sort, onSort, pagination, minWidth = 720, rowClassName,
}) {
  if (loading)
    return (
      <>
        <div className="flex min-h-0 flex-1 flex-col lg:hidden">
          <CardSkeleton details={Math.min(4, Math.max(1, columns.filter((c) => c.key !== "no" && c.key !== "aksi" && c.mobile !== false).length - 1))} />
        </div>
        <div className="hidden min-h-0 flex-1 flex-col lg:flex">
          <TableSkeleton columns={columns} rows={10} fill minWidth={minWidth} />
        </div>
      </>
    );
  if (error)
    return (
      <div className="p-4">
        <Alert tone="danger" title={error} />
      </div>
    );
  const cell = (c, row, i) => (c.render ? c.render(row, i) : row[c.key] ?? "-");
  const primary = columns.find((c) => c.primary) || columns.find((c) => c.key !== "no") || columns[0];
  const actions = columns.find((c) => c.key === "aksi");
  const no = columns.find((c) => c.key === "no");
  const details = columns.filter((c) => c !== primary && c !== actions && c !== no && c.mobile !== false);
  return (
    <>
      {rows.length === 0 ? (
        <EmptyState title={empty.title || "Belum ada data"} description={empty.description} action={empty.action} />
      ) : (
        <>
          {/* HP & tablet tegak: kartu */}
          <ul className="grid min-h-0 flex-1 grid-cols-1 content-start gap-2.5 overflow-y-auto overscroll-contain bg-surface/60 p-3 md:grid-cols-2 lg:hidden">
            {rows.map((row, i) => (
              <li key={rowKey(row, i)} className={cn("rounded-xl border border-line bg-white p-3.5", rowClassName?.(row))}>
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    {no && <p className="text-[11px] tabular-nums text-fg-subtle">#{cell(no, row, i)}</p>}
                    <p className={cn("truncate text-[15px] text-fg", primary.className || "font-semibold")}>{cell(primary, row, i)}</p>
                  </div>
                  {actions && <div className="shrink-0">{cell(actions, row, i)}</div>}
                </div>
                {details.length > 0 && (
                  <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-[#f1eeeb] pt-2.5 text-[13px]">
                    {details.map((c) => (
                      <div key={c.key} className="contents">
                        <dt className="text-fg-subtle">{c.header}</dt>
                        <dd className={cn("min-w-0 break-words text-right", c.muted ? "text-fg-muted" : "text-fg")}>{cell(c, row, i)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            ))}
          </ul>

          {/* Tablet mendatar & desktop: tabel */}
          <div className="hidden min-h-0 flex-1 flex-col lg:flex">
            <Table fill style={{ minWidth }}>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <Th
                      key={c.key}
                      className={c.key === "aksi" ? STICKY_END + " z-20 bg-[#fcfbfa]" : undefined}
                      align={c.align || (c.numeric ? "right" : "left")}
                      {...(c.sortable && onSort
                        ? { onSort: () => onSort(c.key), sorted: sort?.key === c.key ? sort.direction : null }
                        : {})}
                    >
                      {c.header}
                    </Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <Tr key={rowKey(row, i)} className={rowClassName?.(row)}>
                    {columns.map((c) => (
                      <Td
                        key={c.key}
                        numeric={c.numeric}
                        muted={c.muted}
                        className={cn(
                          c.key === "aksi" && STICKY_END + " bg-white group-hover:bg-[#fdf9ef]",
                          c.nowrap && "whitespace-nowrap",
                          c.align === "right" && "text-right",
                          c.align === "center" && "text-center",
                          c.className
                        )}
                      >
                        {cell(c, row, i)}
                      </Td>
                    ))}
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}
      {pagination && rows.length > 0 && <Pagination {...pagination} />}
    </>
  );
}
