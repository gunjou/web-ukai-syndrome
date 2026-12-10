import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Header from "../../../components/admin/Header.jsx";
import Api from "../../../utils/Api.jsx";
import AnggotaPanel from "./AnggotaPanel.jsx";
import KelompokTab from "./KelompokTab.jsx";
import RelasiTab from "./RelasiTab.jsx";
import { getErrorMessage } from "./boosterShared";

const TABS = [
  ["peserta", "Peserta"],
  ["kelompok", "Kelompok"],
  ["mentor", "Mentor"],
  ["modul", "Modul"],
  ["tryout", "Tryout"],
];

const DetailBooster = () => {
  const { idBooster } = useParams();
  const [booster, setBooster] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState("peserta");

  // Detail booster sekaligus daftar pesertanya (GET /booster/<id>)
  const loadBooster = useCallback(async () => {
    try {
      const response = await Api.get(`/booster/${idBooster}`);
      setBooster(response.data?.data || null);
    } catch (requestError) {
      console.error("Gagal memuat booster:", requestError);
      if (requestError.response?.status === 404) setNotFound(true);
      else toast.error(getErrorMessage(requestError, "Gagal memuat booster."));
    } finally {
      setIsLoading(false);
    }
  }, [idBooster]);

  useEffect(() => {
    loadBooster();
  }, [loadBooster]);

  return (
    <div className="user min-h-screen relative bg-gradient-to-r from-[#a11d1d] to-[#531d1d] px-4">
      <Header />
      <main className="relative mx-4 mt-8 rounded-[30px] bg-white px-6 pb-6 pt-4 shadow-md">
        <Link to="/booster" className="text-sm font-semibold text-blue-600 hover:underline">
          ← Kembali ke daftar booster
        </Link>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center space-y-2 py-12">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-yellow-500 border-t-transparent" />
            <p className="text-sm italic text-gray-500">Memuat data...</p>
          </div>
        ) : notFound || !booster ? (
          <p className="py-12 text-center text-gray-500">Booster tidak ditemukan.</p>
        ) : (
          <>
            <div className="mb-4 mt-2">
              <h1 className="text-xl font-bold">{booster.nama_booster}</h1>
              <p className="text-sm text-gray-600">
                {booster.nama_batch} · {booster.jumlah_peserta ?? 0} peserta
              </p>
              {booster.deskripsi && <p className="mt-1 text-sm text-gray-500">{booster.deskripsi}</p>}
            </div>

            <div role="tablist" className="mb-4 flex flex-wrap gap-1 border-b">
              {TABS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === key}
                  onClick={() => setActiveTab(key)}
                  className={`-mb-px rounded-t-lg border px-4 py-2 text-sm font-semibold ${
                    activeTab === key
                      ? "border-gray-300 border-b-white bg-white text-red-700"
                      : "border-transparent text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div role="tabpanel">
              {activeTab === "peserta" && (
                <AnggotaPanel
                  label="booster ini"
                  rows={booster.peserta || []}
                  rowIdKey="id_booster_peserta"
                  showKelas
                  tersediaUrl={`/booster/${idBooster}/peserta-tersedia`}
                  assignUrl={`/booster/${idBooster}/peserta`}
                  deleteUrl={(row) => `/booster/peserta/${row.id_booster_peserta}`}
                  pindahKey="nama_booster_saat_ini"
                  pindahLabel="Booster saat ini"
                  onChanged={loadBooster}
                />
              )}
              {activeTab === "kelompok" && <KelompokTab idBooster={idBooster} />}
              {["mentor", "modul", "tryout"].includes(activeTab) && (
                <RelasiTab key={activeTab} idBooster={idBooster} jenis={activeTab} />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default DetailBooster;
