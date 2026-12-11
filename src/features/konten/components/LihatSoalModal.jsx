import React, { useEffect, useState } from "react";
import { FiX, FiPlus, FiUploadCloud, FiEdit3, FiTrash2, FiAlertTriangle, FiCheck, FiBookOpen, FiChevronDown } from "react-icons/fi";
import { Button, IconButton, SearchInput, Skeleton, skeletonWidth, EmptyState } from "../../../components/ui";
import { toast, confirm } from "../../../components/ui/Notify";
import Api from "../../../services/Api.jsx";
import TambahSoalModal from "./TambahSoalModal.jsx";
import UploadSoalModal from "./UploadSoalModal.jsx";
import EditSoalModal from "./EditSoalModal.jsx";

const LihatSoalModal = ({ tryout, onClose }) => {
  const [soal, setSoal] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTambah, setShowTambah] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [editData, setEditData] = useState(null);
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState("semua");

  const [meta, setMeta] = useState({
    unanswered_count: 0,
    has_unanswered: false,
  });

  const getSoal = async () => {
    try {
      const res = await Api.get(`/soal-tryout/${tryout.id_tryout}`);

      setSoal(res.data.data || []);
      setMeta(
        res.data.meta || {
          unanswered_count: 0,
          has_unanswered: false,
        },
      );
    } catch (err) {
      console.error("Gagal memuat soal:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getSoal();
  }, []);

  const deleteSoal = (idSoal) =>
    confirm({
      title: "Hapus soal ini?",
      message: "Soal yang sudah dihapus tidak dapat dikembalikan.",
      confirmLabel: "Hapus",
      tone: "danger",
      onConfirm: async () => {
        try {
          await Api.delete(`/soal-tryout/soal-delete/${idSoal}`);
          getSoal();
        } catch (err) {
          console.error("Gagal menghapus:", err);
          toast.error("Gagal menghapus soal");
        }
      },
    });

  const OPSI = ["A", "B", "C", "D", "E"];
  const plain = (html = "") => html.replace(/<[^>]*>/g, " ").toLowerCase();
  const terkunci = soal.length - (meta.unanswered_count || soal.filter((x) => x.jawaban_benar == null).length);
  const pct = soal.length ? Math.round((terkunci / soal.length) * 100) : 0;
  const tampil = soal
    .map((x, i) => ({ ...x, _no: i + 1 }))
    .filter((x) => (filter === "kosong" ? x.jawaban_benar == null : true))
    .filter((x) => !cari || plain(x.pertanyaan).includes(cari.toLowerCase()));
  const lompat = (id) => document.getElementById(`soal-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1f1a1a]/55 p-0 sm:p-4">
      <div
        className="notify-pop flex h-full w-full flex-col overflow-hidden bg-surface shadow-2xl sm:h-[92vh] sm:max-w-6xl sm:rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lihat-soal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER: identitas tryout + progres kunci jawaban */}
        <div className="shrink-0 bg-ink px-4 pb-4 pt-4 text-white sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">Bank soal tryout</p>
              <h2 id="lihat-soal-title" className="truncate text-lg font-bold sm:text-xl">
                {tryout.judul}
              </h2>
            </div>
            <button onClick={onClose} aria-label="Tutup" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20">
              <FiX size={18} />
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
            <div>
              <p className="font-mono text-2xl font-bold leading-none">{loading ? "–" : soal.length}</p>
              <p className="mt-1 text-[11px] uppercase tracking-wider text-white/60">soal</p>
            </div>
            <div>
              <p className={`font-mono text-2xl font-bold leading-none ${meta.has_unanswered ? "text-[#ff8a8a]" : "text-white"}`}>
                {loading ? "–" : meta.unanswered_count || 0}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-wider text-white/60">belum berkunci</p>
            </div>
            <div className="min-w-[180px] flex-1">
              <div className="mb-1 flex justify-between text-[11px] text-white/60">
                <span>Kunci jawaban</span>
                <span className="font-mono text-white">{pct}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* TOOLBAR */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-white px-4 py-3 sm:px-6">
          <SearchInput value={cari} onChange={(e) => setCari(e.target.value)} onClear={() => setCari("")} placeholder="Cari isi soal…" aria-label="Cari soal" className="w-full sm:w-64" />
          <div className="inline-flex rounded-full border border-line bg-surface p-0.5 text-[13px] font-semibold" role="group" aria-label="Filter soal">
            {[
              ["semua", "Semua"],
              ["kosong", `Belum berkunci${meta.unanswered_count ? ` · ${meta.unanswered_count}` : ""}`],
            ].map(([k, l]) => (
              <button
                key={k}
                type="button"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={`rounded-full px-3 py-1.5 transition-colors ${filter === k ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-fg-muted hover:text-fg"}`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" icon={<FiUploadCloud />} onClick={() => setShowUpload(true)}>
              Upload
            </Button>
            <Button icon={<FiPlus />} onClick={() => setShowTambah(true)}>
              Tambah Soal
            </Button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* NAVIGATOR NOMOR (gaya LJK) */}
          {!loading && soal.length > 0 && (
            <aside className="hidden w-56 shrink-0 overflow-y-auto border-r border-line bg-white p-4 lg:block">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[.1em] text-fg-subtle">Lompat ke nomor</p>
              <div className="grid grid-cols-5 gap-1.5">
                {soal.map((x, i) => (
                  <button
                    key={x.id_soaltryout}
                    type="button"
                    onClick={() => {
                      setFilter("semua");
                      setCari("");
                      setTimeout(() => lompat(x.id_soaltryout), 0);
                    }}
                    title={x.jawaban_benar == null ? `No. ${i + 1} — belum berkunci` : `No. ${i + 1} — kunci ${x.jawaban_benar}`}
                    className={`grid h-8 place-items-center rounded-md font-mono text-[12px] font-bold transition-colors ${
                      x.jawaban_benar == null ? "bg-danger/10 text-danger ring-1 ring-danger/40 hover:bg-danger/20" : "bg-surface text-fg-muted hover:bg-accent-50 hover:text-ink"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-1.5 text-[11px] text-fg-muted">
                <p className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-surface ring-1 ring-line" /> Sudah berkunci
                </p>
                <p className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-danger/10 ring-1 ring-danger/40" /> Belum berkunci
                </p>
              </div>
            </aside>
          )}

          {/* LEMBAR SOAL */}
          <div className="min-w-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
            {loading ? (
              <div className="mx-auto max-w-3xl space-y-4">
                {[0, 1, 2].map((k) => (
                  <div key={k} className="rounded-2xl border border-line bg-white p-5">
                    <Skeleton className="mb-3 h-4 w-3/4" />
                    <Skeleton className="mb-5 h-4 w-1/2" />
                    {[0, 1, 2, 3].map((o) => (
                      <div key={o} className="mb-2 flex items-center gap-3">
                        <Skeleton circle className="h-7 w-7" />
                        <Skeleton className={`h-3.5 ${skeletonWidth(o)}`} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : soal.length === 0 ? (
              <EmptyState
                title="Belum ada soal"
                description="Tambahkan soal satu per satu atau upload sekaligus dari file Excel/CSV."
                action={
                  <div className="flex gap-2">
                    <Button variant="secondary" icon={<FiUploadCloud />} onClick={() => setShowUpload(true)}>
                      Upload file
                    </Button>
                    <Button icon={<FiPlus />} onClick={() => setShowTambah(true)}>
                      Tambah soal
                    </Button>
                  </div>
                }
              />
            ) : tampil.length === 0 ? (
              <EmptyState title="Tidak ada soal yang cocok" description="Ubah kata kunci atau filter." />
            ) : (
              <ol className="mx-auto max-w-3xl space-y-4">
                {tampil.map((s) => {
                  const kosong = s.jawaban_benar == null;
                  return (
                    <li
                      key={s.id_soaltryout}
                      id={`soal-${s.id_soaltryout}`}
                      className={`group scroll-mt-4 rounded-2xl border bg-white p-4 transition-shadow hover:shadow-[0_8px_24px_-16px_rgba(31,26,26,.35)] sm:p-5 ${
                        kosong ? "border-danger/50" : "border-line"
                      }`}
                    >
                      <div className="flex items-start gap-3 sm:gap-4">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl font-mono text-sm font-bold ${kosong ? "bg-danger/10 text-danger" : "bg-ink text-accent"}`}>
                          {String(s._no).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className="min-w-0 flex-1 text-[15px] leading-relaxed text-fg [&_img]:mt-3 [&_img]:max-h-72 [&_img]:max-w-full [&_img]:rounded-lg [&_p]:m-0"
                              dangerouslySetInnerHTML={{ __html: s.pertanyaan }}
                            />
                            <div className="flex shrink-0 gap-1 sm:opacity-60 sm:transition-opacity sm:group-hover:opacity-100">
                              <IconButton label={`Edit soal ${s._no}`} onClick={() => setEditData(s)}>
                                <FiEdit3 />
                              </IconButton>
                              <IconButton label={`Hapus soal ${s._no}`} tone="danger" onClick={() => deleteSoal(s.id_soaltryout)}>
                                <FiTrash2 />
                              </IconButton>
                            </div>
                          </div>

                          {kosong && (
                            <button
                              type="button"
                              onClick={() => setEditData(s)}
                              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-danger/10 px-3 py-1 text-xs font-semibold text-danger hover:bg-danger/15"
                            >
                              <FiAlertTriangle size={12} /> Belum ada kunci jawaban — tentukan sekarang
                            </button>
                          )}

                          <ul className="mt-3 space-y-1.5">
                            {OPSI.map((k) => {
                              const benar = s.jawaban_benar === k;
                              return (
                                <li
                                  key={k}
                                  className={`flex items-start gap-3 rounded-xl px-2 py-1.5 text-sm ${benar ? "bg-accent-50" : ""}`}
                                >
                                  <span
                                    aria-label={benar ? `${k}, kunci jawaban` : k}
                                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 font-mono text-[12px] font-bold ${
                                      benar ? "border-accent bg-accent text-ink" : "border-line text-fg-muted"
                                    }`}
                                  >
                                    {k}
                                  </span>
                                  <div
                                    className={`min-w-0 pt-0.5 [&_p]:m-0 ${benar ? "font-semibold text-ink" : "text-fg"}`}
                                    dangerouslySetInnerHTML={{ __html: s[`pilihan_${k.toLowerCase()}`] }}
                                  />
                                  {benar && <FiCheck className="ml-auto mt-1 shrink-0 text-accent-dark" aria-hidden />}
                                </li>
                              );
                            })}
                          </ul>

                          {s.pembahasan && (
                            <details className="group/p mt-3 rounded-xl border border-line bg-surface/60 open:bg-white">
                              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-[13px] font-semibold text-fg-muted hover:text-fg">
                                <FiBookOpen size={14} /> Pembahasan
                                <FiChevronDown size={14} className="ml-auto transition-transform group-open/p:rotate-180" />
                              </summary>
                              <div
                                className="border-t border-line px-3 py-3 text-sm leading-relaxed text-fg-muted [&_img]:mt-3 [&_img]:block [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg"
                                dangerouslySetInnerHTML={{ __html: s.pembahasan }}
                              />
                            </details>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        {/* MODALS */}

        {showTambah && (
          <TambahSoalModal
            idTryout={tryout.id_tryout}
            onClose={() => {
              setShowTambah(false);
              getSoal();
            }}
            onSuccess={getSoal}
          />
        )}

        {showUpload && (
          <UploadSoalModal
            idTryout={tryout.id_tryout}
            onClose={() => {
              setShowUpload(false);
              getSoal();
            }}
          />
        )}

        {editData && (
          <EditSoalModal
            data={editData}
            onClose={() => setEditData(null)}
            onSuccess={() => {
              setEditData(null);
              getSoal();
            }}
          />
        )}
      </div>
    </div>
  );
};

export default LihatSoalModal;
