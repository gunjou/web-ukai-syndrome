import React, { useCallback, useEffect, useState } from "react";
import { AiOutlinePlus } from "react-icons/ai";
import { BsTrash3 } from "react-icons/bs";
import { FiUsers } from "react-icons/fi";
import { LuPencil } from "react-icons/lu";
import { toast } from "react-toastify";
import Api from "../../../utils/Api.jsx";
import { ConfirmToast } from "../modal/ConfirmToast.jsx";
import AnggotaPanel from "./AnggotaPanel.jsx";
import { getErrorMessage } from "./boosterShared";

const KelompokTab = ({ idBooster, onChanged }) => {
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  // null = tertutup, {} = tambah, {id_booster_kelompok,...} = edit
  const [form, setForm] = useState(null);
  const [namaInput, setNamaInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [anggotaKelompok, setAnggotaKelompok] = useState(null);
  const [anggota, setAnggota] = useState([]);

  const refresh = () => {
    setRefreshKey((key) => key + 1);
    onChanged?.();
  };

  useEffect(() => {
    let isCurrentRequest = true;
    setIsLoading(true);
    Api.get(`/booster/${idBooster}/kelompok`)
      .then((response) => isCurrentRequest && setRows(response.data?.data || []))
      .catch((requestError) => {
        console.error("Gagal memuat kelompok booster:", requestError);
        toast.error(getErrorMessage(requestError, "Gagal memuat kelompok booster."));
      })
      .finally(() => isCurrentRequest && setIsLoading(false));
    return () => {
      isCurrentRequest = false;
    };
  }, [idBooster, refreshKey]);

  const loadAnggota = useCallback(async (idKelompok) => {
    try {
      const response = await Api.get(`/booster/kelompok/${idKelompok}`);
      setAnggota(response.data?.data?.anggota || []);
    } catch (requestError) {
      console.error("Gagal memuat anggota kelompok:", requestError);
      toast.error(getErrorMessage(requestError, "Gagal memuat anggota kelompok."));
    }
  }, []);

  useEffect(() => {
    if (anggotaKelompok) loadAnggota(anggotaKelompok.id_booster_kelompok);
  }, [anggotaKelompok, loadAnggota]);

  const openForm = (kelompok) => {
    setForm(kelompok);
    setNamaInput(kelompok.nama_kelompok || "");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!namaInput.trim()) {
      toast.error("Nama kelompok wajib diisi.");
      return;
    }
    setIsSaving(true);
    try {
      const payload = { nama_kelompok: namaInput.trim() };
      if (form.id_booster_kelompok) await Api.put(`/booster/kelompok/${form.id_booster_kelompok}`, payload);
      else await Api.post(`/booster/${idBooster}/kelompok`, payload);
      toast.success("Kelompok booster berhasil disimpan.");
      setForm(null);
      refresh();
    } catch (requestError) {
      console.error("Gagal menyimpan kelompok booster:", requestError);
      toast.error(getErrorMessage(requestError, "Gagal menyimpan kelompok booster."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (kelompok) => {
    ConfirmToast(`Hapus kelompok "${kelompok.nama_kelompok}" beserta anggotanya?`, async () => {
      try {
        await Api.delete(`/booster/kelompok/${kelompok.id_booster_kelompok}`);
        toast.success("Kelompok booster berhasil dihapus.");
        refresh();
      } catch (requestError) {
        console.error("Gagal menghapus kelompok booster:", requestError);
        toast.error(getErrorMessage(requestError, "Gagal menghapus kelompok booster."));
      }
    });
  };

  if (anggotaKelompok) {
    const idKelompok = anggotaKelompok.id_booster_kelompok;
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            setAnggotaKelompok(null);
            setAnggota([]);
            refresh();
          }}
          className="mb-3 text-sm font-semibold text-blue-600 hover:underline"
        >
          ← Kembali ke daftar kelompok
        </button>
        <h3 className="mb-1 text-base font-bold">Anggota {anggotaKelompok.nama_kelompok}</h3>
        <p className="mb-3 text-xs text-gray-500">
          Hanya peserta booster ini yang bisa ditambahkan. Kelompok booster dipakai untuk jadwal OFFLINE.
        </p>
        <AnggotaPanel
          label={`kelompok ${anggotaKelompok.nama_kelompok}`}
          rows={anggota}
          rowIdKey="id_booster_kelompok_peserta"
          tersediaUrl={`/booster/kelompok/${idKelompok}/peserta-tersedia`}
          assignUrl={`/booster/kelompok/${idKelompok}/peserta`}
          deleteUrl={(row) => `/booster/kelompok/peserta/${row.id_booster_kelompok_peserta}`}
          pindahKey="nama_kelompok_saat_ini"
          pindahLabel="Kelompok saat ini"
          onChanged={() => loadAnggota(idKelompok)}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Kelompok kecil di dalam booster, dipakai untuk jadwal OFFLINE per kelompok.
        </p>
        <button
          type="button"
          onClick={() => openForm({})}
          className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
        >
          <AiOutlinePlus size={16} />
          Tambah Kelompok
        </button>
      </div>

      {isLoading ? (
        <p className="py-8 text-center text-sm italic text-gray-500">Memuat...</p>
      ) : (
        <table className="min-w-full bg-white text-sm">
          <thead className="border-b bg-gray-200">
            <tr className="text-left text-xs uppercase text-gray-700">
              <th className="px-3 py-2 text-center">No</th>
              <th className="px-3 py-2">Nama Kelompok</th>
              <th className="px-3 py-2 text-center">Jumlah Anggota</th>
              <th className="px-3 py-2 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((kelompok, index) => (
                <tr key={kelompok.id_booster_kelompok} className="bg-gray-100 hover:bg-gray-200">
                  <td className="border px-3 py-2 text-center">{index + 1}</td>
                  <td className="border px-3 py-2 font-medium">{kelompok.nama_kelompok}</td>
                  <td className="border px-3 py-2 text-center">{kelompok.jumlah_anggota ?? 0}</td>
                  <td className="border px-3 py-2">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setAnggotaKelompok(kelompok)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Kelola anggota"
                        aria-label="Kelola anggota"
                      >
                        <FiUsers size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openForm(kelompok)}
                        className="text-yellow-600 hover:text-yellow-800"
                        title="Ubah nama"
                        aria-label="Ubah nama kelompok"
                      >
                        <LuPencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(kelompok)}
                        className="text-red-600 hover:text-red-800"
                        title="Hapus kelompok"
                        aria-label="Hapus kelompok"
                      >
                        <BsTrash3 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-gray-500">
                  Belum ada kelompok pada booster ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <form
            onSubmit={handleSave}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="mb-4 text-lg font-bold">
              {form.id_booster_kelompok ? "Ubah Nama Kelompok" : "Tambah Kelompok Booster"}
            </h2>
            <input
              value={namaInput}
              onChange={(event) => setNamaInput(event.target.value)}
              placeholder="Nama kelompok"
              aria-label="Nama kelompok"
              className="mb-4 w-full rounded-lg border px-3 py-2 text-sm"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForm(null)}
                disabled={isSaving}
                className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-gray-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
              >
                {isSaving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default KelompokTab;
