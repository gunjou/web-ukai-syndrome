import { useEffect, useState } from "react";
import Select from "react-select";
import Api from "../../../services/Api";
import { FiKey, FiX } from "react-icons/fi";
import { Field, Input, FormHeader, FormSection, AutoValue, FormFooter, Alert, Button, IconButton, reactSelectStyles } from "../../../components/ui";

const TambahPesertaForm = ({ setShowModal, fetchUsers }) => {
  const [formData, setFormData] = useState({
    nama: "",
    email: "",
    password: "123456", // default
    no_hp: "",
    id_kelas: null,
    id_batch: null,
  });

  const [kelasOptions, setKelasOptions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Tambahkan state untuk menampilkan status berhasil/gagal
  const [successMessage, setSuccessMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  // 🔄 Ambil data kelas dari API
  useEffect(() => {
    const fetchKelas = async () => {
      try {
        const res = await Api.get("/paket-kelas/all");
        const options = res.data.data
          .map((k) => ({
            value: k, // seluruh objek kelas
            label: k.nama_kelas, // untuk dropdown
          }))
          .sort((a, b) =>
            a.label.localeCompare(b.label, "id", { sensitivity: "base" }),
          );

        setKelasOptions(options);
      } catch (err) {
        console.error("Gagal mengambil kelas:", err);
      }
    };
    fetchKelas();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // 🔄 Saat pilih kelas → otomatis isi batch
  const handleSelectKelas = (selectedOption) => {
    if (!selectedOption) {
      setFormData((prev) => ({
        ...prev,
        id_kelas: null,
        id_batch: null,
        nama_batch: "",
      }));
      return;
    }

    const kelas = selectedOption.value; // objek asli
    setFormData((prev) => ({
      ...prev,
      id_kelas: kelas.id_paketkelas,
      id_batch: kelas.id_batch,
      nama_batch: kelas.nama_batch || "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await Api.post("/peserta", formData);

      // Tampilkan notifikasi sukses dengan nama & email
      setSuccessMessage(
        `Peserta berhasil ditambahkan!\nNama: ${formData.nama}\nEmail: ${formData.email}`,
      );
      setErrorMessage(null);

      // Auto hide setelah 3 detik
      setTimeout(() => setSuccessMessage(null), 3000);

      setFormData({
        nama: "",
        email: "",
        password: "123456",
        no_hp: "",
        id_kelas: null,
        id_batch: null,
      });
      fetchUsers();
    } catch (error) {
      if (error.response && error.response.data) {
        const { message, data } = error.response.data;
        setErrorMessage({ message, data });
      } else {
        setErrorMessage({ message: "Gagal menambahkan peserta." });
      }
      setSuccessMessage(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader
        eyebrow="Peserta baru"
        title={formData.nama || "Tambah Peserta"}
        description="Akun langsung aktif setelah disimpan."
        name={formData.nama}
      />

      {successMessage && (
        <Alert tone="success" title="Peserta berhasil ditambahkan" className="mb-5">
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
          <Field label="Nama lengkap" required className="sm:col-span-2">
            <Input name="nama" placeholder="Nama peserta" value={formData.nama} onChange={handleChange} required />
          </Field>
          <Field label="Email" required>
            <Input type="email" name="email" placeholder="nama@email.com" value={formData.email} onChange={handleChange} required />
          </Field>
          <Field label="No HP" hint="Opsional">
            <Input name="no_hp" placeholder="08xxxx" value={formData.no_hp} onChange={handleChange} />
          </Field>
        </FormSection>

        <FormSection step="02" title="Penempatan">
          <Field label="Kelas" className="sm:col-span-2">
            <Select
              options={kelasOptions}
              onChange={handleSelectKelas}
              placeholder="Cari kelas…"
              isSearchable
              styles={reactSelectStyles}
              menuPortalTarget={document.body}
            />
          </Field>
          <AutoValue label="Batch" value={formData.nama_batch} />
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-line px-3.5 py-2.5">
            <FiKey className="shrink-0 text-accent-dark" />
            <p className="text-[13px] leading-snug text-fg-muted">
              Password awal <span className="font-mono font-bold text-fg">{formData.password}</span>
            </p>
          </div>
        </FormSection>
      </div>

      <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan peserta"}
        </Button>
      </FormFooter>
    </form>
  );
};

export default TambahPesertaForm;
