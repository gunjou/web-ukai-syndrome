import { useState, useEffect } from "react";
import Select from "react-select";
import Api from "../../../services/Api";
import { FiKey, FiX } from "react-icons/fi";
import { Field, Input, FormHeader, FormSection, AutoValue, FormFooter, Button, reactSelectStyles, Alert, IconButton } from "../../../components/ui";

const TambahMentorForm = ({ showModal, fetchMentorData, onSuccess }) => {
  const [formData, setFormData] = useState({
    nama: "",
    nickname: "",
    email: "",
    password: "123456",
    no_hp: "",
    id_paketkelas: "",
    id_paket: "",
    id_batch: "",
    nama_kelas: "",
    nama_paket: "",
    nama_batch: "",
  });

  const [kelasOptions, setKelasOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  // Tambahkan state untuk menampilkan status berhasil/gagal
  const [successMessage, setSuccessMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  // 🔹 Fetch daftar kelas dari API saat modal muncul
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

  // 🔹 Submit mentor
  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsLoading(true);
    try {
      const res = await Api.post("/mentor", formData);

      if (res.status === 201) {
        const { status, data } = res.data;

        // 🔹 Notif sukses
        setSuccessMessage(
          `${status}\nNama: ${data.nama}\nEmail: ${data.email}`,
        );
        setErrorMessage(null);

        // 🔹 Reset form
        setFormData({
          nama: "",
          nickname: "",
          email: "",
          password: "123456",
          no_hp: "",
          id_paketkelas: "",
          id_paket: "",
          id_batch: "",
          nama_kelas: "",
          nama_paket: "",
          nama_batch: "",
        });

        // 🔹 Trigger parent untuk fetch + tutup modal
        onSuccess?.();

        // Auto-hide setelah 3 detik
        setTimeout(() => setSuccessMessage(null), 3000);

        fetchMentorData?.();
      }
    } catch (error) {
      if (error.response && error.response.data) {
        const { message, data } = error.response.data;

        // 🔹 Notif error
        setErrorMessage({ message, data });
      } else {
        setErrorMessage({ message: "Gagal menambahkan mentor." });
      }
      setSuccessMessage(null);
    } finally {
      setIsLoading(false);
    }
  };

  if (!showModal) return null;

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader
        eyebrow="Mentor baru"
        title={formData.nickname || formData.nama || "Tambah Mentor"}
        description={formData.nickname && formData.nama ? formData.nama : "Akun langsung aktif setelah disimpan."}
        name={formData.nama}
      />

      {successMessage && (
        <Alert tone="success" title={successMessage.split("\n")[0]} className="mb-5">
          {successMessage.split("\n").slice(1).join(" · ")}
        </Alert>
      )}
      {errorMessage && (
        <div className="relative mb-5">
          <Alert tone="danger" title={errorMessage.message} className="pr-10">
            {errorMessage.data && (
              <>
                {errorMessage.data.nama} · {errorMessage.data.email}
              </>
            )}
          </Alert>
          <IconButton label="Tutup pesan" onClick={() => setErrorMessage(null)} className="absolute right-2 top-2">
            <FiX />
          </IconButton>
        </div>
      )}

      <div className="space-y-6">
        <FormSection step="01" title="Identitas">
          <Field label="Nama lengkap" required>
            <Input name="nama" value={formData.nama} onChange={handleChange} required placeholder="Nama mentor" />
          </Field>
          <Field label="Nama panggilan" required hint="Tampil di jadwal & kelas">
            <Input name="nickname" value={formData.nickname} onChange={handleChange} required placeholder="mis. Kak Dina" />
          </Field>
          <Field label="Email" required>
            <Input type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="nama@email.com" />
          </Field>
          <Field label="No HP" hint="Opsional">
            <Input name="no_hp" value={formData.no_hp} onChange={handleChange} placeholder="08xxxx" />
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

        <div className="flex items-center gap-3 rounded-xl border border-dashed border-line px-3.5 py-2.5">
          <FiKey className="shrink-0 text-accent-dark" />
          <p className="text-[13px] text-fg-muted">
            Password awal <span className="font-mono font-bold text-fg">{formData.password}</span> — mentor bisa menggantinya setelah login.
          </p>
        </div>
      </div>

      <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
        <Button type="submit" loading={isLoading}>
          {isLoading ? "Menyimpan…" : "Simpan mentor"}
        </Button>
      </FormFooter>
    </form>
  );
};

export default TambahMentorForm;
