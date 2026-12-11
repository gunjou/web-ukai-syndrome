import React, { useState, useEffect, useCallback, useRef } from "react";
import debounce from "lodash/debounce";
import { toast } from "../../../components/ui/Notify";
import { FiEdit2, FiTrash2, FiPlus } from "react-icons/fi";

import Api from "../../../services/Api.jsx";
import Header from "../../../components/layout/Header.jsx";
import TambahMentorForm from "../components/TambahMentorForm.jsx";
import EditMentorForm from "../components/EditMentorForm.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import ListKelasModal from "../../akademik/components/ListKelasModal.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, Button, IconButton,
  DataTable, ModalShell,
} from "../../../components/ui";

const DaftarMentor = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [userData, setUserData] = useState([]);
  const [fetchingData, setFetchingData] = useState(true);
  const [error, setError] = useState("");

  // State Pagination & Meta
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [limit, setLimit] = useState(20);

  const [showModal, setShowModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [showListKelasModal, setShowListKelasModal] = useState(false);

  // 1. Fungsi Fetch Server-Side
  const fetchMentorData = useCallback(
    async (page = 1, search = "", currentLimit = 20) => {
      setFetchingData(true);
      setError("");
      try {
        const params = new URLSearchParams();
        params.append("page", page);
        params.append("limit", currentLimit);

        if (search && search.trim() !== "") {
          params.append("search", search);
        }

        const response = await Api.get(`/mentor?${params.toString()}`);
        const result = response.data;

        setUserData(result.data || []);
        setTotalData(result.meta?.total || 0);
        setTotalPage(result.meta?.total_page || 1);
      } catch (error) {
        console.error("Gagal mengambil data:", error);
        setError("Gagal memuat data mentor.");
      } finally {
        setFetchingData(false);
      }
    },
    [],
  );

  // 2. Debounce Search
  const debouncedFetch = useRef(
    debounce((nextSearch, nextLimit) => {
      fetchMentorData(1, nextSearch, nextLimit);
    }, 500),
  ).current;

  // 3. Trigger Fetch saat Search atau Limit berubah
  useEffect(() => {
    setCurrentPage(1);
    debouncedFetch(searchTerm, limit);
    return () => debouncedFetch.cancel();
  }, [searchTerm, limit, debouncedFetch]);

  // Handle Page Change
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPage) {
      setCurrentPage(newPage);
      fetchMentorData(newPage, searchTerm, limit);
    }
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const handleRefreshFetch = async () => fetchMentorData();

  // console.log(userData);

  // contoh dipanggil dari tabel
  const handleEditClick = (mentor) => {
    setSelectedMentor(mentor);
    setEditModal(true);
  };

  const handleDelete = (id) => {
    ConfirmToast("Yakin ingin menghapus mentor ini?", async () => {
      await Api.delete(`/mentor/${id}`);
      toast.success("Mentor berhasil dihapus.");
      fetchMentorData();
    });
  };

  // Warna jumlah kelas: makin banyak makin pekat (dulu biru bertingkat)
  const getBadgeColor = (total) => {
    if (total < 1) return "bg-surface text-fg-subtle border-line";
    if (total <= 10) return "bg-info-50 text-[#005ba6] border-[#cfe3fb]";
    return "bg-info text-white border-info";
  };

  const handleOpenListKelasModal = (id) => {
    setSelectedId(id);
    setShowListKelasModal(true);
  };

  // Kolom tabel (standar DataTable)
  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + (i + 1) },
    { key: "nama", header: "Nama Lengkap", nowrap: true, className: "font-semibold capitalize" },
    { key: "nickname", header: "Nama Panggilan", className: "capitalize" },
    { key: "email", header: "Email", muted: true },
    { key: "no_hp", header: "No HP", nowrap: true, className: "tabular-nums", render: (u) => u.no_hp || "-" },
    {
      key: "total_kelas",
      header: "List Kelas",
      align: "center",
      render: (u) => (
        <button
          onClick={() => handleOpenListKelasModal(u.id_user)}
          title="Lihat daftar kelas"
          className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums transition hover:border-accent hover:bg-accent hover:text-ink ${getBadgeColor(
            u.total_kelas,
          )}`}
        >
          {u.total_kelas} Kelas
        </button>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (u) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Edit data" onClick={() => handleEditClick(u)}>
            <FiEdit2 />
          </IconButton>
          <IconButton label="Hapus data" tone="danger" onClick={() => handleDelete(u.id_user)}>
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
        loading={fetchingData}
        crumb="Pengguna"
        title="Mentor"
        meta={`${totalData.toLocaleString("id-ID")} mentor terdaftar`}
        actions={
          <Button icon={<FiPlus />} onClick={() => setShowModal(true)}>
            Tambah Mentor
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
              placeholder="Cari nama atau email mentor..."
              aria-label="Cari mentor"
              className="w-full sm:w-80"
            />
          </Toolbar>

          <DataTable
            columns={columns}
            rows={userData}
            rowKey={(u, i) => u.id_user || i}
            loading={fetchingData}
            error={error}
            empty={{ title: "Tidak ada mentor", description: "Coba ubah kata kunci pencarian." }}
            minWidth={860}
            pagination={{
              page: currentPage,
              totalPages: totalPage,
              total: totalData,
              limit,
              limits: [10, 20, 50],
              unit: "mentor",
              onPageChange: handlePageChange,
              onLimitChange: setLimit,
            }}
          />
        </Card>
      </PageSheet>

      {showModal && (
        <ModalShell size="lg" onClose={() => setShowModal(false)}>
          <TambahMentorForm
            showModal={showModal}
            fetchMentorData={fetchMentorData}
            onSuccess={() => {
              fetchMentorData(); // refresh data mentor
            }}
          />
        </ModalShell>
      )}
      {editModal && (
        <ModalShell size="lg" onClose={() => setEditModal(false)}>
          <EditMentorForm
            showModal={editModal}
            initialData={selectedMentor}
            fetchMentorData={fetchMentorData}
            onSuccess={() => {
              fetchMentorData(); // refresh data mentor
              setEditModal(false); // tutup modal
            }}
          />
        </ModalShell>
      )}
      {/* Modal List Kelas */}
      {showListKelasModal && (
        <ModalShell size="xl" onClose={() => setShowListKelasModal(false)}>
          <ListKelasModal
            mode="mentor"
            idTarget={selectedId}
            title="Daftar Kelas Mentor"
            onClose={() => setShowListKelasModal(false)}
            onRefresh={() => handleRefreshFetch()}
          />
        </ModalShell>
      )}
    </AdminPage>
  );
};

export default DaftarMentor;
