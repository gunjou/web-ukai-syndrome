import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "../../../components/ui/Notify";
import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";
import AnggotaPanel from "../components/AnggotaPanel.jsx";
import KelompokTab from "../components/KelompokTab.jsx";
import RelasiTab from "../components/RelasiTab.jsx";
import { getErrorMessage } from "../boosterShared";
import { FiArrowLeft } from "react-icons/fi";
import { AdminPage, PageHero, PageSheet, Card, Tabs, TableSkeleton, EmptyState } from "../../../components/ui";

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
    <AdminPage>
      <Header />
      <PageHero
        loading={isLoading}
        crumb={
          <Link to="/booster" className="inline-flex items-center gap-1 hover:text-white">
            <FiArrowLeft size={13} /> Booster
          </Link>
        }
        title={isLoading ? "Memuat…" : booster?.nama_booster || "Booster tidak ditemukan"}
        meta={booster ? `${booster.nama_batch} · ${booster.jumlah_peserta ?? 0} peserta${booster.deskripsi ? ` · ${booster.deskripsi}` : ""}` : null}
      />
      <PageSheet>
        <Card fill>
          {isLoading ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <TableSkeleton columns={5} rows={8} fill />
            </div>
          ) : notFound || !booster ? (
            <EmptyState
              title="Booster tidak ditemukan"
              description="Mungkin sudah dihapus."
              action={
                <Link to="/booster" className="text-sm font-semibold text-fg underline decoration-accent decoration-2 underline-offset-4">
                  Kembali ke daftar booster
                </Link>
              }
            />
          ) : (
            <>
              <Tabs value={activeTab} onChange={setActiveTab} tabs={TABS.map(([value, label]) => ({ value, label }))} />
              <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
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
        </Card>
      </PageSheet>
    </AdminPage>
  );
};

export default DetailBooster;
