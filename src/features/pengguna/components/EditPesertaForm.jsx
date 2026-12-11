import { useEffect, useState } from "react";
import Select from "react-select";
import Api from "../../../services/Api";
import { Field, Input, FormHeader, FormSection, AutoValue, FormFooter, Button, reactSelectStyles } from "../../../components/ui";

import { ConfirmToast } from "../../../components/ui/ConfirmToast";
import { toast } from "../../../components/ui/Notify";
import { RiResetLeftFill } from "react-icons/ri";

const EditPesertaForm = ({
  setShowModal,
  setEditMode,
  fetchUsers,
  initialData,
}) => {
  const [formData, setFormData] = useState({
    id_user: initialData.id_user || null,
    nama: initialData.nama || "",
    email: initialData.email || "",
    password: "", // kosongkan jika tidak diubah
    no_hp: initialData.no_hp || "",
    id_kelas: initialData.id_paketkelas || null,
    id_batch: initialData.id_batch || null,
    nama_batch: initialData.nama_batch || "",
  });
  const [idKelompok, setIdKelompok] = useState(initialData.id_kelompok ?? null);

  const [kelasOptions, setKelasOptions] = useState([]);
  const [kelompokOptions, setKelompokOptions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Ambil data kelas
  useEffect(() => {
    const fetchKelas = async () => {
      try {
        const res = await Api.get("/paket-kelas/all");
        const options = res.data.data
          .map((k) => ({
            value: k,
            label: k.nama_kelas,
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

  // Ambil kelompok sesuai batch kelas yang dipilih
  useEffect(() => {
    if (!formData.id_batch) {
      setKelompokOptions([]);
      return undefined;
    }
    let isCurrent = true;
    Api.get(`/kelompok/all?id_batch=${encodeURIComponent(formData.id_batch)}`)
      .then((res) => {
        if (!isCurrent) return;
        setKelompokOptions(
          (res.data?.data || []).map((k) => ({
            value: k.id_kelompok,
            label: k.nama_kelompok,
          })),
        );
      })
      .catch((err) => console.error("Gagal mengambil kelompok:", err));
    return () => {
      isCurrent = false;
    };
  }, [formData.id_batch]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectKelas = (selectedOption) => {
    // Kelompok terikat batch: ganti batch = pilih ulang kelompok
    if (selectedOption?.value.id_batch !== formData.id_batch) setIdKelompok(null);
    if (!selectedOption) {
      setFormData((prev) => ({
        ...prev,
        id_kelas: null,
        id_batch: null,
        nama_batch: "",
      }));
      return;
    }

    const kelas = selectedOption.value;
    setFormData((prev) => ({
      ...prev,
      id_kelas: kelas.id_paketkelas,
      id_batch: kelas.id_batch,
      nama_batch: kelas.nama_batch || "",
    }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!formData.email.trim()) {
      toast.error("Email peserta wajib diisi.");
      return;
    }

    setIsSubmitting(true);

    try {
      await Api.put(`/peserta/${initialData.id_user}`, formData);
      if (idKelompok && idKelompok !== initialData.id_kelompok) {
        try {
          await Api.put(
            `/kelompok/pindah-peserta/${encodeURIComponent(initialData.id_user)}`,
            { id_kelompok: idKelompok },
          );
        } catch (kelompokError) {
          console.error("Gagal memindahkan kelompok:", kelompokError);
          toast.error(
            kelompokError.response?.data?.message ||
              "Data peserta tersimpan, tetapi gagal memindahkan kelompok.",
          );
          fetchUsers();
          return;
        }
      }
      toast.success(
        `Data peserta berhasil diperbarui!\nNama: ${formData.nama}\nEmail: ${formData.email}`,
      );
      setShowModal(false);
      setEditMode(false);
      fetchUsers();
    } catch (error) {
      if (error.response && error.response.data) {
        const { message, data } = error.response.data;
        let alertText = message;
        if (data) {
          alertText += `\nNama: ${data.nama}\nEmail: ${data.email}`;
        }
        toast.error(alertText);
      } else {
        console.error("Gagal memperbarui peserta:", error);
        toast.error("Gagal memperbarui peserta.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = () => {
    console.log(true);
    ConfirmToast("Yakin ingin reset password peserta ini?", async () => {
      await Api.put(`/peserta/reset-password/${formData.id_user}`);
      toast.success(
        `Password dengan email ${formData.email} berhasil di-reset.`,
      );
      setShowModal(false);
      setEditMode(false);
    });
  };

  return (
    <form onSubmit={handleUpdate}>
      <FormHeader
        eyebrow="Edit peserta"
        title={formData.nama || "Tanpa nama"}
        description={initialData.email}
        name={formData.nama}
      />

      <div className="space-y-6">
        <FormSection step="01" title="Identitas">
          <Field label="Nama lengkap" className="sm:col-span-2">
            <Input name="nama" value={formData.nama} onChange={handleChange} />
          </Field>
          <Field label="Email" required>
            <Input type="email" name="email" value={formData.email} onChange={handleChange} required />
          </Field>
          <Field label="No HP" hint="Opsional">
            <Input name="no_hp" value={formData.no_hp} onChange={handleChange} />
          </Field>
        </FormSection>

        <FormSection step="02" title="Penempatan">
          <Field label="Kelas">
            <Select
              options={kelasOptions}
              value={kelasOptions.find((opt) => opt.value.id_paketkelas === formData.id_kelas)}
              onChange={handleSelectKelas}
              placeholder="Cari kelas…"
              isSearchable
              styles={reactSelectStyles}
              menuPortalTarget={document.body}
            />
          </Field>
          <AutoValue label="Batch" value={formData.nama_batch} />
          <Field
            label="Kelompok"
            className="sm:col-span-2"
            hint={
              initialData.id_kelompok && idKelompok && idKelompok !== initialData.id_kelompok ? (
                <span className="font-medium text-warning">
                  Peserta akan dipindahkan dari kelompok {initialData.nama_kelompok || "lama"}.
                </span>
              ) : undefined
            }
          >
            <Select
              options={kelompokOptions}
              value={kelompokOptions.find((opt) => opt.value === idKelompok) || null}
              onChange={(opt) => setIdKelompok(opt?.value ?? null)}
              placeholder={
                formData.id_batch
                  ? kelompokOptions.length
                    ? "Pilih kelompok…"
                    : "Belum ada kelompok di batch ini"
                  : "Pilih kelas terlebih dahulu"
              }
              isDisabled={!formData.id_batch}
              isSearchable
              styles={reactSelectStyles}
              menuPortalTarget={document.body}
            />
          </Field>
        </FormSection>

        <FormSection step="03" title="Keamanan">
          <Field label="Password baru" hint="Kosongkan jika tidak diubah">
            <Input type="password" name="password" placeholder="••••••" value={formData.password} onChange={handleChange} />
          </Field>
          <div className="flex flex-col justify-center rounded-xl border border-dashed border-line px-3.5 py-2.5">
            <p className="text-[13px] text-fg-muted">Lupa password?</p>
            <button
              type="button"
              onClick={() => handleResetPassword()}
              className="mt-0.5 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-fg underline decoration-accent decoration-2 underline-offset-4 hover:text-accent-dark"
            >
              <RiResetLeftFill size={15} /> Reset ke default
            </button>
          </div>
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

export default EditPesertaForm;
