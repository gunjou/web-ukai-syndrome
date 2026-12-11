// EditMateriForm.jsx
import { useEffect, useState } from "react";
import Select from "react-select";
import Api from "../../../utils/Api";
import { toast } from "../../../components/ui/Notify";
import { FiFileText } from "react-icons/fi";
import { FormHeader, FormFooter, Button, controlClass, reactSelectStyles } from "../../../components/ui";
import VideoR2Panel, { isR2 } from "../components/VideoR2Panel.jsx";

const EditMateriForm = ({ materi, onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    id_materi: "",
    id_owner: "",
    id_modul: "",
    tipe_materi: "document",
    judul: "",
    url_file: "",
    visibility: "hold",
    is_downloadable: null,
  });

  const [loading, setLoading] = useState(false);
  const [modulOptions, setModulOptions] = useState([]);
  const [mentorOptions, setMentorOptions] = useState([]);

  // Load data materi ke form saat modal dibuka
  useEffect(() => {
    if (materi) {
      setFormData({
        id_materi: materi.id_materi || "",
        id_owner: materi.id_owner || "",
        id_modul: materi.id_modul || "",
        tipe_materi: materi.tipe_materi || "document",
        judul: materi.judul || "",
        url_file: materi.url_file || "",
        visibility: materi.visibility || "hold",
        is_downloadable: materi.is_downloadable || 0,
      });
    }
  }, [materi]);

  // Fetch modul
  useEffect(() => {
    const fetchModul = async () => {
      try {
        const res = await Api.get("/modul");
        setModulOptions(res.data.data);
      } catch (err) {
        console.error("Gagal fetch modul:", err);
        toast.error("Gagal mengambil data modul");
      }
    };
    fetchModul();
  }, []);

  // Fetch mentor
  useEffect(() => {
    const fetchMentor = async () => {
      try {
        const res = await Api.get("/mentor/bio-mentor");
        // pastikan responsenya sesuai (misal array of mentor dengan field nickname)
        setMentorOptions(res.data.data);
      } catch (err) {
        console.error("Gagal fetch mentor:", err);
        toast.error("Gagal mengambil data mentor");
      }
    };
    fetchMentor();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // helper untuk update judul
  const updateJudul = (prevJudul, mentor, modul) => {
    // pecah judul jadi bagian-bagian dipisah "_"
    const parts = prevJudul ? prevJudul.split("_") : [];

    // pastikan minimal ada 4 bagian: tanggal, mentor, modul, part
    // kalau tidak lengkap, buat default
    if (parts.length < 4) {
      parts[0] = parts[0] || "Tanggal"; // manual input
      parts[1] = mentor || "Mentor";
      parts[2] = modul || "Modul";
      parts[3] = parts[3] || "";
    } else {
      if (mentor) parts[1] = mentor;
      if (modul) parts[2] = modul;
    }

    return parts.join("_");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await Api.put(
        `/materi/autogenerate-title/${formData.id_materi}`,
        formData
      );
      toast.success(`Materi "${formData.judul}" berhasil diperbarui!`);
      if (onRefresh) onRefresh();
      onClose();
    } catch (err) {
      console.error("Gagal update materi:", err);
      toast.error("Gagal memperbarui materi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <FormHeader icon={<FiFileText size={22} />} eyebrow="Edit materi" title={formData.judul || "Edit Materi"} description="Materi dibagikan lewat modul ke kelas." />

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Modul */}
        <label className="mb-1.5 block text-[13px] font-semibold text-fg">Modul</label>
        <Select
          options={modulOptions.map((m) => ({
            value: m.id_modul,
            label: m.judul,
          }))}
          value={
            formData.id_modul
              ? modulOptions
                  .map((m) => ({ value: m.id_modul, label: m.judul }))
                  .find((opt) => opt.value === formData.id_modul)
              : null
          }
          onChange={(selected) =>
            setFormData((prev) => ({
              ...prev,
              id_modul: selected?.value || "",
              nama_modul: selected?.label || "",
              judul: updateJudul(
                prev.judul,
                prev.nickname_mentor,
                selected?.label
              ),
            }))
          }
          placeholder="Pilih modul..."
          isClearable
          isSearchable
          styles={reactSelectStyles}
          menuPortalTarget={document.body}
        />

        {/* Mentor */}
        <label className="mb-1.5 block text-[13px] font-semibold text-fg">Owner</label>
        <Select
          options={mentorOptions.map((m) => ({
            value: m.nickname,
            label: m.nama,
            id_user: m.id_user,
          }))}
          value={
            formData.id_owner
              ? mentorOptions
                  .map((m) => ({
                    value: m.nickname,
                    label: m.nama,
                    id_user: m.id_user,
                  }))
                  .find((opt) => opt.id_user === formData.id_owner)
              : null
          }
          onChange={(selected) =>
            setFormData((prev) => ({
              ...prev,
              nickname_mentor: selected?.value || "",
              id_owner: selected?.id_user || "",
              judul: updateJudul(prev.judul, selected?.value, prev.nama_modul),
            }))
          }
          placeholder="Pilih mentor owner..."
          isClearable
          isSearchable
          styles={reactSelectStyles}
          menuPortalTarget={document.body}
        />

        {/* Judul Materi */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-fg">
            Judul Materi
          </label>
          <input
            type="text"
            name="judul"
            value={formData.judul}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, judul: e.target.value }))
            }
            required
            placeholder="Masukkan judul materi"
            className={controlClass}
          />
        </div>

        {/* URL File */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-fg">
            URL / File Path
          </label>
          <input
            type="text"
            name="url_file"
            value={formData.url_file}
            onChange={handleChange}
            readOnly={isR2(formData.url_file)}
            required
            placeholder="https://example.com/file.pdf"
            className={controlClass}
          />
        </div>

        {formData.tipe_materi === "video" && formData.id_materi && (
          <VideoR2Panel
            jenis="materi"
            id={formData.id_materi}
            urlFile={formData.url_file}
            onChanged={(url_file) => {
              setFormData((prev) => ({ ...prev, url_file }));
              if (onRefresh) onRefresh();
            }}
          />
        )}

        {/* Visibility */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-fg">
            Visibility Materi
          </label>
          <select
            name="visibility"
            value={formData.visibility}
            onChange={handleChange}
            className={controlClass}
          >
            <option value="hold">Hold</option>
            <option value="open">Open</option>
            <option value="close">Close</option>
          </select>
        </div>
        {/* Editable Downloadable Setting */}
        <div>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface/60 px-4 py-3">
            <input
              type="checkbox"
              checked={formData.is_downloadable === 1}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  is_downloadable: e.target.checked ? 1 : 0,
                }))
              }
              className="h-4 w-4 cursor-pointer accent-[#a16207]"
            />
            <span className="text-sm font-semibold text-fg">
              Izinkan pengguna mendownload file
            </span>
          </label>

          {/* Badge preview */}
          <div className="mt-2">
            {formData.is_downloadable === 1 ? (
              <span className="rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                ✔ Download Allowed
              </span>
            ) : (
              <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-fg-muted">
                ✖ Download Disabled
              </span>
            )}
          </div>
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

export default EditMateriForm;
