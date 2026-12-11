import React, { useEffect, useRef, useState } from "react";
import { FiX, FiImage, FiCheck, FiUploadCloud, FiRotateCcw, FiEye, FiBold, FiItalic, FiUnderline, FiList, FiCode } from "react-icons/fi";

// Potongan UI bersama untuk Tambah/Edit Soal. Murni tampilan: semua state & handler tetap di modal pemanggil.

const OPSI = ["A", "B", "C", "D", "E"];
const area =
  "w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-fg placeholder:text-fg-subtle transition focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20";

export const SoalShell = ({ eyebrow, title, onClose, footer, preview, children }) => (
  <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1f1a1a]/55 p-0 sm:p-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="notify-pop flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-[92vh] sm:max-w-6xl sm:rounded-2xl"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3.5 sm:px-6">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[.12em] text-fg-subtle">{eyebrow}</p>
          <h2 className="truncate text-lg font-bold text-fg">{title}</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-fg-subtle hover:bg-surface hover:text-fg">
          <FiX size={18} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        <aside className="hidden w-[42%] max-w-md shrink-0 overflow-y-auto border-l border-line bg-surface p-5 lg:block">
          <p className="mb-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-fg-subtle">
            <FiEye size={12} /> Pratinjau peserta
          </p>
          {preview}
        </aside>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-t border-line bg-white px-5 py-3.5 sm:px-6">{footer}</div>
    </div>
  </div>
);

export const Section = ({ step, title, aside, children }) => (
  <section className="mb-6">
    <div className="mb-3 flex items-center gap-2">
      <span className="font-mono text-[11px] font-bold text-accent-dark">{step}</span>
      <h3 className="text-[13px] font-bold uppercase tracking-[.08em] text-fg">{title}</h3>
      <span className="h-px flex-1 bg-line" />
      {aside}
    </div>
    {children}
  </section>
);

export const textareaClass = `${area} min-h-[96px] resize-y leading-relaxed`;
export const inputClass = area;

// Editor teks berformat tanpa dependency: contentEditable + execCommand (usang tapi didukung semua browser).
// Nilai tetap string HTML & onChange({ target: { name, value } }) sama seperti textarea, jadi alur gambar (<img> disisipkan ke teks) tidak berubah.
// shortcut: execCommand berstatus deprecated, ganti ke editor kaya (mis. TipTap) bila browser mulai mencabutnya.
const TOOLS = [
  ["bold", "Tebal", <FiBold key="b" />],
  ["italic", "Miring", <FiItalic key="i" />],
  ["underline", "Garis bawah", <FiUnderline key="u" />],
  ["subscript", "Subskrip (H₂O)", <span key="s" className="text-[11px] font-bold">x₂</span>],
  ["superscript", "Superskrip (m²)", <span key="p" className="text-[11px] font-bold">x²</span>],
  ["insertUnorderedList", "Daftar poin", <FiList key="l" />],
  ["insertOrderedList", "Daftar nomor", <span key="o" className="text-[11px] font-bold">1.</span>],
];
const kosong = (el) => !el.textContent.trim() && !el.querySelector("img");

