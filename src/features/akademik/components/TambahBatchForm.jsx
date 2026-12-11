import { useState } from "react";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { FiCalendar } from "react-icons/fi";
import { Field, Input, FormHeader, FormSection, FormFooter, Button } from "../../../components/ui";

const TambahBatchForm = ({ onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    nama_batch: "",
    tanggal_mulai: "",
    tanggal_selesai: "",
  });
  const [loading, setLoading] = useState(false);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Validasi form sederhana
  const validateForm = () => {
    return (
      formData.nama_batch.trim() !== "" &&
      formData.tanggal_mulai.trim() !== "" &&
      formData.tanggal_selesai.trim() !== ""
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.warning("Semua field wajib diisi!");
      return;
    }

    setLoading(true);
    try {
      await Api.post("/batch", formData);
      toast.success("Batch berhasil ditambahkan!");
      if (onRefresh) onRefresh(); // refetch data
      onClose(); // tutup modal
    } catch (error) {
      console.error("Gagal menambahkan batch:", error);
      toast.error("Gagal menambahkan batch. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // durasi hanya untuk tampilan
  const hari =
    formData.tanggal_mulai && formData.tanggal_selesai
      ? Math.round((new Date(formData.tanggal_selesai) - new Date(formData.tanggal_mulai)) / 86400000) + 1
      : null;

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader icon={<FiCalendar size={22} />} eyebrow="Batch baru" title={formData.nama_batch || "Tambah Batch"} description="Satu batch = satu angkatan peserta." />
      <div className="space-y-6">
        <FormSection step="01" title="Identitas">
          <Field label="Nama batch" required className="sm:col-span-2">
            <Input name="nama_batch" placeholder="mis. Angkatan 13" value={formData.nama_batch} onChange={handleChange} required />
          </Field>
        </FormSection>
        <FormSection step="02" title="Periode">
          <Field label="Tanggal mulai" required>
            <Input type="date" name="tanggal_mulai" value={formData.tanggal_mulai} onChange={handleChange} required />
          </Field>
          <Field label="Tanggal selesai" required>
            <Input type="date" name="tanggal_selesai" value={formData.tanggal_selesai} onChange={handleChange} required />
          </Field>
          {hari !== null && (
            <p className={`text-[13px] sm:col-span-2 ${hari > 0 ? "text-fg-muted" : "font-medium text-danger"}`}>
              {hari > 0 ? (
                <>
                  Durasi <span className="font-mono font-bold text-fg">{hari}</span> hari
                </>
              ) : (
                "Tanggal selesai lebih awal dari tanggal mulai."
              )}
            </p>
          )}
        </FormSection>
      </div>
      <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
        <Button variant="secondary" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit" loading={loading}>
          {loading ? "Menyimpan…" : "Simpan batch"}
        </Button>
      </FormFooter>
    </form>
  );
};

export default TambahBatchForm;
