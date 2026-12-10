import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AiOutlinePlus, AiOutlineUpload } from "react-icons/ai";
import { FiEye, FiRefreshCw } from "react-icons/fi";
import { BsTrash3 } from "react-icons/bs";
import { LuPencil } from "react-icons/lu";
import { toast } from "react-toastify";
import Header from "../../components/admin/Header.jsx";
import Api from "../../utils/Api.jsx";
import ImportKelompokModal from "./modal/ImportKelompokModal.jsx";
import { ConfirmToast } from "./modal/ConfirmToast.jsx";
import BoosterFormModal from "./booster/BoosterFormModal.jsx";

const DaftarBooster = () => {
  const navigate = useNavigate();
  const [boosterData, setBoosterData] = useState([]);
  const [batchData, setBatchData] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalData, setTotalData] = useState(0);
  const [totalPage, setTotalPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showImportModal, setShowImportModal] = useState(false);
  // null = tertutup, {} = tambah, {id_booster,...} = edit
  const [formBooster, setFormBooster] = useState(null);

  const refresh = () => setRefreshKey((key) => key + 1);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(timeoutId);
  }, [searchInput]);

  useEffect(() => {
    Api.get("/batch")
      .then((response) => setBatchData(response.data?.data || []))
      .catch((requestError) =>
        console.error("Gagal mengambil data batch:", requestError)
      );
  }, []);

  useEffect(() => {
    let isCurrentRequest = true;
    const fetchBooster = async () => {
      setIsLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(limit),
        });
        if (searchTerm) params.set("search", searchTerm);
        if (selectedBatchId) params.set("id_batch", selectedBatchId);

        const response = await Api.get(`/booster?${params.toString()}`);
        if (!isCurrentRequest) return;
        const meta = response.data?.meta || {};
        setBoosterData(response.data?.data || []);
        setTotalData(Number(meta.total) || 0);
        setTotalPage(Math.max(Number(meta.total_page) || 1, 1));
      } catch (requestError) {
        if (!isCurrentRequest) return;
        console.error("Gagal mengambil data booster:", requestError);
        setError("Gagal memuat data booster. Silakan coba lagi.");
      } finally {
        if (isCurrentRequest) setIsLoading(false);
      }
    };
    fetchBooster();
    return () => {
      isCurrentRequest = false;
    };
  }, [currentPage, limit, searchTerm, selectedBatchId, refreshKey]);

  const handleDelete = (booster) => {
    ConfirmToast(
      `Hapus booster "${booster.nama_booster}" beserta seluruh peserta, kelompok, mentor, modul, dan tryout-nya?`,
      async () => {
        try {
          await Api.delete(`/booster/${booster.id_booster}`);
          toast.success("Booster berhasil dihapus.");
          refresh();
        } catch (requestError) {
          console.error("Gagal menghapus booster:", requestError);
          toast.error(
            requestError.response?.data?.message ||
              "Gagal menghapus booster. Silakan coba lagi."
          );
        }
      }
    );
  };

  return (
    <div className="user min-h-screen relative bg-gradient-to-r from-[#a11d1d] to-[#531d1d] px-4">
      <Header />
      <main className="relative mx-4 mt-8 rounded-[30px] bg-white pb-6 shadow-md">
        <div className="flex flex-col items-center justify-between gap-4 px-6 py-4 md:flex-row">
          <div className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari booster atau batch..."
              aria-label="Cari nama booster atau batch"
              className="w-full rounded-lg border px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500 sm:w-64"
            />
            <select
              value={selectedBatchId}
              onChange={(event) => {
                setSelectedBatchId(event.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter berdasarkan batch"
              className="rounded-lg border bg-white px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="">Semua batch</option>
              {batchData.map((batch) => (
                <option key={batch.id_batch} value={batch.id_batch}>
                  {batch.nama_batch}
                </option>
              ))}
            </select>
          </div>
          <h1 className="text-xl font-bold text-center">Daftar Booster</h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refresh}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
              title="Refresh"
            >
              <FiRefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setFormBooster({})}
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
            >
              <AiOutlinePlus size={18} />
              Tambah Booster
            </button>
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-yellow-500 px-4 py-2 text-sm font-semibold text-white hover:bg-yellow-600"
            >
              <AiOutlineUpload size={18} />
              Import Peserta
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center space-y-2 py-12">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-yellow-500 border-t-transparent" />
            <p className="text-sm italic text-gray-500">Memuat data...</p>
          </div>
        ) : error ? (
          <div className="py-10 text-center text-red-600" role="alert">
            <p>{error}</p>
            <button
              onClick={refresh}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Coba lagi
            </button>
          </div>
        ) : (
          <>
            <div className="max-h-[66vh] overflow-x-auto">
              <table className="min-w-full bg-white">
                <thead className="sticky top-0 z-10 border-b bg-gray-200">
                  <tr className="text-left text-xs uppercase text-gray-700">
                    <th className="px-3 py-3 text-center">No</th>
                    <th className="px-4 py-3">Nama Booster</th>
                    <th className="px-4 py-3">Nama Batch</th>
                    <th className="px-4 py-3">Deskripsi</th>
                    <th className="px-4 py-3 text-center">Jumlah Peserta</th>
                    <th className="px-4 py-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {boosterData.length > 0 ? (
                    boosterData.map((booster, index) => (
                      <tr key={booster.id_booster} className="bg-gray-100 hover:bg-gray-200">
                        <td className="border px-3 py-3 text-center">
                          {(currentPage - 1) * limit + index + 1}
                        </td>
                        <td className="border px-4 py-3 font-medium">{booster.nama_booster}</td>
                        <td className="border px-4 py-3">{booster.nama_batch || "-"}</td>
                        <td className="border px-4 py-3 text-sm text-gray-600">
                          {booster.deskripsi || "-"}
                        </td>
                        <td className="border px-4 py-3 text-center">{booster.jumlah_peserta ?? 0}</td>
                        <td className="border px-4 py-3">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => navigate(`/booster/${booster.id_booster}`)}
                              className="text-blue-600 hover:text-blue-800"
                              title="Detail booster"
                              aria-label="Detail booster"
                            >
                              <FiEye size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormBooster(booster)}
                              className="text-yellow-600 hover:text-yellow-800"
                              title="Edit booster"
                              aria-label="Edit booster"
                            >
                              <LuPencil size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(booster)}
                              className="text-red-600 hover:text-red-800"
                              title="Hapus booster"
                              aria-label="Hapus booster"
                            >
                              <BsTrash3 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-500">
                        Tidak ada booster yang sesuai.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-center justify-between gap-4 px-6 pt-4 sm:flex-row">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 rounded-lg border bg-gray-50 px-2 py-1 text-xs">
                  <span className="font-bold text-gray-500">LIMIT:</span>
                  <select
                    value={limit}
                    onChange={(event) => {
                      setLimit(Number(event.target.value));
                      setCurrentPage(1);
                    }}
                    className="cursor-pointer bg-transparent font-bold text-blue-600 focus:outline-none"
                  >
                    {[5, 10, 20, 50].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-xs font-semibold text-gray-500">
                  Total: <span className="text-blue-600">{totalData}</span> booster | Halaman{" "}
                  <span className="text-blue-600">{currentPage}</span> dari {totalPage}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((page) => page - 1)}
                  className="rounded-lg border px-3 py-1 text-xs font-bold text-blue-600 enabled:hover:bg-blue-50 disabled:bg-gray-100 disabled:text-gray-400"
                >
                  Sebelumnya
                </button>
                <button
                  disabled={currentPage >= totalPage}
                  onClick={() => setCurrentPage((page) => page + 1)}
                  className="rounded-lg border px-3 py-1 text-xs font-bold text-blue-600 enabled:hover:bg-blue-50 disabled:bg-gray-100 disabled:text-gray-400"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {formBooster && (
        <BoosterFormModal
          booster={formBooster}
          batchData={batchData}
          onClose={() => setFormBooster(null)}
          onSuccess={() => {
            setFormBooster(null);
            refresh();
          }}
        />
      )}

      {showImportModal && (
        <ImportKelompokModal
          resource="booster"
          title="Import Peserta Booster"
          columnHint="Kolom wajib: nama_booster dan email. nama_kelompok opsional (kelompok booster)."
          batchData={batchData}
          onClose={() => setShowImportModal(false)}
          onSuccess={() => {
            setShowImportModal(false);
            refresh();
          }}
        />
      )}
    </div>
  );
};

export default DaftarBooster;
