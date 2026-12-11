import React from "react";
import { FiClock, FiFileText, FiRepeat, FiCalendar } from "react-icons/fi";
import { TimePicker, DatePicker } from "../../../components/ui";

// Bagian tampilan bersama Tambah/Edit Tryout. Tidak menyimpan state; nilai & setter dari modal pemanggil.

const toDate = (d, t) => (d ? new Date(`${d}T${t || "00:00"}:00+07:00`) : null);
const fmt = (d, t) =>
  d
    ? toDate(d, t).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
    : "—";

// Status periode akses relatif ke sekarang (hanya informasi).
export const periodeStatus = (sd, st, ed, et) => {
  const s = toDate(sd, st);
  const e = toDate(ed, et || "23:59");
  if (!s || !e) return { label: "Periode belum lengkap", tone: "muted", pct: 0 };
  if (e < s) return { label: "Selesai sebelum mulai", tone: "danger", pct: 0 };
  const now = new Date();
  const hari = (ms) => Math.max(1, Math.ceil(ms / 864e5));
  if (now < s) return { label: `Dibuka ${hari(s - now)} hari lagi`, tone: "info", pct: 0 };
  if (now > e) return { label: "Periode sudah berakhir", tone: "muted", pct: 100 };
  return { label: `Sedang terbuka · sisa ${hari(e - now)} hari`, tone: "open", pct: Math.round(((now - s) / (e - s)) * 100) };
};

const TONE = {
  open: "bg-accent text-ink",
  info: "bg-white/15 text-white",
  muted: "bg-white/10 text-white/70",
  danger: "bg-[#ff8a8a] text-ink",
};

// Tiket ringkasan: berubah seketika saat form diisi.
export const TryoutTicket = ({ judul, soal, durasi, attempt, sd, st, ed, et, eyebrow = "Tryout" }) => {
  const p = periodeStatus(sd, st, ed, et);
  const stat = [
    [FiFileText, soal, "soal"],
    [FiClock, durasi, "menit"],
    [FiRepeat, attempt, "kali coba"],
  ];
  return (
    <div className="relative overflow-hidden rounded-2xl bg-ink text-white">
      <div className="px-5 pb-4 pt-4">
        <p className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">{eyebrow}</p>
        <p className={`mt-0.5 truncate text-lg font-bold ${judul ? "" : "text-white/40"}`}>{judul || "Judul tryout…"}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {stat.map(([Icon, v, unit]) => (
            <div key={unit} className="rounded-xl bg-white/[.06] px-3 py-2">
              <p className={`font-mono text-xl font-bold leading-none ${v ? "" : "text-white/30"}`}>{v || "–"}</p>
              <p className="mt-1 flex items-center gap-1 text-[10px] uppercase tracking-wider text-white/55">
                <Icon size={10} /> {unit}
              </p>
            </div>
          ))}
        </div>
      </div>
      {/* sobekan tiket */}
      <div className="relative h-0 border-t border-dashed border-white/20">
        <span className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full bg-white" />
        <span className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full bg-white" />
      </div>
      <div className="px-5 pb-4 pt-3.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-white/55">
            <FiCalendar size={11} /> Periode akses · WIB
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TONE[p.tone]}`}>{p.label}</span>
        </div>
        <div className="relative h-1.5 rounded-full bg-white/15">
          <div className="absolute inset-y-0 left-0 rounded-full bg-accent transition-all" style={{ width: `${p.pct}%` }} />
        </div>
        <div className="mt-2 flex justify-between gap-3 font-mono text-[11px] text-white/80">
          <span>{fmt(sd, st)}</span>
          <span className="text-right">{fmt(ed, et)}</span>
        </div>
      </div>
    </div>
  );
};

const ctl =
  "h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm text-fg placeholder:text-fg-subtle transition focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20";
export const tryoutInput = ctl;

// Input angka dengan satuan + tombol pilihan cepat.
export const RuleField = ({ id, label, unit, value, onChange, presets = [], placeholder }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-fg">
      {label} <span className="text-danger">*</span>
    </label>
    <div className="relative">
      <input id={id} type="number" min="1" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${ctl} pr-16 font-mono`} />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-fg-subtle">{unit}</span>
    </div>
    {presets.length > 0 && (
      <div className="mt-1.5 flex flex-wrap gap-1">
        {presets.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(String(v))}
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
              String(value) === String(v) ? "border-accent bg-accent-50 text-ink" : "border-line text-fg-muted hover:border-accent hover:text-ink"
            }`}
          >
            {v}
          </button>
        ))}
      </div>
    )}
  </div>
);

// Satu ujung periode: tanggal + jam.
export const PeriodeField = ({ label, dot, date, time, onDate, onTime, required }) => (
  <div className="rounded-xl border border-line bg-white p-3">
    <p className="mb-2 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[.08em] text-fg">
      <span className={`h-2 w-2 rounded-full ${dot}`} /> {label}
      {required && <span className="text-danger">*</span>}
    </p>
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,7.5rem)] gap-2">
      <DatePicker value={date} onChange={(e) => onDate(e.target.value)} label={`Tanggal ${label.toLowerCase()}`} />
      <TimePicker value={time} onChange={(e) => onTime(e.target.value)} label={`Jam ${label.toLowerCase()}`} />
    </div>
  </div>
);

export const StepTitle = ({ step, children }) => (
  <div className="mb-3 flex items-center gap-2">
    <span className="font-mono text-[11px] font-bold text-accent-dark">{step}</span>
    <h3 className="text-[13px] font-bold uppercase tracking-[.08em] text-fg">{children}</h3>
    <span className="h-px flex-1 bg-line" />
  </div>
);
