// EditMentorForm.jsx
import { useState, useEffect } from "react";
import Select from "react-select";
import Api from "../../../services/Api";
import { Field, Input, FormHeader, FormSection, AutoValue, FormFooter, Button, reactSelectStyles } from "../../../components/ui";
import { toast } from "../../../components/ui/Notify";

const EditMentorForm = ({
  showModal,
  initialData,
  fetchMentorData,
  onSuccess,
}) => {
  const [formData, setFormData] = useState({
    nama: "",
    nickname: "",
    email: "",
    password: "",
    no_hp: "",
    id_paketkelas: "",
    id_paket: "",
    id_batch: "",
    nama_kelas: "",
    nama_paket: "",
    nama_batch: "",
  });

  const [kelasOptions, setKelasOptions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🔹 Isi form dengan data awal mentor saat modal dibuka
  useEffect(() => {
    if (initialData && showModal) {
      setFormData({
        nama: initialData.nama || "",
        nickname: initialData.nickname || "",
        email: initialData.email || "",
        password: "", // kosong default
        no_hp: initialData.no_hp || "",
        id_paketkelas: initialData.id_paketkelas || "",
        id_paket: initialData.id_paket || "",
        id_batch: initialData.id_batch || "",
        nama_kelas: initialData.nama_kelas || "",
        nama_paket: initialData.nama_paket || "",
        nama_batch: initialData.nama_batch || "",
      });
    }
  }, [initialData, showModal]);

  // 🔹 Fetch daftar kelas
  useEffect(() => {
    if (showModal) {
      Api.get("/paket-kelas/all")
        .then((res) => setKelasOptions(res.data.data))
        .catch((err) => console.error("Gagal fetch kelas:", err));
    }
  }, [showModal]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // 🔹 Update mentor
  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // buang password kalau kosong
      const payload = { ...formData };
      if (!payload.password) {
        delete payload.password;
      }
      // console.log("Payload:", payload); // Debug: cek payload

      await Api.put(`/mentor/${initialData.id_user}`, payload);

      toast.success(
        `Data mentor berhasil diperbarui!\nNama: ${formData.nama}\nEmail: ${formData.email}`,
      );

      onSuccess?.(); // trigger close modal + refresh
      fetchMentorData?.();
    } catch (error) {
      if (error.response && error.response.data) {
        const { message, data } = error.response.data;
        let alertText = message;
        if (data) {
          alertText += `\nNama: ${data.nama}\nEmail: ${data.email}`;
        }
        toast.error(alertText);
      } else {
        console.error("Gagal memperbarui mentor:", error);
        toast.error("Gagal memperbarui mentor.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!showModal) return null;

  return (
    <form onSubmit={handleUpdate}>
      <FormHeader
        eyebrow="Edit mentor"
        title={formData.nickname || formData.nama || "Tanpa nama"}
        description={formData.nama}
        name={formData.nama}
      />

      <div className="space-y-6">
        <FormSection step="01" title="Identitas">
          <Field label="Nama lengkap" required>
            <Input name="nama" value={formData.nama} onChange={handleChange} required />
          </Field>
          <Field label="Nama panggilan" required hint="Tampil di jadwal & kelas">
            <Input name="nickname" value={formData.nickname} onChange={handleChange} required />
          </Field>
          <Field label="Email" required>
            <Input type="email" name="email" value={formData.email} onChange={handleChange} required />
          </Field>
          <Field label="No HP" hint="Opsional">
            <Input name="no_hp" value={formData.no_hp} onChange={handleChange} />
          </Field>
        </FormSection>

        <FormSection step="02" title="Penempatan">
          <Field label="Kelas" className="sm:col-span-2">
            <Select
              options={kelasOptions.map((k) => ({
                value: k.id_paketkelas,
                id_paket: k.id_paket,
                id_batch: k.id_batch,
                label: k.nama_kelas,
                paket: k.nama_paket,
                batch: k.nama_batch,
              }))}
              value={
                formData.id_paketkelas
                  ? {
                      value: formData.id_paketkelas,
                      id_paket: formData.id_paket,
                      id_batch: formData.id_batch,
                      label: formData.nama_kelas,
                      paket: formData.nama_paket,
                      batch: formData.nama_batch,
                    }
                  : null
              }
              onChange={(selected) => {
                setFormData((prev) => ({
                  ...prev,
                  id_paketkelas: selected?.value || "",
                  id_paket: selected?.id_paket || "",
                  id_batch: selected?.id_batch || "",
                  nama_kelas: selected?.label || "",
                  nama_paket: selected?.paket || "",
                  nama_batch: selected?.batch || "",
                }));
              }}
              placeholder="Cari kelas…"
              isClearable
              isSearchable
              styles={reactSelectStyles}
              menuPortalTarget={document.body}
            />
          </Field>
          <AutoValue label="Paket" value={formData.nama_paket} />
          <AutoValue label="Batch" value={formData.nama_batch} />
        </FormSection>

        <FormSection step="03" title="Keamanan">
          <Field label="Password baru" hint="Kosongkan jika tidak ingin diubah" className="sm:col-span-2">
            <Input type="password" name="password" placeholder="••••••" value={formData.password} onChange={handleChange} />
          </Field>
        </FormSection>
      </div>

      <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan perubahan"}
        </Button>
      </FormFooter>
    </form>
  );
};

export default EditMentorForm;
