import { useState } from "react";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { Field, Input, Select, Button, controlClass } from "../../../components/ui";
import { VideoSourceInput } from "../../konten/components/VideoR2Panel.jsx";

const TambahMateriPrivateForm = ({ idMentorship, setShowForm, onRefresh }) => {
  const [formData, setFormData] = useState({
    tipe_materi: "document",
    judul: "",
    url_file: "",
    visibility: "hold",
    is_downloadable: 0,
    viewer_only: true,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "is_downloadable" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.tipe_materi === "video" && !formData.url_file) {
      return toast.error("Upload video terlebih dahulu atau isi link Google Drive.");
    }
    setIsSubmitting(true);
    try {
      // POST /kelas-private/{id_mentorship}/materi
      await Api.post(`/kelas-private/${idMentorship}/materi`, formData);

      toast.success("Materi private berhasil ditambahkan!");
      onRefresh(); // Refresh list materi
      setShowForm(false); // Sembunyikan form tambah
    } catch (error) {
      toast.error(error.response?.data?.message || "Gagal menambahkan materi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="notify-pop mb-5 rounded-2xl border border-line bg-surface/70 p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-accent" />
        <h3 className="text-[13px] font-bold uppercase tracking-[.08em] text-fg">Tambah materi baru</h3>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Judul materi" required className="md:col-span-2">
          <Input name="judul" value={formData.judul} onChange={handleChange} placeholder="Masukkan judul materi" required />
        </Field>
        <Field label={formData.tipe_materi === "video" ? "Sumber video" : "URL file (GDrive/YouTube)"} className="md:col-span-2">
          {formData.tipe_materi === "video" ? (
            <VideoSourceInput
              urlFile={formData.url_file}
              onChange={(url_file) => setFormData((prev) => ({ ...prev, url_file }))}
              inputClassName={controlClass}
            />
          ) : (
            <Input name="url_file" value={formData.url_file} onChange={handleChange} placeholder="https://..." />
          )}
        </Field>
        <Field label="Tipe materi">
          <Select name="tipe_materi" value={formData.tipe_materi} onChange={handleChange}>
            <option value="document">Document (PDF)</option>
            <option value="video">Video</option>
          </Select>
        </Field>
        <Field label="Status (visibility)">
          <Select name="visibility" value={formData.visibility} onChange={handleChange}>
            <option value="hold">Hold</option>
            <option value="open">Open</option>
          </Select>
        </Field>
        <Field label="Bisa didownload?">
          <Select name="is_downloadable" value={formData.is_downloadable} onChange={handleChange}>
            <option value={0}>Tidak Boleh</option>
            <option value={1}>Boleh</option>
          </Select>
        </Field>
        <div className="flex items-end justify-end gap-2 md:col-span-2">
          <Button variant="ghost" onClick={() => setShowForm(false)}>
            Batal
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {isSubmitting ? "Menyimpan…" : "Simpan materi"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default TambahMateriPrivateForm;
