import { useState } from "react";
import AsyncSelect from "react-select/async";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { FiLink } from "react-icons/fi";
import { Field, Input, FormHeader, FormSection, FormFooter, Button, reactSelectStyles } from "../../../components/ui";

const EditPrivateForm = ({ setShowModal, fetchPrivateData, initialData }) => {
  // initialData dikirim dari halaman utama saat tombol edit diklik
  const [formData, setFormData] = useState({
    id_mentor: initialData?.id_mentor || null,
    id_peserta: initialData?.id_peserta || null,
    nama_mentorship: initialData?.nama_mentorship || "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🔍 Fungsi untuk mencari user (Mentor/Peserta) secara dinamis
  const loadOptions = async (inputValue, role) => {
    if (!inputValue) return []; // Jangan panggil API jika input kosong
    try {
      const response = await Api.get(
        `/kelas-private/user-selection?role=${role}&search=${inputValue}`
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
      // Endpoint: PUT /kelas-private/{id_mentorship}
      // Param dikirim sebagai query, sesuai spesifikasi API
      await Api.put(`/kelas-private/${initialData.id_mentorship}`, null, {
        params: {
          id_mentor: formData.id_mentor,
          id_peserta: formData.id_peserta,
          nama_mentorship: formData.nama_mentorship,
        },
      });

      toast.success("Kelas Private berhasil diperbarui!");

      if (typeof fetchPrivateData === "function") {
        await fetchPrivateData(); // Refresh tabel utama
      }
      setShowModal(false);
    } catch (error) {
      const msg = error.response?.data?.message || "Gagal memperbarui data";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader
        icon={<FiLink size={22} />}
        eyebrow="Edit kelas private"
        title={formData.nama_mentorship || "Edit Kelas Private"}
        description="Ganti mentor atau peserta bila perlu."
      />
      <div className="space-y-6">
        <FormSection step="01" title="Pasangan">
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <Field label="Mentor">
              <AsyncSelect
                cacheOptions
                loadOptions={(val) => loadOptions(val, "mentor")}
                defaultOptions={false} // Jangan tampilkan data sebelum diketik
                placeholder="Ketik nama mentor..."
                defaultValue={
                  initialData?.id_mentor ? { value: initialData.id_mentor, label: initialData?.nama_mentor || "Mentor terpilih" } : null
                }
                onChange={(selected) => setFormData((prev) => ({ ...prev, id_mentor: selected?.value }))}
                noOptionsMessage={({ inputValue }) => (!inputValue ? "Ketik untuk mencari mentor" : "Mentor tidak ditemukan")}
                styles={reactSelectStyles}
                menuPortalTarget={document.body}
              />
            </Field>
            <span
              aria-hidden="true"
              className="mx-auto hidden h-10 w-10 place-items-center rounded-full border border-accent bg-accent-50 text-accent-dark sm:grid"
            >
              <FiLink size={16} />
            </span>
            <Field label="Peserta">
              <AsyncSelect
                cacheOptions
                loadOptions={(val) => loadOptions(val, "peserta")}
                defaultOptions={false} // Jangan tampilkan data sebelum diketik
                placeholder="Ketik nama peserta..."
                defaultValue={
                  initialData?.id_peserta ? { value: initialData.id_peserta, label: initialData?.nama_peserta || "Peserta terpilih" } : null
                }
                onChange={(selected) => setFormData((prev) => ({ ...prev, id_peserta: selected?.value }))}
                noOptionsMessage={({ inputValue }) => (!inputValue ? "Ketik untuk mencari peserta" : "Peserta tidak ditemukan")}
                styles={reactSelectStyles}
                menuPortalTarget={document.body}
              />
            </Field>
          </div>
        </FormSection>
        <FormSection step="02" title="Identitas">
          <Field label="Nama mentorship" className="sm:col-span-2">
            <Input name="nama_mentorship" placeholder="Contoh: Private Nama Peserta" value={formData.nama_mentorship} onChange={handleInputChange} />
          </Field>
        </FormSection>
      </div>
      <FormFooter>
        <Button variant="secondary" onClick={() => setShowModal(false)}>
          Batal
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan perubahan"}
        </Button>
      </FormFooter>
    </form>
  );
};

export default EditPrivateForm;
