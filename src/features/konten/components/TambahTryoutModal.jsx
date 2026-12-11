import React, { useState } from "react";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api.jsx";
import { FiClipboard } from "react-icons/fi";
import { FormHeader, FormFooter, Button } from "../../../components/ui";
import { TryoutTicket, RuleField, PeriodeField, StepTitle, tryoutInput } from "./TryoutParts.jsx";

const TambahTryoutModal = ({ onClose, onRefresh }) => {
  const [judul, setJudul] = useState("");
  const [jumlahSoal, setJumlahSoal] = useState("");
  const [durasi, setDurasi] = useState("");
  const [maxAttempt, setMaxAttempt] = useState("");
  const [accessStartAt, setAccessStartAt] = useState("");
  const [accessEndAt, setAccessEndAt] = useState("");
  const [accessStartTime, setAccessStartTime] = useState(""); // Waktu mulai
  const [accessEndTime, setAccessEndTime] = useState(""); // Waktu selesai
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !judul ||
      !jumlahSoal ||
      !durasi ||
      !maxAttempt ||
      !accessStartAt ||
      !accessEndAt ||
      !accessStartTime ||
      !accessEndTime
    ) {
      toast.warn("Semua field wajib diisi!");
      return;
    }

    if (accessEndAt < accessStartAt) {
      toast.warn("Tanggal selesai harus setelah tanggal mulai!");
      return;
    }

    setIsSubmitting(true);
    try {
      await Api.post("/tryout", {
        judul,
        jumlah_soal: Number(jumlahSoal),
        durasi: Number(durasi),
        max_attempt: Number(maxAttempt),
        access_start_date: accessStartAt, // YYYY-MM-DD
        access_end_date: accessEndAt, // YYYY-MM-DD
        access_start_time: accessStartTime, // HH:MM
        access_end_time: accessEndTime, // HH:MM
        visibility: "hold", // Atur visibility sesuai kebutuhan
      });

      toast.success("Tryout berhasil ditambahkan!");
      onClose();
      onRefresh();
    } catch (error) {
      console.error("Gagal menambah tryout:", error);
      toast.error(error?.response?.data?.message || "Gagal menambah tryout!");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader icon={<FiClipboard size={22} />} eyebrow="Tryout baru" title={judul || "Tambah Tryout Baru"} description="Tryout terbuka otomatis sesuai periode akses; status awal Hold." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section>
            <StepTitle step="01">Identitas</StepTitle>
            <label htmlFor="tt-judul" className="mb-1.5 block text-[13px] font-semibold text-fg">
              Judul tryout <span className="text-danger">*</span>
            </label>
            <input id="tt-judul" type="text" value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Contoh: Tryout UKAI Batch 1" className={tryoutInput} />
          </section>
          <section>
            <StepTitle step="02">Aturan pengerjaan</StepTitle>
            <div className="grid gap-4 sm:grid-cols-3">
              <RuleField id="tt-soal" label="Jumlah soal" unit="soal" value={jumlahSoal} onChange={setJumlahSoal} presets={[50, 100, 200]} placeholder="10" />
              <RuleField id="tt-durasi" label="Durasi" unit="menit" value={durasi} onChange={setDurasi} presets={[60, 90, 120]} placeholder="90" />
              <RuleField id="tt-attempt" label="Maks. percobaan" unit="kali" value={maxAttempt} onChange={setMaxAttempt} presets={[1, 2, 3]} placeholder="3" />
            </div>
          </section>
          <section>
            <StepTitle step="03">Periode akses (WIB)</StepTitle>
            <div className="grid gap-3">
              <PeriodeField label="Mulai" dot="bg-success" required date={accessStartAt} time={accessStartTime} onDate={setAccessStartAt} onTime={setAccessStartTime} />
              <PeriodeField label="Selesai" dot="bg-danger" required date={accessEndAt} time={accessEndTime} onDate={setAccessEndAt} onTime={setAccessEndTime} />
            </div>
          </section>
        </div>
        <div className="lg:sticky lg:top-0 lg:self-start">
          <TryoutTicket eyebrow="Pratinjau tiket" judul={judul} soal={jumlahSoal} durasi={durasi} attempt={maxAttempt} sd={accessStartAt} st={accessStartTime} ed={accessEndAt} et={accessEndTime} />
          <p className="mt-2 px-1 text-[11px] text-fg-subtle">Ringkasan ini berubah seketika saat form diisi.</p>
        </div>
      </div>
      <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
        <Button variant="secondary" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan Tryout"}
        </Button>
      </FormFooter>
    </form>
  );
};

export default TambahTryoutModal;
