import { useState } from "react";
import AsyncSelect from "react-select/async";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { FiLink } from "react-icons/fi";
import { Field, Input, FormHeader, FormSection, FormFooter, Button, reactSelectStyles } from "../../../components/ui";

const TambahPrivateForm = ({ setShowModal, fetchPrivateData }) => {
  const [formData, setFormData] = useState({
    id_mentor: null,
    id_peserta: null,
    nama_mentorship: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🔍 Fungsi untuk mencari user (Mentor/Peserta) secara dinamis
  const loadOptions = async (inputValue, role) => {
    if (!inputValue) return []; // Jangan panggil API jika input kosong
    try {
      const response = await Api.get(
        `/kelas-private/user-selection?role=${role}&search=${inputValue}`,
      );
      const options = (response.data.data || []).map((user) => ({
        value: user.id_user,
        label: user.nama,
      }));
      return options;
    } catch (err) {
      console.error(`Gagal mengambil data ${role}:`, err);
      return [];
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.id_mentor || !formData.id_peserta) {
      toast.warn("Mentor dan Peserta wajib dipilih!");
      return;
    }

    setIsSubmitting(true);
    try {
      await Api.post("/kelas-private", formData);

      toast.success("Kelas Private berhasil ditambahkan!");

      if (typeof fetchPrivateData === "function") {
        await fetchPrivateData();
      }
      setShowModal(false);
    } catch (error) {
      const msg = error.response?.data?.message || "Terjadi kesalahan";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader
        icon={<FiLink size={22} />}
        eyebrow="Kelas private baru"
        title={formData.nama_mentorship || "Tambah Kelas Private"}
        description="Satu mentor mendampingi satu peserta."
      />
      <div className="space-y-6">
        <FormSection step="01" title="Pasangan">
          <div className="relative grid gap-4 sm:col-span-2 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <Field label="Mentor" required>
              <AsyncSelect
                cacheOptions
                loadOptions={(val) => loadOptions(val, "mentor")}
                defaultOptions={false} // Jangan tampilkan data sebelum diketik
                placeholder="Ketik nama mentor..."
                onChange={(selected) => setFormData((prev) => ({ ...prev, id_mentor: selected?.value }))}
                noOptionsMessage={({ inputValue }) => (!inputValue ? "Ketik untuk mencari mentor" : "Mentor tidak ditemukan")}
                styles={reactSelectStyles}
                menuPortalTarget={document.body}
              />
            </Field>
            <span
              aria-hidden="true"
              className={`mx-auto hidden h-10 w-10 place-items-center rounded-full border transition-colors sm:grid ${
                formData.id_mentor && formData.id_peserta ? "border-accent bg-accent-50 text-accent-dark" : "border-dashed border-line text-fg-subtle"
              }`}
            >
              <FiLink size={16} />
            </span>
            <Field label="Peserta" required>
              <AsyncSelect
                cacheOptions
                loadOptions={(val) => loadOptions(val, "peserta")}
                defaultOptions={false} // Jangan tampilkan data sebelum diketik
                placeholder="Ketik nama peserta..."
                onChange={(selected) => setFormData((prev) => ({ ...prev, id_peserta: selected?.value }))}
                noOptionsMessage={({ inputValue }) => (!inputValue ? "Ketik untuk mencari peserta" : "Peserta tidak ditemukan")}
                styles={reactSelectStyles}
                menuPortalTarget={document.body}
              />
            </Field>
          </div>
        </FormSection>
        <FormSection step="02" title="Identitas">
          <Field label="Nama kelas private" hint="Opsional" className="sm:col-span-2">
            <Input name="nama_mentorship" placeholder="Contoh: Private Nama Peserta" value={formData.nama_mentorship} onChange={handleInputChange} />
          </Field>
        </FormSection>
      </div>
      <FormFooter note={<><span className="text-danger">*</span> wajib dipilih</>}>
        <Button variant="secondary" onClick={() => setShowModal(false)}>
          Batal
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan"}
        </Button>
      </FormFooter>
    </form>
  );
};

export default TambahPrivateForm;