export const RichText = ({ name, value = "", onChange, placeholder, label, minRows = 4 }) => {
  const ref = useRef(null);
  const [kode, setKode] = useState(false);
  const emit = (v) => onChange({ target: { name, value: v } });

  // Sinkron dari luar (nilai awal, gambar disisipkan/di-reset) tanpa mengganggu kursor saat mengetik.
  useEffect(() => {
    const el = ref.current;
    if (el && el.innerHTML !== (value || "")) el.innerHTML = value || "";
  }, [value, kode]);

  const run = (cmd) => {
    ref.current?.focus();
    document.execCommand(cmd, false, null);
    emit(kosong(ref.current) ? "" : ref.current.innerHTML);
  };

  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-white transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-line bg-surface/60 px-1.5 py-1" role="toolbar" aria-label={`Format ${label}`}>
        {TOOLS.map(([cmd, title, icon]) => (
          <button
            key={cmd}
            type="button"
            title={title}
            aria-label={title}
            disabled={kode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(cmd)}
            className="grid h-7 w-7 place-items-center rounded-md text-fg-muted transition hover:bg-white hover:text-fg disabled:opacity-30"
          >
            {icon}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setKode((k) => !k)}
          aria-pressed={kode}
          title="Edit kode HTML langsung"
          className={`ml-auto inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-bold transition ${kode ? "bg-ink text-white" : "text-fg-muted hover:bg-white hover:text-fg"}`}
        >
          <FiCode size={12} /> HTML
        </button>
      </div>
      {kode ? (
        <textarea
          name={name}
          value={value}
          onChange={onChange}
          rows={minRows + 1}
          aria-label={`${label} (kode HTML)`}
          className="block w-full resize-y bg-white px-3 py-2 font-mono text-xs leading-relaxed text-fg focus:outline-none"
        />
      ) : (
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          data-placeholder={placeholder}
          onInput={(e) => emit(kosong(e.currentTarget) ? "" : e.currentTarget.innerHTML)}
          onPaste={(e) => {
            // tempel sebagai teks polos: buang gaya bawaan Word/web
            e.preventDefault();
            document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
          }}
          style={{ minHeight: `${minRows * 1.6 + 1}rem` }}
          className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap px-3 py-2 text-sm leading-relaxed text-fg focus:outline-none empty:before:pointer-events-none empty:before:text-fg-subtle empty:before:content-[attr(data-placeholder)] [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
        />
      )}
    </div>
  );
};

// Tombol pilih gambar (input file tersembunyi).
export const PickImage = ({ onChange, label = "Lampirkan gambar" }) => (
  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold text-fg-muted transition-colors hover:border-accent hover:bg-accent-50 hover:text-ink">
    <FiImage size={13} /> {label}
    <input type="file" accept="image/*" hidden onChange={onChange} />
  </label>
);

// Kartu gambar: pratinjau + aksi upload/reset. `uploaded` → sudah tertanam di teks.
export const ImageCard = ({ src, name, uploaded, uploading, onUpload, onReset, hint }) => (
  <div className="mt-2 flex items-center gap-3 rounded-xl border border-line bg-surface/60 p-2.5">
    <img src={src} alt="" className="h-16 w-20 shrink-0 rounded-lg border border-line bg-white object-cover" />
    <div className="min-w-0 flex-1">
      <p className="truncate text-[13px] font-semibold text-fg">{name || "Gambar"}</p>
      <p className={`text-[11px] ${uploaded ? "font-semibold text-success" : "text-fg-subtle"}`}>{uploaded ? "Tertanam di soal" : hint}</p>
    </div>
    <div className="flex shrink-0 gap-1.5">
      {onUpload && !uploaded && (
        <button
          type="button"
          onClick={onUpload}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-ink hover:bg-accent-hover disabled:opacity-60"
        >
          <FiUploadCloud size={13} /> {uploading ? "Mengupload…" : "Upload"}
        </button>
      )}
      <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-fg-muted hover:text-fg">
        <FiRotateCcw size={12} /> Reset
      </button>
    </div>
  </div>
);

// Lima opsi jawaban; bulatan = pilih kunci. Klik bulatan yang sama lagi → kosongkan kunci.
export const OpsiEditor = ({ values, kunci, onChange, required }) => (
  <div className="space-y-2">
    {OPSI.map((k) => {
      const name = `pilihan_${k.toLowerCase()}`;
      const aktif = kunci === k;
      return (
        <div key={k} className={`flex items-center gap-2.5 rounded-xl border p-1.5 pl-2 transition-colors ${aktif ? "border-accent bg-accent-50" : "border-line bg-white"}`}>
          <button
            type="button"
            onClick={() => onChange({ target: { name: "jawaban_benar", value: aktif ? "" : k } })}
            aria-pressed={aktif}
            aria-label={aktif ? `Batalkan ${k} sebagai kunci jawaban` : `Jadikan ${k} kunci jawaban`}
            title={aktif ? "Klik untuk membatalkan kunci" : "Jadikan kunci jawaban"}
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 font-mono text-[12px] font-bold transition-colors ${
              aktif ? "border-accent bg-accent text-ink" : "border-line text-fg-muted hover:border-accent hover:text-ink"
            }`}
          >
            {aktif ? <FiCheck size={14} /> : k}
          </button>
          <input
            type="text"
            name={name}
            value={values[name] ?? ""}
            onChange={onChange}
            required={required}
            placeholder={`Pilihan ${k}`}
            aria-label={`Pilihan ${k}`}
            className="h-9 min-w-0 flex-1 rounded-lg border-0 bg-transparent px-2 text-sm text-fg placeholder:text-fg-subtle focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>
      );
    })}
    <p className="text-[12px] text-fg-subtle">
      {kunci ? (
        <>
          Kunci jawaban: <b className="text-ink">{kunci}</b> · klik bulatannya lagi untuk mengosongkan.
        </>
      ) : (
        <span className="font-semibold text-danger">Kunci jawaban belum ditentukan — klik salah satu bulatan.</span>
      )}
    </p>
  </div>
);

// Pratinjau seperti yang dilihat di daftar soal.
export const SoalPreview = ({ no, values }) => (
  <div className="rounded-2xl border border-line bg-white p-4">
    <div className="flex items-start gap-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink font-mono text-[12px] font-bold text-accent">{no ? String(no).padStart(2, "0") : "#"}</span>
      <div className="min-w-0 flex-1">
        {values.pertanyaan ? (
          <div
            className="text-sm leading-relaxed text-fg [&_img]:mt-2 [&_img]:max-w-full [&_img]:rounded-lg [&_p]:m-0"
            dangerouslySetInnerHTML={{ __html: values.pertanyaan }}
          />
        ) : (
          <p className="text-sm italic text-fg-subtle">Pertanyaan akan tampil di sini…</p>
        )}
        <ul className="mt-3 space-y-1">
          {OPSI.map((k) => {
            const benar = values.jawaban_benar === k;
            const isi = values[`pilihan_${k.toLowerCase()}`];
            return (
              <li key={k} className={`flex items-start gap-2 rounded-lg px-1.5 py-1 text-[13px] ${benar ? "bg-accent-50 font-semibold text-ink" : "text-fg"}`}>
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 font-mono text-[11px] font-bold ${benar ? "border-accent bg-accent" : "border-line text-fg-muted"}`}>
                  {k}
                </span>
                <span className={`pt-0.5 ${isi ? "" : "italic text-fg-subtle"}`}>{isi || "—"}</span>
              </li>
            );
          })}
        </ul>
        {values.pembahasan && (
          <div className="mt-3 rounded-lg border border-line bg-surface/60 p-2.5 text-[12px] leading-relaxed text-fg-muted">
            <p className="mb-1 font-semibold text-fg">Pembahasan</p>
            <div className="[&_img]:mt-2 [&_img]:max-w-full [&_img]:rounded-lg" dangerouslySetInnerHTML={{ __html: values.pembahasan }} />
          </div>
        )}
      </div>
    </div>
  </div>
);
