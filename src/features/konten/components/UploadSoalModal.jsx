import React, { useState } from "react";
import Api from "../../../services/Api";
import { FiUploadCloud, FiFileText } from "react-icons/fi";
import { toast } from "../../../components/ui/Notify";
import { Button, Modal } from "../../../components/ui";

const UploadSoalModal = ({ idTryout, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState(false);

  const handleUpload = async () => {
    if (!idTryout) {
      return toast.error(
        "Data tryout tidak ditemukan. Pastikan Anda membuka dari tryout yang valid."
      );
    }

    if (!file) return toast.warning("Pilih file terlebih dahulu!");

    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);

    try {
      await Api.post(
        `/soal-tryout/upload-soal?id_tryout=${idTryout}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      toast.success("Upload soal berhasil!");
      onClose?.();
      onSuccess?.();
    } catch (err) {
      console.error("Upload gagal:", err);
      toast.error("Upload gagal, periksa format file Anda.");
    } finally {
      setLoading(false);
    }
  };

  const pilih = (f) => f && setFile(f);
  const ukuran = file ? (file.size / 1024 < 1024 ? `${(file.size / 1024).toFixed(0)} KB` : `${(file.size / 1024 ** 2).toFixed(1)} MB`) : "";

  return (
    <Modal icon={<FiUploadCloud />} eyebrow="Tryout"
      open
      nested
      onClose={onClose}
      dismissible={!loading}
      title="Upload Soal Tryout"
      description="Import massal soal dari file .xlsx atau .csv"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button icon={<FiUploadCloud />} onClick={handleUpload} loading={loading} disabled={!file}>
            {loading ? "Mengunggah…" : "Upload"}
          </Button>
        </>
      }
    >
        <input type="file" accept=".csv,.xlsx" onChange={(e) => pilih(e.target.files[0])} className="hidden" id="fileInput" />
        {file ? (
          <div className="flex items-center gap-3 rounded-xl border border-accent bg-accent-50 p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white text-ink ring-1 ring-line">
              <FiFileText />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-fg">{file.name}</p>
              <p className="font-mono text-[11px] text-fg-muted">{ukuran}</p>
            </div>
            <label htmlFor="fileInput" className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-fg-muted hover:bg-white hover:text-fg">
              Ganti
            </label>
          </div>
        ) : (
          <label
            htmlFor="fileInput"
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              pilih(e.dataTransfer.files?.[0]);
            }}
            className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              drag ? "border-accent bg-accent-50" : "border-line hover:border-accent hover:bg-surface"
            }`}
          >
            <FiUploadCloud size={30} className="mb-2 text-fg-subtle" />
            <span className="text-sm font-semibold text-fg">Tarik file ke sini atau klik untuk memilih</span>
            <span className="mt-1 text-xs text-fg-subtle">Format .xlsx atau .csv</span>
          </label>
        )}

        {loading && (
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label="Mengunggah">
            <div className="h-full w-full animate-pulse rounded-full bg-accent" />
          </div>
        )}

    </Modal>
  );
};

export default UploadSoalModal;
