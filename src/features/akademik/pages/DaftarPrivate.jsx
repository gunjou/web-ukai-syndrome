import React, { useState, useEffect, useCallback, useRef } from "react";
import debounce from "lodash/debounce";
import { FiEdit2, FiTrash2, FiPlus, FiFileText } from "react-icons/fi";
import { toast } from "../../../components/ui/Notify";

import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";

import TambahPrivateForm from "../components/TambahPrivateForm.jsx";
import PrivateMateriModal from "../components/PrivateMateriModal.jsx";
import EditPrivateForm from "../components/EditPrivateForm.jsx";
import { AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, Button, IconButton, DataTable, ModalShell } from "../../../components/ui";

const DaftarPrivate = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [privateData, setPrivateData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // --- STATE PAGINATION & META ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [limit, setLimit] = useState(20);

  // --- MODAL STATES (DUMMY) ---
  const [showTambahModal, setShowTambahModal] = useState(false);
  const [showMateriModal, setShowMateriModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedNama, setSelectedNama] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedData, setSelectedData] = useState(null);

  // 1. Fungsi Fetch Server-Side
  const fetchPrivateData = useCallback(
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

        const response = await Api.get(`/kelas-private?${params.toString()}`);
        const result = response.data;

        setPrivateData(result.data || []);
        setTotalData(result.meta?.total || 0);
        setTotalPage(result.meta?.total_page || 1);
      } catch (error) {
        console.error("Gagal mengambil data kelas private:", error);
        setError("Gagal memuat data kelas private.");
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // 2. Debounce Search
  const debouncedFetch = useRef(
    debounce((nextSearch, nextLimit) => {
      fetchPrivateData(1, nextSearch, nextLimit);
    }, 500),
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
      fetchPrivateData(newPage, searchTerm, limit);
    }
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const handleRefreshFetch = () => {
    fetchPrivateData(currentPage, searchTerm, limit);
  };

  // --- ACTIONS (DUMMY) ---
  const handleEditClick = (data) => {
    setSelectedData(data);
    setShowEditModal(true);
  };

  const handleDelete = (id) => {
    // Memanggil ConfirmToast untuk konfirmasi
    ConfirmToast("Yakin ingin menghapus kelas private ini?", async () => {
      try {
        // Melakukan request ke endpoint /kelas-private/{id} dengan method DELETE
        await Api.delete(`/kelas-private/${id}`);

        // Menampilkan notifikasi sukses
        toast.success("Kelas Private berhasil dihapus.");

        // Refresh data tabel tanpa memindahkan halaman (menggunakan fungsi refresh yang sudah dibuat)
        handleRefreshFetch();
      } catch (error) {
        // Menangani error jika ada (misal: data masih terhubung dengan relasi lain)
        const msg =
          error.response?.data?.message || "Gagal menghapus kelas private.";
        toast.error(msg);
        console.error("Delete error:", error);
      }
    });
  };

  const handleOpenDetail = (item) => {
    setSelectedId(item.id_mentorship);
    setSelectedNama(item.nama_mentorship);
    setShowMateriModal(true);
  };

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + (i + 1) },
    { key: "nama_mentorship", header: "Nama Mentorship", className: "font-semibold" },
    { key: "nama_mentor", header: "Mentor", className: "capitalize" },
    {
      key: "nama_peserta",
      header: "Peserta",
      primary: false,
      render: (item) => (
        <div className="leading-tight">
          <p className="font-medium capitalize text-fg">{item.nama_peserta}</p>
          <p className="mt-0.5 text-xs lowercase text-fg-subtle">{item.email_peserta}</p>
        </div>
      ),
    },
    {
      key: "total_materi",
      header: "Materi",
      render: (item) => (
        <button
          type="button"
          onClick={() => handleOpenDetail(item)}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-fg transition-colors hover:border-accent hover:bg-accent-50"
        >
          <FiFileText size={13} className="text-fg-subtle" />
          <span className="tabular-nums">{item.total_materi}</span> materi
        </button>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (item) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Edit data" onClick={() => handleEditClick(item)}>
            <FiEdit2 />
          </IconButton>
          <IconButton label="Hapus data" tone="danger" onClick={() => handleDelete(item.id_mentorship)}>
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
        title="Kelas Private"
        meta={`${totalData.toLocaleString("id-ID")} kelas private`}
        actions={
          <Button icon={<FiPlus />} onClick={() => setShowTambahModal(true)}>
            Tambah Private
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
              placeholder="Cari mentor, peserta, atau mentorship..."
              aria-label="Cari kelas private"
              className="w-full sm:w-96"
            />
          </Toolbar>
          <DataTable
            columns={columns}
            rows={privateData}
            rowKey={(item, i) => item.id_mentorship || i}
            loading={isLoading}
            error={error}
            empty={{ title: "Tidak ada kelas private", description: searchTerm ? "Coba kata kunci lain." : "Klik Tambah Private untuk membuat kelas private." }}
            minWidth={860}
            pagination={{
              page: currentPage,
              totalPages: totalPage,
              total: totalData,
              limit,
              limits: [10, 20, 50],
              unit: "kelas",
              onPageChange: handlePageChange,
              onLimitChange: (n) => setLimit(Number(n)),
            }}
          />
        </Card>
      </PageSheet>

      {showTambahModal && (
        <ModalShell onClose={() => setShowTambahModal(false)}>
          <TambahPrivateForm setShowModal={setShowTambahModal} fetchPrivateData={() => fetchPrivateData(currentPage, searchTerm, limit)} />
        </ModalShell>
      )}

      {showMateriModal && (
        <ModalShell size="xl" onClose={() => setShowMateriModal(false)}>
          <PrivateMateriModal idTarget={selectedId} namaTarget={selectedNama} onRefresh={handleRefreshFetch} />
        </ModalShell>
      )}

      {showEditModal && selectedData && (
        <ModalShell onClose={() => setShowEditModal(false)}>
          <EditPrivateForm
            initialData={selectedData}
            setShowModal={setShowEditModal}
            fetchPrivateData={handleRefreshFetch} // Menggunakan fungsi refresh yang sudah dibuat
          />
        </ModalShell>
      )}
    </AdminPage>
  );
};

export default DaftarPrivate;
