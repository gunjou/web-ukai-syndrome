import React, { useState, useEffect, useCallback, useRef } from "react";
import debounce from "lodash/debounce";
import { FiEdit2, FiTrash2, FiPlus } from "react-icons/fi";
import { toast } from "../../../components/ui/Notify";

import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";
import TambahKelasForm from "../components/TambahKelasForm.jsx";
import EditKelasForm from "../components/EditKelasForm.jsx";
import KelasPesertaModal from "../components/KelasPesertaModal.jsx";
import KelasModulModal from "../components/KelasModulModal.jsx";
import KelasMentorModal from "../components/KelasMentorModal.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, Button, IconButton, DataTable, ModalShell, Badge, paketTone,
} from "../../../components/ui";

const DaftarKelas = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [kelasData, setKelasData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // --- STATE PAGINATION & META ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [limit, setLimit] = useState(20);

  const [showTambahModal, setShowTambahModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showListPesertaModal, setShowListPesertaModal] = useState(false);
  const [showListMentorModal, setShowListMentorModal] = useState(false);
  const [showListModulModal, setShowListModulModal] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [selectedNamaKelas, setSelectedNamaKelas] = useState(null);
  const [selectedData, setSelectedData] = useState(null);

  // 1. Fungsi Fetch Server-Side
  const fetchKelasData = useCallback(
    async (page = 1, search = "", currentLimit = 20) => {
      setIsLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        params.append("page", page);
        params.append("limit", currentLimit);

        if (search && search.trim() !== "") {
          params.append("search", search);
        }

        const response = await Api.get(`/paket-kelas?${params.toString()}`);
        const result = response.data;

        // Sesuai struktur JSON: result.data dan result.meta
        setKelasData(result.data || []);
        setTotalData(result.meta?.total || 0);
        setTotalPage(result.meta?.total_page || 1);
      } catch (error) {
        console.error("Gagal mengambil data kelas:", error);
        setError("Gagal memuat data paket kelas.");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // 2. Debounce Search
  const debouncedFetch = useRef(
    debounce((nextSearch, nextLimit) => {
      fetchKelasData(1, nextSearch, nextLimit);
    }, 500)
  ).current;

  // 3. Effect untuk memantau perubahan search dan limit
  useEffect(() => {
    setCurrentPage(1);
    debouncedFetch(searchTerm, limit);
    return () => debouncedFetch.cancel();
  }, [searchTerm, limit, debouncedFetch]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPage) {
      setCurrentPage(newPage);
      fetchKelasData(newPage, searchTerm, limit);
    }
  };

  const handleRefreshFetch = () =>
    fetchKelasData(currentPage, searchTerm, limit);

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const handleEditClick = (kelas) => {
    setSelectedId(kelas.id_paketkelas);
    setSelectedData(kelas);
    setShowEditModal(true);
  };

  const handleDelete = (id) => {
    ConfirmToast("Yakin ingin menghapus kelas ini?", async () => {
      await Api.delete(`/paket-kelas/${id}`);
      toast.success("Kelas berhasil dihapus.");
      fetchKelasData();
    });
  };

  const handleOpenListPesertaModal = (id, nama) => {
    setShowListPesertaModal(true);
    setSelectedId(id);
    setSelectedNamaKelas(nama);
  };

  const handleOpenListMentorModal = (id, nama) => {
    setShowListMentorModal(true);
    setSelectedId(id);
    setSelectedNamaKelas(nama);
  };

  const handleOpenListModulModal = (id, nama) => {
    setShowListModulModal(true);
    setSelectedId(id);
    setSelectedNamaKelas(nama);
  };

  // Tombol hitungan (Peserta/Mentor/Modul) → buka modal daftar
  const CountButton = ({ value, unit, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-line bg-white px-2.5 py-0.5 text-[12.5px] font-semibold text-fg transition-colors hover:border-accent hover:bg-accent-50"
    >
      <span className="tabular-nums">{value}</span>
      <span className="font-medium text-fg-muted">{unit}</span>
    </button>
  );

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + (i + 1) },
    { key: "nama_kelas", header: "Nama Kelas", className: "font-semibold capitalize" },
    { key: "wali_kelas", header: "Wali Kelas", className: "capitalize", render: (k) => k.wali_kelas || "-" },
    { key: "nama_paket", header: "Paket", render: (k) => (k.nama_paket ? <Badge tone={paketTone(k.nama_paket)}>{k.nama_paket}</Badge> : "-") },
    { key: "nama_batch", header: "Batch", nowrap: true },
    { key: "deskripsi", header: "Deskripsi", muted: true, className: "max-w-[260px] capitalize", render: (k) => k.deskripsi || "-" },
    {
      key: "total_peserta",
      header: "Peserta",
      render: (k) => <CountButton value={k.total_peserta} unit="peserta" onClick={() => handleOpenListPesertaModal(k.id_paketkelas, k.nama_kelas)} />,
    },
    {
      key: "total_mentor",
      header: "Mentor",
      render: (k) => <CountButton value={k.total_mentor} unit="mentor" onClick={() => handleOpenListMentorModal(k.id_paketkelas, k.nama_kelas)} />,
    },
    {
      key: "total_modul",
      header: "Modul",
      render: (k) => <CountButton value={k.total_modul} unit="modul" onClick={() => handleOpenListModulModal(k.id_paketkelas, k.nama_kelas)} />,
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (k) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Edit data" onClick={() => handleEditClick(k)}>
            <FiEdit2 />
          </IconButton>
          <IconButton label="Hapus data" tone="danger" onClick={() => handleDelete(k.id_paketkelas)}>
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
        title="Kelas"
        meta={`${totalData.toLocaleString("id-ID")} kelas`}
        actions={
          <Button icon={<FiPlus />} onClick={() => setShowTambahModal(true)}>
            Tambah Kelas
          </Button>
        }
      />
      <PageSheet>
        <Card fill>
          <Toolbar>
            <SearchInput
              value={searchTerm}
              onChange={handleSearchChange}
              onClear={() => setSearchTerm("")}
              placeholder="Cari kelas, paket, batch..."
              aria-label="Cari kelas"
              className="w-full sm:w-80"
            />
          </Toolbar>
          <DataTable
            columns={columns}
            rows={kelasData}
            rowKey={(k, i) => k.id_paketkelas || i}
            loading={isLoading}
            error={error}
            empty={{ title: "Tidak ada kelas", description: searchTerm ? "Coba kata kunci lain." : "Klik Tambah Kelas untuk membuat kelas baru." }}
            minWidth={1080}
            pagination={{
              page: currentPage,
              totalPages: totalPage,
              total: totalData,
              limit,
              limits: [5, 10, 20, 50],
              unit: "kelas",
              onPageChange: handlePageChange,
              onLimitChange: (n) => setLimit(Number(n)),
            }}
          />
        </Card>
      </PageSheet>

      {showTambahModal && (
        <ModalShell size="lg" onClose={() => setShowTambahModal(false)}>
          <TambahKelasForm setShowModal={setShowTambahModal} fetchKelas={fetchKelasData} />
        </ModalShell>
      )}

      {showEditModal && selectedData && (
        <ModalShell size="lg" onClose={() => setShowEditModal(false)}>
          <EditKelasForm setShowModal={setShowEditModal} fetchKelas={fetchKelasData} selectedId={selectedId} initialData={selectedData} />
        </ModalShell>
      )}

      {showListPesertaModal && (
        <ModalShell size="xl" onClose={() => setShowListPesertaModal(false)}>
          <KelasPesertaModal
            idTarget={selectedId}
            namaTarget={selectedNamaKelas}
            onClose={() => setShowListPesertaModal(false)}
            onRefresh={() => handleRefreshFetch()}
          />
        </ModalShell>
      )}

      {showListMentorModal && (
        <ModalShell size="xl" onClose={() => setShowListMentorModal(false)}>
          <KelasMentorModal
            idTarget={selectedId}
            namaTarget={selectedNamaKelas}
            onClose={() => setShowListMentorModal(false)}
            onRefresh={() => handleRefreshFetch()}
          />
        </ModalShell>
      )}

      {showListModulModal && (
        <ModalShell size="xl" onClose={() => setShowListModulModal(false)}>
          <KelasModulModal
            idTarget={selectedId}
            namaTarget={selectedNamaKelas}
            onClose={() => setShowListModulModal(false)}
            onRefresh={() => handleRefreshFetch()}
          />
        </ModalShell>
      )}
    </AdminPage>
  );
};

export default DaftarKelas;
