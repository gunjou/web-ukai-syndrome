import { useEffect, useState } from "react";
import Select from "react-select";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { FiBookOpen } from "react-icons/fi";
import { Field, Input, Textarea, FormHeader, FormSection, FormFooter, Button, reactSelectStyles } from "../../../components/ui";

const EditKelasForm = ({
  setShowModal,
  fetchKelas,
  selectedId,
  initialData,
}) => {
  const [formData, setFormData] = useState({
    nama_kelas: initialData?.nama_kelas || "",
    deskripsi: initialData?.deskripsi || "",
    id_batch: initialData?.id_batch || null,
    id_paket: initialData?.id_paket || null,
    id_user: initialData?.id_user || null, // id_walikelas
  });

  const [batchOptions, setBatchOptions] = useState([]);
  const [paketOptions, setPaketOptions] = useState([]);
  const [mentorOptions, setMentorOptions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🔄 Ambil data batch & paket dari API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [batchRes, paketRes, mentorRes] = await Promise.all([
          Api.get("/batch"),
          Api.get("/paket"),
          Api.get("/mentor/bio-mentor"),
        ]);

        setBatchOptions(
          (batchRes.data.data || []).map((b) => ({
            value: b.id_batch,
            label: b.nama_batch,
          }))
        );

        setPaketOptions(
          (paketRes.data.data || []).map((p) => ({
            value: p.id_paket,
            label: p.nama_paket,
          }))
        );

        setMentorOptions(
          (mentorRes.data.data || []).map((p) => ({
            value: p.id_user,
            label: p.nama,
          }))
        );
      } catch (err) {
        console.error("Gagal ambil data:", err);
      }
    };
    fetchData();
  }, []);

  // input biasa
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // dropdown
  const handleSelectBatch = (selected) => {
    setFormData((prev) => ({
      ...prev,
      id_batch: selected ? selected.value : null,
    }));
  };

  const handleSelectPaket = (selected) => {
    setFormData((prev) => ({
      ...prev,
      id_paket: selected ? selected.value : null,
    }));
  };

  const handleSelectMentor = (selected) => {
    setFormData((prev) => ({
      ...prev,
      id_user: selected ? selected.value : null,
    }));
  };

  // submit update
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await Api.put(`/paket-kelas/${selectedId}`, formData);

      toast.success(`Kelas "${formData.nama_kelas}" berhasil diperbarui!`);

      if (typeof fetchKelas === "function") {
        await fetchKelas(); // ✅ refresh daftar kelas
      }

      setShowModal(false); // ✅ tutup modal
    } catch (error) {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Gagal memperbarui kelas.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader
        icon={<FiBookOpen size={22} />}
        eyebrow="Edit kelas"
        title={formData.nama_kelas || "Edit Kelas"}
        description="Perubahan langsung terlihat di daftar kelas."
      />
      <div className="space-y-6">
        <FormSection step="01" title="Identitas">
          <Field label="Nama kelas" required className="sm:col-span-2">
            <Input name="nama_kelas" placeholder="Masukkan nama kelas" value={formData.nama_kelas} onChange={handleChange} required />
          </Field>
          <Field label="Deskripsi" required className="sm:col-span-2">
            <Textarea name="deskripsi" rows={3} placeholder="Tuliskan deskripsi kelas..." value={formData.deskripsi} onChange={handleChange} required />
          </Field>
        </FormSection>
        <FormSection step="02" title="Penempatan">
          <Field label="Wali kelas" className="sm:col-span-2">
            <Select
              options={mentorOptions}
              value={mentorOptions.find((opt) => opt.value === formData.id_user) || null}
              onChange={handleSelectMentor}
              placeholder="Pilih wali kelas..."
              isSearchable
              styles={reactSelectStyles}
              menuPortalTarget={document.body}
            />
          </Field>
          <Field label="Paket">
            <Select
              options={paketOptions}
              value={paketOptions.find((opt) => opt.value === formData.id_paket) || null}
              onChange={handleSelectPaket}
              placeholder="Pilih paket..."
              isSearchable
              styles={reactSelectStyles}
              menuPortalTarget={document.body}
            />
          </Field>
          <Field label="Batch">
            <Select
              options={batchOptions}
              value={batchOptions.find((opt) => opt.value === formData.id_batch) || null}
              onChange={handleSelectBatch}
              placeholder="Pilih batch..."
              isSearchable
              styles={reactSelectStyles}
              menuPortalTarget={document.body}
            />
          </Field>
        </FormSection>
      </div>
      <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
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

export default EditKelasForm;
