import React, { useState } from "react";
import { FiClock } from "react-icons/fi";
import { getTargetLabel, getTargetName } from "../jadwalTarget.js";

// ========================================================================
// INFO RINGKAS 1 GROUP JADWAL (dipakai di modal-modal aksi group v2)
// ========================================================================

export const formatTanggalGroup = (value) => {
  if (!value) return "-";

  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("id-ID", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const formatJamGroup = (value) =>
  value ? String(value).substring(0, 5) : "-";

export const getGroupTargetLabel = (group) => getTargetLabel(group?.classes);

export const getGroupTargetNames = (group) => {
  const classes = Array.isArray(group?.classes) ? group.classes : [];

  return classes.map((item) => getTargetName(item)).filter(Boolean);
};

// Ringkasan info jadwal (label : nilai) di kotak abu; dipakai juga oleh modal satuan lewat prop rows.
// tone="accent" = jadwal terpilih/tujuan (kuning lembut).
export const InfoList = ({ rows, className = "", tone }) => (
  <dl className={`grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border px-4 py-3 text-sm ${tone === "accent" ? "border-accent/50 bg-accent-50" : "border-line bg-surface"} ${className}`}>
    {rows.map(([label, value]) => (
      <div key={label} className="contents">
        <dt className="text-fg-subtle">{label}</dt>
        <dd className="min-w-0 break-words font-medium text-fg">{value || "-"}</dd>
      </div>
    ))}
  </dl>
);

// Daftar nama kelas/kelompok sebagai chip: tampil LIMIT dulu, sisanya lewat tombol "+N lainnya".
const LIMIT = 6;
export const TargetChips = ({ names, empty = "-" }) => {
  const [open, setOpen] = useState(false);
  if (!names.length) return <span className="text-sm text-fg-subtle">{empty}</span>;
  const shown = open ? names : names.slice(0, LIMIT);
  const sisa = names.length - LIMIT;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((n, i) => (
        <span key={`${n}-${i}`} className="rounded-full border border-line bg-white px-2.5 py-0.5 text-xs font-medium text-fg">{n}</span>
      ))}
      {sisa > 0 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-accent-dark hover:bg-accent-50"
        >
          {open ? "Sembunyikan" : `+${sisa} lainnya`}
        </button>
      )}
    </div>
  );
};

export const initials = (name = "") =>
  name.replace(/^(apt|dr|drs)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

// Kartu "tiket" 1 jadwal/group: blok tanggal di kiri, jam + tipe, mentor (avatar), daftar kelas.
// tone="accent" = jadwal terpilih/tujuan.
// preview = pratinjau form (kosong → teks "belum dipilih", bukan "-").
export const JadwalTicket = ({ tanggal, mulai, selesai, mentor, targetLabel = "Kelas", names = [], tipe, tone, preview = false, className = "" }) => {
  const kosong = (t) => (preview ? t : "-");
  const d = tanggal ? new Date(`${String(tanggal).slice(0, 10)}T00:00:00`) : null;
  const ok = d && !Number.isNaN(d.getTime());
  const online = String(tipe || "").toUpperCase() === "ONLINE";
  return (
    <div className={`flex overflow-hidden rounded-2xl border ${tone === "accent" ? "border-accent/60 bg-accent-50/50" : "border-line bg-white"} ${className}`}>
      <div className={`flex w-16 shrink-0 flex-col items-center justify-center border-r border-dashed px-1.5 py-3 sm:w-20 text-center ${tone === "accent" ? "border-accent/50 bg-accent/20" : "border-line bg-accent-50"}`}>
        {ok ? (
          <>
            <span className="text-[11px] font-bold uppercase tracking-wider text-accent-dark">{d.toLocaleDateString("id-ID", { weekday: "short" })}</span>
            <span className="text-2xl font-extrabold leading-none text-fg sm:text-3xl">{d.getDate()}</span>
            <span className="mt-0.5 text-[11px] font-semibold text-fg-muted">{d.toLocaleDateString("id-ID", { month: "short", year: "numeric" })}</span>
          </>
        ) : (
          <span className="text-[11px] font-semibold text-fg-subtle">{preview ? "Pilih tanggal" : "-"}</span>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-3 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-base font-bold tabular-nums text-fg"><FiClock className="text-fg-subtle" />{mulai || "--:--"} – {selesai || "--:--"}</span>
          {tipe && (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${online ? "bg-info/10 text-info" : "bg-brand/10 text-brand"}`}>{tipe}</span>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${mentor ? "bg-brand-dark text-[#f3dada]" : "border-2 border-dashed border-line text-fg-subtle"}`}>{mentor ? initials(mentor) : "?"}</span>
          <span className={`min-w-0 truncate text-sm ${mentor ? "font-semibold text-fg" : "text-fg-subtle"}`}>{mentor || kosong("Mentor belum dipilih")}</span>
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-fg-subtle">{targetLabel}{names.length > 1 ? ` · ${names.length}` : ""}</p>
          <TargetChips names={names} empty={kosong(`${targetLabel} belum dipilih`)} />
        </div>
      </div>
    </div>
  );
};

// Blok tanggal mini untuk baris hasil pencarian jadwal.
export const DateChip = ({ tanggal }) => {
  const d = tanggal ? new Date(`${String(tanggal).slice(0, 10)}T00:00:00`) : null;
  const ok = d && !Number.isNaN(d.getTime());
  return (
    <span aria-hidden="true" className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-50 leading-none">
      <span className="text-base font-extrabold text-fg">{ok ? d.getDate() : "-"}</span>
      <span className="mt-0.5 text-[10px] font-bold uppercase text-accent-dark">{ok ? d.toLocaleDateString("id-ID", { month: "short" }) : ""}</span>
    </span>
  );
};

// Baris hasil pencarian jadwal (tombol): tanggal mini + isi.
export const JadwalOption = ({ tanggal, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-3 border-b border-[#f1eeeb] px-3 py-2.5 text-left text-sm transition last:border-b-0 hover:bg-[#fdf9ef] focus:bg-[#fdf9ef] focus:outline-none"
  >
    <DateChip tanggal={tanggal} />
    <span className="min-w-0 flex-1">{children}</span>
  </button>
);

const GroupJadwalInfo = ({ group, className = "", tone }) => {
  if (!group) return null;
  return (
    <JadwalTicket
      tone={tone}
      className={className}
      tanggal={group.tanggal_efektif || group.tanggal}
      mulai={formatJamGroup(group.waktu_mulai_efektif || group.waktu_mulai)}
      selesai={formatJamGroup(group.waktu_selesai_efektif || group.waktu_selesai)}
      mentor={group.nama_mentor}
      targetLabel={getGroupTargetLabel(group)}
      names={getGroupTargetNames(group)}
      tipe={group.type_pertemuan}
    />
  );
};

export default GroupJadwalInfo;
