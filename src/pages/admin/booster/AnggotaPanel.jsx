import React, { useEffect, useState } from "react";
import { AiOutlinePlus } from "react-icons/ai";
import { BsTrash3 } from "react-icons/bs";
import { toast } from "react-toastify";
import Api from "../../../utils/Api.jsx";
import { ConfirmToast } from "../modal/ConfirmToast.jsx";
import { getErrorMessage } from "./boosterShared";

/**
 * Daftar anggota + pemilih "peserta tersedia" (pilih banyak lalu tambahkan).
 * Dipakai untuk peserta booster dan anggota kelompok booster.
 * - rows: anggota saat ini; rowIdKey: id baris relasi untuk DELETE
 * - tersediaUrl / assignUrl / deleteUrl(row): endpoint
 * - pindahKey: field "<nama tempat saat ini>" pada peserta tersedia (akan dipindah)
 */
const AnggotaPanel = ({
  label,
  rows,
  rowIdKey,
  showKelas = false,
  tersediaUrl,
  assignUrl,
  deleteUrl,
  pindahKey,
  pindahLabel,
  onChanged,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [tersedia, setTersedia] = useState([]);
  const [isLoadingTersedia, setIsLoadingTersedia] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    if (!showPicker) return undefined;
    let isCurrentRequest = true;
    const timeoutId = setTimeout(async () => {
      setIsLoadingTersedia(true);
      try {
        const query = searchInput.trim()
          ? `?search=${encodeURIComponent(searchInput.trim())}`
          : "";
        const response = await Api.get(`${tersediaUrl}${query}`);
        if (isCurrentRequest) setTersedia(response.data?.data || []);
      } catch (requestError) {
        console.error("Gagal memuat peserta tersedia:", requestError);
        if (isCurrentRequest) toast.error(getErrorMessage(requestError, "Gagal memuat peserta tersedia."));
      } finally {
        if (isCurrentRequest) setIsLoadingTersedia(false);
      }
    }, 300);
    return () => {
      isCurrentRequest = false;
      clearTimeout(timeoutId);
    };
  }, [showPicker, searchInput, tersediaUrl]);

  const toggleSelected = (id) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));

  const closePicker = () => {
    setShowPicker(false);
    setSelectedIds([]);
    setSearchInput("");
  };

  const handleAssign = async () => {
    if (selectedIds.length === 0) return;
    setIsAssigning(true);
    try {
      await Api.post(assignUrl, { id_peserta: selectedIds });
      toast.success(`${selectedIds.length} peserta berhasil ditambahkan ke ${label}.`);
      closePicker();
      onChanged();
    } catch (requestError) {
      console.error("Gagal menambahkan peserta:", requestError);
      toast.error(getErrorMessage(requestError, "Gagal menambahkan peserta."));
    } finally {
      setIsAssigning(false);
    }
  };

  const handleDelete = (row) => {
    ConfirmToast(`Keluarkan "${row.nama}" dari ${label}?`, async () => {
      try {
        await Api.delete(deleteUrl(row));
        toast.success("Peserta berhasil dikeluarkan.");
        onChanged();
      } catch (requestError) {
        console.error("Gagal mengeluarkan peserta:", requestError);
        toast.error(getErrorMessage(requestError, "Gagal mengeluarkan peserta."));
      }
    });
  };

  // shortcut: render dibatasi agar ribuan peserta batch tidak memperlambat modal; persempit lewat pencarian
  const MAX_TAMPIL = 200;
  const tersediaTampil = tersedia.slice(0, MAX_TAMPIL);

  const pindahCount = tersedia.filter(
    (item) => selectedIds.includes(item.id_peserta) && item[pindahKey]
  ).length;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-600">{rows.length} peserta</p>
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
        >
          <AiOutlinePlus size={16} />
          Tambah Peserta
        </button>
      </div>

      <div className="max-h-[55vh] overflow-x-auto">
        <table className="min-w-full bg-white text-sm">
          <thead className="sticky top-0 border-b bg-gray-200">
            <tr className="text-left text-xs uppercase text-gray-700">
              <th className="px-3 py-2 text-center">No</th>
              <th className="px-3 py-2">Nama</th>
              <th className="px-3 py-2">Email</th>
              {showKelas && <th className="px-3 py-2">Kelas</th>}
              <th className="px-3 py-2 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((row, index) => (
                <tr key={row[rowIdKey]} className="bg-gray-100 hover:bg-gray-200">
                  <td className="border px-3 py-2 text-center">{index + 1}</td>
                  <td className="border px-3 py-2 font-medium">{row.nama}</td>
                  <td className="border px-3 py-2">{row.email || "-"}</td>
                  {showKelas && <td className="border px-3 py-2">{row.nama_kelas || "-"}</td>}
                  <td className="border px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      className="text-red-600 hover:text-red-800"
                      title="Keluarkan peserta"
                      aria-label={`Keluarkan ${row.nama}`}
                    >
                      <BsTrash3 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={showKelas ? 5 : 4} className="px-3 py-8 text-center text-gray-500">
                  Belum ada peserta.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="anggota-picker-title"
            className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 id="anggota-picker-title" className="mb-3 text-lg font-bold">
              Tambah Peserta ke {label}
            </h2>
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari nama / email / kelas..."
              aria-label="Cari peserta tersedia"
              className="mb-3 w-full rounded-lg border px-3 py-2 text-sm"
            />
            <div className="flex-1 overflow-y-auto rounded-lg border">
              {isLoadingTersedia ? (
                <p className="p-6 text-center text-sm italic text-gray-500">Memuat...</p>
              ) : tersedia.length === 0 ? (
                <p className="p-6 text-center text-sm text-gray-500">Tidak ada peserta tersedia.</p>
              ) : (
                tersediaTampil.map((item) => (
                  <label
                    key={item.id_peserta}
                    className="flex cursor-pointer items-start gap-3 border-b px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id_peserta)}
                      onChange={() => toggleSelected(item.id_peserta)}
                      className="mt-1"
                    />
                    <span>
                      <span className="font-medium">{item.nama}</span>{" "}
                      <span className="text-gray-500">{item.email}</span>
                      {item.nama_kelas && (
                        <span className="block text-xs text-gray-500">{item.nama_kelas}</span>
                      )}
                      {item[pindahKey] && (
                        <span className="block text-xs text-amber-700">
                          {pindahLabel}: {item[pindahKey]} (akan dipindahkan)
                        </span>
                      )}
                    </span>
                  </label>
                ))
              )}
            </div>
            {tersedia.length > MAX_TAMPIL && (
              <p className="mt-2 text-xs text-gray-500">
                Menampilkan {MAX_TAMPIL} dari {tersedia.length} peserta. Gunakan pencarian untuk mempersempit.
              </p>
            )}
            {pindahCount > 0 && (
              <p className="mt-2 text-xs text-amber-700">
                {pindahCount} peserta terpilih akan dipindahkan dari {pindahLabel.toLowerCase()} lamanya.
              </p>
            )}
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-gray-600">{selectedIds.length} dipilih</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closePicker}
                  disabled={isAssigning}
                  className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-gray-100"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleAssign}
                  disabled={isAssigning || selectedIds.length === 0}
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                >
                  {isAssigning ? "Menyimpan..." : "Tambahkan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnggotaPanel;
