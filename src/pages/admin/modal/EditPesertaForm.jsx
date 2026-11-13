import { useEffect, useState } from "react";
import Select from "react-select";
import Api from "../../../utils/Api";

import { ConfirmToast } from "./ConfirmToast";
import { toast } from "react-toastify";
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
      alert(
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
        alert(alertText);
      } else {
        console.error("Gagal memperbarui peserta:", error);
        alert("Gagal memperbarui peserta.");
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
    <>
      <h2 className="text-lg font-bold mb-4 text-center">Edit Data Peserta</h2>
      <form className="space-y-4" onSubmit={handleUpdate}>
        {/* Nama (disable) */}
        <div>
          <label className="block text-sm font-medium mb-1">Nama</label>
          <input
            type="text"
            name="nama"
            value={formData.nama}
            onChange={handleChange}
            className="w-full border rounded-md px-3 py-2"
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full border rounded-md px-3 py-2"
          />
        </div>

        {/* No HP */}
        <div>
          <label className="block text-sm font-medium mb-1">No HP</label>
          <input
            type="text"
            name="no_hp"
            value={formData.no_hp}
            onChange={handleChange}
            className="w-full border rounded-md px-3 py-2"
          />
        </div>

        {/* Kelas (dropdown searchable) */}
        <div>
          <label className="block text-sm font-medium mb-1">Kelas</label>
          <Select
            options={kelasOptions}
            value={kelasOptions.find(
              (opt) => opt.value.id_paketkelas === formData.id_kelas,
            )}
            onChange={handleSelectKelas}
            placeholder="Pilih kelas..."
            isSearchable
          />
        </div>

        {/* Batch (autofill, disable) */}
        <div>
          <label className="block text-sm font-medium mb-1">Batch</label>
          <input
            type="text"
            value={formData.nama_batch || ""}
            disabled
            className="w-full border rounded-md px-3 py-2 bg-gray-100"
          />
        </div>

        {/* Kelompok (sesuai batch kelas) */}
        <div>
          <label className="block text-sm font-medium mb-1">Kelompok</label>
          <Select
            options={kelompokOptions}
            value={
              kelompokOptions.find((opt) => opt.value === idKelompok) || null
            }
            onChange={(opt) => setIdKelompok(opt?.value ?? null)}
            placeholder={
              formData.id_batch
                ? kelompokOptions.length
                  ? "Pilih kelompok..."
                  : "Belum ada kelompok di batch ini"
                : "Pilih kelas terlebih dahulu"
            }
            isDisabled={!formData.id_batch}
            isSearchable
          />
          {initialData.id_kelompok &&
            idKelompok &&
            idKelompok !== initialData.id_kelompok && (
              <p className="mt-1 text-xs text-amber-700">
                Peserta akan dipindahkan dari kelompok{" "}
                {initialData.nama_kelompok || "lama"}.
              </p>
            )}
        </div>

        {/* Password (kosongkan jika tidak diubah) */}
        <div className="relative">
          <label className="block text-sm font-medium mb-1">Password</label>
          <div className="flex items-center">
            <input
              type="password"
              name="password"
              placeholder="Kosongkan jika tidak diubah"
              value={formData.password}
              onChange={handleChange}
              className="w-full border rounded-md px-3 py-2 pr-10"
            />
            {/* Reset Button */}
            <button
              type="button"
              onClick={() => handleResetPassword()}
              className="absolute right-3 text-red-500 hover:text-red-800 transition-colors group"
            >
              <RiResetLeftFill size={18} />
              {/* Tooltip */}
              <span className="absolute bottom-full z-10 mb-1 right-1/2 translate-x-3 hidden group-hover:block bg-gray-700 text-white text-xs px-2 py-1 rounded shadow-md whitespace-nowrap">
                Reset password ke default
              </span>
            </button>
          </div>
        </div>

        {/* Tombol Submit */}
        <div className="text-right">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-4 py-2 rounded-md text-white ${
              isSubmitting ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {isSubmitting ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </>
  );
};

export default EditPesertaForm;
