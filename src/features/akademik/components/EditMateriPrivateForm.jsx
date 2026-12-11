import { useState } from "react";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { Field, Input, Select, Button } from "../../../components/ui";
import VideoR2Panel, { isR2 } from "../../konten/components/VideoR2Panel.jsx";

const EditMateriPrivateForm = ({ materi, setEditMode, onRefresh }) => {
  const [formData, setFormData] = useState({
    judul: materi.judul || "",
    tipe_materi: materi.tipe_materi || "document",
    url_file: materi.url_file || "",
    visibility: materi.visibility || "hold",
    is_downloadable: materi.is_downloadable ?? 0,
    viewer_only: materi.viewer_only ?? true,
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
    setIsSubmitting(true);
    try {
      await Api.put(
        `/kelas-private/materi/${materi.id_materi_private}`,
        formData,
      );
      toast.success("Materi berhasil diperbarui!");
      onRefresh();
      setEditMode(null); // Tutup form edit
    } catch (error) {
      toast.error(error.response?.data?.message || "Gagal memperbarui materi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="notify-pop mb-5 rounded-2xl border border-line bg-surface/70 p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-info" />
        <h3 className="text-[13px] font-bold uppercase tracking-[.08em] text-fg">Edit materi private</h3>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Judul materi" required className="md:col-span-2">
          <Input name="judul" value={formData.judul} onChange={handleChange} required />
        </Field>
        <Field label="URL file" hint={isR2(formData.url_file) ? "File di R2 — ganti lewat panel video di bawah" : undefined} className="md:col-span-2">
          <Input
            type={isR2(formData.url_file) ? "text" : "url"}
            name="url_file"
            value={formData.url_file}
            onChange={handleChange}
            readOnly={isR2(formData.url_file)}
          />
        </Field>
        <Field label="Tipe">
          <Select name="tipe_materi" value={formData.tipe_materi} onChange={handleChange}>
            <option value="document">Document</option>
            <option value="video">Video</option>
          </Select>
        </Field>
        <Field label="Status">
          <Select name="visibility" value={formData.visibility} onChange={handleChange}>
            <option value="hold">Hold</option>
            <option value="open">Open</option>
          </Select>
        </Field>
        {formData.tipe_materi === "video" && (
          <div className="md:col-span-2">
            <VideoR2Panel
              jenis="private"
              id={materi.id_materi_private}
              urlFile={formData.url_file}
              onChanged={(url_file) => {
                setFormData((prev) => ({ ...prev, url_file }));
                onRefresh();
              }}
            />
          </div>
        )}
        <div className="flex justify-end gap-2 md:col-span-2">
          <Button variant="ghost" onClick={() => setEditMode(null)}>
            Batal
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {isSubmitting ? "Menyimpan…" : "Update materi"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EditMateriPrivateForm;
