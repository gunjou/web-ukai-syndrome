import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiEye, FiRefreshCw, FiEdit2, FiTrash2, FiPlus, FiUploadCloud, FiUsers } from "react-icons/fi";
import { toast } from "../../../components/ui/Notify";
import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";
import ImportKelompokModal from "../../akademik/components/ImportKelompokModal.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import BoosterFormModal from "../components/BoosterFormModal.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, FilterSelect, Button, IconButton, DataTable, Alert,
} from "../../../components/ui";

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

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + i + 1 },
    { key: "nama_booster", header: "Nama Booster", className: "font-semibold" },
    { key: "nama_batch", header: "Batch", nowrap: true, render: (b) => b.nama_batch || "-" },
    { key: "deskripsi", header: "Deskripsi", muted: true, className: "max-w-[320px]", render: (b) => b.deskripsi || "-" },
    {
      key: "jumlah_peserta",
      header: "Peserta",
      render: (b) => (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-fg">
          <FiUsers size={13} className="text-fg-subtle" />
          <span className="tabular-nums">{b.jumlah_peserta ?? 0}</span> peserta
        </span>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (booster) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Detail booster" onClick={() => navigate(`/booster/${booster.id_booster}`)}>
            <FiEye />
          </IconButton>
          <IconButton label="Edit booster" onClick={() => setFormBooster(booster)}>
            <FiEdit2 />
          </IconButton>
          <IconButton label="Hapus booster" tone="danger" onClick={() => handleDelete(booster)}>
            <FiTrash2 />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <AdminPage>
      <Header />
      <PageHero
        loading={isLoading}
        crumb="Akademik"
        title="Booster"
        meta={`${totalData.toLocaleString("id-ID")} booster`}
        actions={
          <>
            <Button variant="secondary" icon={<FiUploadCloud />} onClick={() => setShowImportModal(true)}>
              Import Peserta
            </Button>
            <Button icon={<FiPlus />} onClick={() => setFormBooster({})}>
              Tambah Booster
            </Button>
          </>
        }
      />
      <PageSheet>
        <Card fill>
          <Toolbar
            actions={
              <Button size="sm" variant="ghost" icon={<FiRefreshCw className={isLoading ? "animate-spin" : ""} />} onClick={refresh} disabled={isLoading}>
                Refresh
              </Button>
            }
          >
            <SearchInput
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onClear={() => setSearchInput("")}
              placeholder="Cari booster atau batch..."
              aria-label="Cari nama booster atau batch"
              className="w-full sm:w-80"
            />
            <FilterSelect
              label="Batch"
              value={selectedBatchId}
              onChange={(event) => {
                setSelectedBatchId(event.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter berdasarkan batch"
              className="w-full sm:w-auto sm:max-w-[260px]"
            >
              <option value="">Semua</option>
              {batchData.map((batch) => (
                <option key={batch.id_batch} value={batch.id_batch}>
                  {batch.nama_batch}
                </option>
              ))}
            </FilterSelect>
          </Toolbar>
          {error && !isLoading ? (
            <div className="flex flex-col items-start gap-3 p-4">
              <Alert tone="danger" title={error} className="w-full" />
              <Button variant="secondary" icon={<FiRefreshCw />} onClick={refresh}>
                Coba lagi
              </Button>
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={boosterData}
              rowKey={(b, i) => b.id_booster || i}
              loading={isLoading}
              empty={{ title: "Tidak ada booster yang sesuai", description: "Coba ubah kata kunci atau filter batch." }}
              minWidth={900}
              pagination={{
                page: currentPage,
                totalPages: totalPage,
                total: totalData,
                limit,
                limits: [5, 10, 20, 50],
                unit: "booster",
                onPageChange: (p) => setCurrentPage(p),
                onLimitChange: (n) => {
                  setLimit(Number(n));
                  setCurrentPage(1);
                },
              }}
            />
          )}
        </Card>
      </PageSheet>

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
    </AdminPage>
  );
};

export default DaftarBooster;
