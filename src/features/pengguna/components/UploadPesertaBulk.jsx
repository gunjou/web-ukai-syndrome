import { useState } from "react";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api";
import { FiUploadCloud, FiFileText, FiDownload, FiCheck } from "react-icons/fi";
import { FormHeader, FormSection, FormFooter, Alert, Badge, Button, cn } from "../../../components/ui";

const UploadPesertaBulk = ({ setShowModal, fetchUsers }) => {
  const [bulkFile, setBulkFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDownloadTemplate = async () => {
    try {
      const response = await Api.get("/peserta/template", {
        responseType: "blob", // penting supaya dapat file
      });

      // buat link download manual
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "template_peserta.csv"); // nama file
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Gagal download template:", err);
      toast.error("Gagal download template!");
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!bulkFile) return;

    setIsSubmitting(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append("file", bulkFile);

    try {
      const response = await Api.post("/peserta/upload", formData);

      // kalau sukses
      setUploadResult(response.data);
      setBulkFile(null);
      fetchUsers();
    } catch (err) {
      console.error("Upload gagal:", err);

      if (err.response && err.response.data) {
        // Ambil error detail dari API
        setUploadResult(err.response.data);
      } else {
        // Kalau tidak ada response detail (network error dll.)
        setUploadResult({
          status: "error",
          message: "Terjadi kesalahan jaringan. Coba lagi.",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const kb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
  const ok = uploadResult?.status === "success";

  return (
    <form onSubmit={handleBulkUpload} encType="multipart/form-data">
      <FormHeader
        icon={<FiUploadCloud size={24} />}
        eyebrow="Impor massal"
        title="Upload peserta"
        description="Tambahkan banyak peserta sekaligus dari satu file."
      />

      <div className="space-y-6">
        <FormSection step="01" title="Siapkan file">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-4 py-3 sm:col-span-2">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface text-fg-muted">
              <FiFileText size={18} />
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="font-mono text-[13px] font-semibold text-fg">template_peserta.csv</p>
              <p className="text-xs text-fg-subtle">Isi per baris, jangan ubah nama kolom di baris pertama.</p>
            </div>
            <Button variant="secondary" size="sm" icon={<FiDownload />} onClick={handleDownloadTemplate} className="w-full sm:w-auto">
              Unduh template
            </Button>
          </div>
        </FormSection>

        <FormSection step="02" title="Unggah">
          <div
            role="button"
            tabIndex={0}
            className={cn(
              "group cursor-pointer rounded-2xl border-2 border-dashed px-5 transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/20 sm:col-span-2",
              dragOver ? "border-accent bg-accent-50" : bulkFile ? "border-line bg-white py-4" : "border-line bg-surface py-9 hover:border-accent/60"
            )}
            onClick={() => document.getElementById("fileInput").click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), document.getElementById("fileInput").click())}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                setBulkFile(e.dataTransfer.files[0]);
                e.dataTransfer.clearData();
              }
            }}
          >
            <input id="fileInput" type="file" accept=".csv, .xlsx" className="hidden" onChange={(e) => setBulkFile(e.target.files[0])} />

            {!bulkFile ? (
              <div className="flex flex-col items-center text-center">
                <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white text-accent-dark shadow-[0_1px_3px_rgba(31,26,26,.12)] transition-transform group-hover:-translate-y-0.5">
                  <FiUploadCloud size={22} />
                </span>
                <p className="text-sm text-fg">
                  Seret file ke sini atau <span className="font-semibold underline decoration-accent decoration-2 underline-offset-4">pilih file</span>
                </p>
                <div className="mt-2 flex gap-1.5">
                  {["CSV", "XLSX"].map((x) => (
                    <span key={x} className="rounded-md border border-line bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-fg-subtle">.{x}</span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-success-50 text-success">
                  <FiCheck size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-fg">{bulkFile.name}</p>
                  <p className="text-xs text-fg-subtle">{kb(bulkFile.size)} · siap diunggah</p>
                </div>
                <span className="text-[13px] font-semibold text-fg-muted group-hover:text-fg">Ganti</span>
              </div>
            )}
          </div>
        </FormSection>

        {uploadResult && (
          <FormSection step="03" title="Hasil">
            <Alert tone={ok ? "success" : "danger"} title={uploadResult.message} className="sm:col-span-2" />
            {uploadResult.duplicates?.length > 0 && (
              <ResultList tone="danger" title="Peserta duplikat" items={uploadResult.duplicates.map((d) => `${d.nama} · ${d.email}`)} />
            )}
            {uploadResult.invalid_kelas?.length > 0 && (
              <ResultList tone="warning" title="Kelas tidak tersedia" items={uploadResult.invalid_kelas.map((k) => k.kelas)} />
            )}
          </FormSection>
        )}
      </div>

      <FormFooter note="Format .csv atau .xlsx, satu peserta per baris">
        <Button type="submit" icon={<FiUploadCloud />} loading={isSubmitting} disabled={!bulkFile}>
          {isSubmitting ? "Mengupload…" : "Upload"}
        </Button>
      </FormFooter>
    </form>
  );
};

// Daftar baris bermasalah dari hasil upload, dengan jumlah.
const ResultList = ({ tone, title, items }) => (
  <div className="overflow-hidden rounded-xl border border-line">
    <div className="flex items-center justify-between border-b border-line bg-surface px-3.5 py-2">
      <p className="text-[13px] font-semibold text-fg">{title}</p>
      <Badge tone={tone}>{items.length}</Badge>
    </div>
    <ul className="max-h-40 divide-y divide-line overflow-y-auto text-[13px] text-fg-muted">
      {items.map((t, i) => (
        <li key={i} className="truncate px-3.5 py-2">{t}</li>
      ))}
    </ul>
  </div>
);

export default UploadPesertaBulk;
