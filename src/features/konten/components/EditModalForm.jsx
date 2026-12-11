import { useState, useEffect } from "react";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { FiLayers } from "react-icons/fi";
import { Field, Input, Textarea, Select, FormHeader, FormSection, FormFooter, Button } from "../../../components/ui";

const EditModulForm = ({ modul, onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    judul: "",
    deskripsi: "",
    visibility: "hold",
  });

  const [loading, setLoading] = useState(false);

  // Isi formData dengan data lama
  useEffect(() => {
    if (modul) {
      setFormData({
        judul: modul.judul || "",
        deskripsi: modul.deskripsi || "",
        visibility: modul.visibility || "hold",
      });
    }
  }, [modul]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // console.log(formData);
    try {
      await Api.put(`/modul/${modul.id_modul}`, formData);
      toast.success(`Modul "${formData.judul}" berhasil diperbarui!`);
      if (onRefresh) onRefresh();
      onClose();
    } catch (err) {
      console.error("Gagal edit modul:", err);
      toast.error("Gagal memperbarui modul.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <FormHeader icon={<FiLayers size={22} />} eyebrow="Edit modul" title={formData.judul || "Edit Modul"} description="Perubahan langsung berlaku di semua kelas." />
      <form onSubmit={handleSubmit}>
        <div className="space-y-6">
          <FormSection step="01" title="Identitas">
            <Field label="Judul modul" required className="sm:col-span-2">
              <Input name="judul" value={formData.judul} onChange={handleChange} required placeholder="Masukkan judul modul" />
            </Field>
            <Field label="Deskripsi" className="sm:col-span-2">
              <Textarea name="deskripsi" value={formData.deskripsi} onChange={handleChange} rows={3} />
            </Field>
          </FormSection>
          <FormSection step="02" title="Akses">
            <Field label="Visibility" hint="Hold: disembunyikan sementara · Open: tampil ke peserta · Close: ditutup" className="sm:col-span-2">
              <Select name="visibility" value={formData.visibility} onChange={handleChange}>
                <option value="hold">Hold</option>
                <option value="open">Open</option>
                <option value="close">Close</option>
              </Select>
            </Field>
          </FormSection>
        </div>
        <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={loading}>
            {loading ? "Menyimpan…" : "Simpan"}
          </Button>
        </FormFooter>
      </form>
    </div>
  );
};

export default EditModulForm;
