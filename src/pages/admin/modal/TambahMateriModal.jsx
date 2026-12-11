// TambahMateriForm.jsx
import { useEffect, useState } from "react";
import Select from "react-select";
import Api from "../../../utils/Api";
import { toast } from "../../../components/ui/Notify";
import { FiFileText } from "react-icons/fi";
import { FormHeader, FormFooter, Button, controlClass, reactSelectStyles } from "../../../components/ui";
import { VideoSourceInput } from "../components/VideoR2Panel.jsx";

const TambahMateriForm = ({ onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    id_modul: "",
    tipe_materi: "document",
    id_owner: null,
    judul: "", // ✅ judul materi tetap ada
    url_file: "",
    is_downloadable: 0,
    visibility: "hold", // default visibility materi
  });

  const [loading, setLoading] = useState(false);
  const [modulOptions, setModulOptions] = useState([]);
  const [mentorOptions, setMentorOptions] = useState([]);

  // Fetch modul aktif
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

  // ✅ Fetch mentor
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.tipe_materi === "video" && !formData.url_file) {
      return toast.error("Upload video terlebih dahulu atau isi link Google Drive.");
    }
    setLoading(true);
    console.log("Submitting form data:", formData);
    try {
      await Api.post("/materi/autogenerate-title", formData);
      toast.success(`Materi "${formData.judul}" berhasil ditambahkan!`);
      if (onRefresh) onRefresh();
      onClose();
    } catch (err) {
      console.error("Gagal tambah materi:", err);
      toast.error("Gagal menambahkan materi.");
    } finally {
      setLoading(false);
    }
  };

  const toTitleCase = (str) =>
    str
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  return (
    <div>
      <FormHeader icon={<FiFileText size={22} />} eyebrow="Materi baru" title={formData.judul || "Tambah Materi"} description="Materi dibagikan lewat modul ke kelas." />

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Modul (searchable dropdown) */}
        {/* 📅 Tanggal */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-fg">
            Tanggal
          </label>
          <input
            type="date"
            name="tanggal"
            value={formData.tanggal}
            onChange={handleChange}
            required
            className={controlClass}
          />
        </div>

        {/* Modul */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-fg">Modul</label>
          <Select
            options={modulOptions.map((m) => ({
              value: m.id_modul,
              label: m.judul,
              deskripsi: m.deskripsi,
            }))}
            value={
              formData.id_modul
                ? modulOptions
                    .map((m) => ({
                      value: m.id_modul,
                      label: m.judul,
                      deskripsi: m.deskripsi,
                    }))
                    .find((opt) => opt.value === formData.id_modul)
                : null
            }
            onChange={(selected) =>
              setFormData((prev) => ({
                ...prev,
                id_modul: selected?.value || "",
                nama_modul: selected?.label || "", // simpan nama modul
              }))
            }
            placeholder="Pilih modul..."
            isClearable
            isSearchable
            styles={reactSelectStyles}
            menuPortalTarget={document.body}
          />
        </div>

        {/* Nickname Mentor */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-fg">Owner</label>
          <Select
            options={mentorOptions.map((m) => ({
              value: m.nickname,
              label: m.nama,
              id_user: m.id_user,
            }))}
            value={
              formData.nickname_mentor
                ? {
                    value: formData.nickname_mentor,
                    label: formData.nickname_mentor,
                  }
                : null
            }
            onChange={(selected) =>
              setFormData((prev) => ({
                ...prev,
                nickname_mentor: toTitleCase(selected?.value) || "",
                id_owner: selected?.id_user || null,
              }))
            }
            placeholder="Pilih mentor..."
            isClearable
            isSearchable
            styles={reactSelectStyles}
            menuPortalTarget={document.body}
          />
        </div>

        {/* Jenis Materi */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-fg">
            Jenis Materi
          </label>
          <select
            name="tipe_materi"
            value={formData.tipe_materi}
            onChange={handleChange}
            className={controlClass}
          >
            <option value="document">Document</option>
            <option value="video">Video</option>
          </select>
        </div>

        {/* Tipe Video (muncul kalau tipe_materi = video) */}
        {formData.tipe_materi === "video" && (
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-fg">
              Tipe Video
            </label>
            <select
              name="tipe_video"
              value={formData.tipe_video}
              onChange={handleChange}
              className={controlClass}
            >
              <option value="">Pilih tipe video</option>
              <option value="full">Full</option>
              <option value="part_1">Part 1</option>
              <option value="part_2">Part 2</option>
              <option value="part_3">Part 3</option>
              <option value="terjeda">Terjeda</option>
            </select>
          </div>
        )}

        {/* Time (muncul kalau tipe_video = terjeda) */}
        {formData.tipe_video === "terjeda" &&
          formData.tipe_materi === "video" && (
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-fg">
                Waktu (HH:MM)
              </label>
              <input
                type="time"
                name="time"
                value={formData.time}
                onChange={handleChange}
                required={formData.tipe_video === "terjeda"}
                className={controlClass}
              />
            </div>
          )}

        {/* URL File */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-fg">
            {formData.tipe_materi === "video" ? "Sumber Video" : "URL / File Path"}
          </label>
          {formData.tipe_materi === "video" ? (
            <VideoSourceInput
              urlFile={formData.url_file}
              onChange={(url_file) => setFormData((prev) => ({ ...prev, url_file }))}
              inputClassName={controlClass}
            />
          ) : (
            <input
              type="text"
              name="url_file"
              value={formData.url_file}
              onChange={handleChange}
              required
              placeholder="https://example.com/file.pdf"
              className={controlClass}
            />
          )}
        </div>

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

        {/* Downloadable Setting */}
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
          <p className="mt-1 text-xs text-fg-subtle">
            Jika dimatikan, tombol download tidak muncul di materi.
          </p>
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

export default TambahMateriForm;
