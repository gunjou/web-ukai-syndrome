import React, { useEffect, useState } from "react";
import { AiOutlinePlus } from "react-icons/ai";
import { BsTrash3 } from "react-icons/bs";
import { toast } from "react-toastify";
import Api from "../../../utils/Api.jsx";
import { ConfirmToast } from "../modal/ConfirmToast.jsx";
import { getErrorMessage, formatDate } from "./boosterShared";

// Konfigurasi relasi booster: endpoint backend sama polanya (GET/POST /booster/<id>/<jenis>, DELETE /booster/<jenis>/<id_relasi>)
export const RELASI = {
  mentor: {
    label: "Mentor",
    key: "id_mentor",
    rowId: "id_booster_mentor",
    optionsUrl: "/mentor?page=1&limit=999",
    optionId: "id_user",
    optionLabel: (item) => `${item.nama}${item.email ? ` (${item.email})` : ""}`,
    columns: [
      ["Nama", (row) => row.nama],
      ["Nickname", (row) => row.nickname || "-"],
      ["Email", (row) => row.email || "-"],
    ],
  },
  modul: {
    label: "Modul",
    key: "id_modul",
    rowId: "id_booster_modul",
    optionsUrl: "/modul",
    optionId: "id_modul",
    optionLabel: (item) => item.judul,
    columns: [
      ["Judul", (row) => row.judul],
      ["Deskripsi", (row) => row.deskripsi || "-"],
      ["Visibility", (row) => row.visibility || "-"],
    ],
  },
  tryout: {
    label: "Tryout",
    key: "id_tryout",
    rowId: "id_booster_tryout",
    optionsUrl: "/tryout/dropdown-list",
    optionId: "id_tryout",
    optionLabel: (item) => item.judul,
    note: "Hanya tryout khusus booster: tryout yang sudah dipakai kelas reguler akan ditolak.",
    columns: [
      ["Judul", (row) => row.judul],
      ["Jumlah Soal", (row) => row.jumlah_soal ?? "-"],
      ["Durasi (menit)", (row) => row.durasi ?? "-"],
      ["Akses", (row) =>
        row.access_start_at || row.access_end_at
          ? `${formatDate(row.access_start_at)} – ${formatDate(row.access_end_at)}`
          : "-"],
    ],
  },
};

const RelasiTab = ({ idBooster, jenis }) => {
  const cfg = RELASI[jenis];
  const [rows, setRows] = useState([]);
  const [options, setOptions] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isCurrentRequest = true;
    setIsLoading(true);
    Api.get(`/booster/${idBooster}/${jenis}`)
      .then((response) => isCurrentRequest && setRows(response.data?.data || []))
      .catch((requestError) => {
        console.error(`Gagal memuat ${jenis} booster:`, requestError);
        toast.error(getErrorMessage(requestError, `Gagal memuat ${cfg.label.toLowerCase()} booster.`));
      })
      .finally(() => isCurrentRequest && setIsLoading(false));
    return () => {
      isCurrentRequest = false;
    };
  }, [idBooster, jenis, refreshKey, cfg.label]);

  useEffect(() => {
    Api.get(cfg.optionsUrl)
      .then((response) => setOptions(response.data?.data || []))
      .catch((requestError) => console.error(`Gagal memuat pilihan ${jenis}:`, requestError));
  }, [cfg.optionsUrl, jenis]);

  const usedIds = new Set(rows.map((row) => String(row[cfg.key])));
  const availableOptions = options.filter((item) => !usedIds.has(String(item[cfg.optionId])));

  const handleAdd = async () => {
    if (!selectedId) return;
    setIsSaving(true);
    try {
      await Api.post(`/booster/${idBooster}/${jenis}`, { [cfg.key]: [Number(selectedId)] });
      toast.success(`${cfg.label} berhasil ditambahkan ke booster.`);
      setSelectedId("");
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      console.error(`Gagal menambahkan ${jenis}:`, requestError);
      toast.error(getErrorMessage(requestError, `Gagal menambahkan ${cfg.label.toLowerCase()}.`));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (row) => {
    const nama = row.nama || row.judul || cfg.label;
    ConfirmToast(`Keluarkan ${cfg.label.toLowerCase()} "${nama}" dari booster?`, async () => {
      try {
        await Api.delete(`/booster/${jenis}/${row[cfg.rowId]}`);
        toast.success(`${cfg.label} berhasil dikeluarkan.`);
        setRefreshKey((key) => key + 1);
      } catch (requestError) {
        console.error(`Gagal mengeluarkan ${jenis}:`, requestError);
        toast.error(getErrorMessage(requestError, `Gagal mengeluarkan ${cfg.label.toLowerCase()}.`));
      }
    });
  };

  return (
    <div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <select
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
          aria-label={`Pilih ${cfg.label.toLowerCase()}`}
          className="w-full rounded-lg border bg-white px-3 py-2 text-sm sm:w-96"
        >
          <option value="">Pilih {cfg.label.toLowerCase()}...</option>
          {availableOptions.map((item) => (
            <option key={item[cfg.optionId]} value={item[cfg.optionId]}>
              {cfg.optionLabel(item)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAdd}
          disabled={!selectedId || isSaving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
        >
          <AiOutlinePlus size={16} />
          {isSaving ? "Menyimpan..." : `Tambah ${cfg.label}`}
        </button>
      </div>
      {cfg.note && <p className="mb-3 text-xs text-amber-700">{cfg.note}</p>}

      {isLoading ? (
        <p className="py-8 text-center text-sm italic text-gray-500">Memuat...</p>
      ) : (
        <div className="max-h-[55vh] overflow-x-auto">
          <table className="min-w-full bg-white text-sm">
            <thead className="sticky top-0 border-b bg-gray-200">
              <tr className="text-left text-xs uppercase text-gray-700">
                <th className="px-3 py-2 text-center">No</th>
                {cfg.columns.map(([title]) => (
                  <th key={title} className="px-3 py-2">
                    {title}
                  </th>
                ))}
                <th className="px-3 py-2 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((row, index) => (
                  <tr key={row[cfg.rowId]} className="bg-gray-100 hover:bg-gray-200">
                    <td className="border px-3 py-2 text-center">{index + 1}</td>
                    {cfg.columns.map(([title, render]) => (
                      <td key={title} className="border px-3 py-2">
                        {render(row)}
                      </td>
                    ))}
                    <td className="border px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        className="text-red-600 hover:text-red-800"
                        title={`Keluarkan ${cfg.label.toLowerCase()}`}
                        aria-label={`Keluarkan ${cfg.label.toLowerCase()}`}
                      >
                        <BsTrash3 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={cfg.columns.length + 2} className="px-3 py-8 text-center text-gray-500">
                    Belum ada {cfg.label.toLowerCase()} pada booster ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default RelasiTab;
