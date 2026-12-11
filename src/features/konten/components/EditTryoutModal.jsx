import React, { useState, useEffect } from "react";
import { FiX, FiClipboard, FiCheck, FiRotateCcw } from "react-icons/fi";
import { Button, Tabs, Skeleton, EmptyState } from "../../../components/ui";
import { TryoutTicket, RuleField, PeriodeField, StepTitle, tryoutInput } from "./TryoutParts.jsx";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api";

const getAutoVisibility = (startDate, endDate) => {
  if (!startDate || !endDate) return "hold";

  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (now >= start && now <= end) return "open";
  return "hold";
};

const EditTryoutModal = ({ data, onClose, onRefresh }) => {
  const [activeTab, setActiveTab] = useState("edit");
  const [form, setForm] = useState({
    judul: data.judul || "",
    jumlah_soal: data.jumlah_soal || "",
    durasi: data.durasi || "",
    max_attempt: data.max_attempt || "",
    access_start_date: data.access_start_at_date || "",
    access_end_date: data.access_end_at_date || "",
    access_end_time: data.access_end_at_time || "",
    access_start_time: data.access_start_at_time || "", // Add start time here
  });

  const [paketKelas, setPaketKelas] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [kelasDalamBatch, setKelasDalamBatch] = useState([]);
  const [selectedKelas, setSelectedKelas] = useState([]);
  const [selectAll, setSelectAll] = useState(true);
  const [loading, setLoading] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);

  useEffect(() => {
    const fetchPaketKelas = async () => {
      try {
        const res = await Api.get("/paket-kelas/all");
        setPaketKelas(res.data.data || []);
      } catch (err) {
        toast.error("Gagal mengambil data kelas");
      }
    };
    fetchPaketKelas();
  }, []);

  const batchOptions = [
    ...new Map(paketKelas.map((i) => [i.id_batch, i.nama_batch])).entries(),
  ].map(([id, nama]) => ({ id, nama }));

  const handleBatchChange = (batchId) => {
    setSelectedBatch(batchId);
    const kelas = paketKelas.filter((k) => k.id_batch === Number(batchId));
    setKelasDalamBatch(kelas);
    setSelectedKelas(kelas.map((k) => k.id_paketkelas));
    setSelectAll(true);
  };

  const handleKelasCheckbox = (id_paketkelas) => {
    setSelectedKelas((prev) => {
      const next = prev.includes(id_paketkelas)
        ? prev.filter((p) => p !== id_paketkelas)
        : [...prev, id_paketkelas];
      setSelectAll(next.length === kelasDalamBatch.length);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedKelas([]);
      setSelectAll(false);
    } else {
      setSelectedKelas(kelasDalamBatch.map((k) => k.id_paketkelas));
      setSelectAll(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.judul || !form.jumlah_soal || !form.durasi || !form.max_attempt) {
      toast.warning("Lengkapi semua field wajib!");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        judul: form.judul,
        jumlah_soal: Number(form.jumlah_soal),
        durasi: Number(form.durasi),
        max_attempt: Number(form.max_attempt),
        access_start_date: form.access_start_date || null,
        access_end_date: form.access_end_date || null,
        access_start_time: form.access_start_time || null, // Add start time to payload
        access_end_time: form.access_end_time || null, // Add end time to payload
        visibility: getAutoVisibility(
          form.access_start_date,
          form.access_end_date,
        ),
      };

      await Api.put(`/tryout/${data.id_tryout}/edit`, payload);
      toast.success("Tryout berhasil diperbarui!");
      onRefresh?.();
      onClose?.();
    } catch (err) {
      toast.error("Gagal memperbarui tryout");
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedBatch) {
      toast.warning("Pilih batch terlebih dahulu");
      return;
    }

    setAssignLoading(true);

    try {
      const payload = {
        id_tryout: Number(data.id_tryout),
        id_batch: Number(selectedBatch),
        id_paketkelas: selectedKelas.map(Number),
      };

      await Api.post("/tryout/assign-to-class", payload);
      console.log("payload:", payload);

      toast.success("Assignment kelas berhasil diperbarui");
      onRefresh && onRefresh();
    } catch (err) {
      console.error("assign error:", err);

      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message;

      toast.error(msg || "Gagal memperbarui assignment kelas");
    } finally {
      setAssignLoading(false);
    }
  };

  const set = (k) => (v) => setForm({ ...form, [k]: v });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1f1a1a]/55 p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-tryout-title"
        className="notify-pop flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:max-w-5xl sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-accent">
              <FiClipboard size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[.12em] text-fg-subtle">Edit tryout</p>
              <h2 id="edit-tryout-title" className="truncate text-lg font-bold text-fg">
                {form.judul || data.judul}
              </h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-fg-subtle hover:bg-surface hover:text-fg">
            <FiX size={18} />
          </button>
        </div>

        <div className="mt-3 shrink-0">
          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            tabs={[
              { value: "edit", label: "Data tryout" },
              { value: "assign", label: "Assign kelas" },
            ]}
          />
        </div>

        {activeTab === "edit" ? (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                <div className="space-y-6">
                  <section>
                    <StepTitle step="01">Identitas</StepTitle>
                    <label htmlFor="et-judul" className="mb-1.5 block text-[13px] font-semibold text-fg">
                      Judul tryout <span className="text-danger">*</span>
                    </label>
                    <input id="et-judul" value={form.judul} onChange={(e) => set("judul")(e.target.value)} className={tryoutInput} />
                  </section>
                  <section>
                    <StepTitle step="02">Aturan pengerjaan</StepTitle>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <RuleField id="et-soal" label="Jumlah soal" unit="soal" value={form.jumlah_soal} onChange={set("jumlah_soal")} presets={[50, 100, 200]} />
                      <RuleField id="et-durasi" label="Durasi" unit="menit" value={form.durasi} onChange={set("durasi")} presets={[60, 90, 120]} />
                      <RuleField id="et-attempt" label="Maks. percobaan" unit="kali" value={form.max_attempt} onChange={set("max_attempt")} presets={[1, 2, 3]} />
                    </div>
                  </section>
                  <section>
                    <StepTitle step="03">Periode akses (WIB)</StepTitle>
                    <div className="grid gap-3">
                      <PeriodeField label="Mulai" dot="bg-success" date={form.access_start_date} time={form.access_start_time} onDate={set("access_start_date")} onTime={set("access_start_time")} />
                      <PeriodeField label="Selesai" dot="bg-danger" date={form.access_end_date} time={form.access_end_time} onDate={set("access_end_date")} onTime={set("access_end_time")} />
                    </div>
                    <p className="mt-2 text-[12px] text-fg-subtle">Status Open/Hold diatur otomatis dari periode ini saat disimpan.</p>
                  </section>
                </div>
                <div className="lg:sticky lg:top-0 lg:self-start">
                  <TryoutTicket
                    eyebrow="Ringkasan"
                    judul={form.judul}
                    soal={form.jumlah_soal}
                    durasi={form.durasi}
                    attempt={form.max_attempt}
                    sd={form.access_start_date}
                    st={form.access_start_time}
                    ed={form.access_end_date}
                    et={form.access_end_time}
                  />
                </div>
              </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t border-line px-5 py-3.5 sm:px-6">
              <Button variant="secondary" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" loading={loading}>
                {loading ? "Menyimpan…" : "Simpan Perubahan"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <StepTitle step="01">Pilih batch</StepTitle>
              <div className="mb-6 flex flex-wrap gap-2">
                {batchOptions.length === 0 && <Skeleton className="h-9 w-64 rounded-full" />}
                {batchOptions.map((b) => {
                  const aktif = String(selectedBatch) === String(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleBatchChange(String(b.id))}
                      aria-pressed={aktif}
                      className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                        aktif ? "border-ink bg-ink text-white" : "border-line bg-white text-fg-muted hover:border-accent hover:text-ink"
                      }`}
                    >
                      {b.nama}
                    </button>
                  );
                })}
              </div>

              <StepTitle step="02">Pilih kelas</StepTitle>
              {!selectedBatch ? (
                <EmptyState title="Pilih batch dulu" description="Kelas dalam batch akan muncul di sini, semuanya tercentang otomatis." />
              ) : (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] text-fg-muted">
                      <span className="font-mono font-bold text-fg">{selectedKelas.length}</span> dari {kelasDalamBatch.length} kelas dipilih
                    </p>
                    <button type="button" onClick={handleSelectAll} className="text-[13px] font-semibold text-fg underline decoration-accent decoration-2 underline-offset-4">
                      {selectAll ? "Batalkan semua" : "Pilih semua"}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {kelasDalamBatch.map((k) => {
                      const on = selectedKelas.includes(k.id_paketkelas);
                      return (
                        <label
                          key={k.id_paketkelas}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${on ? "border-accent bg-accent-50" : "border-line bg-white hover:bg-surface"}`}
                        >
                          <input type="checkbox" checked={on} onChange={() => handleKelasCheckbox(k.id_paketkelas)} className="h-4 w-4 accent-[#a16207]" />
                          <span className={`text-sm ${on ? "font-semibold text-ink" : "text-fg"}`}>{k.nama_kelas}</span>
                        </label>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5 sm:px-6">
              {selectedBatch && (
                <Button
                  variant="ghost"
                  icon={<FiRotateCcw />}
                  onClick={() => {
                    setSelectedBatch("");
                    setSelectedKelas([]);
                  }}
                >
                  Reset
                </Button>
              )}
              <Button variant="secondary" onClick={onClose}>
                Tutup
              </Button>
              <Button icon={<FiCheck />} onClick={handleAssign} loading={assignLoading} disabled={!selectedBatch}>
                {assignLoading ? "Menyimpan…" : "Assign Tryout"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditTryoutModal;
