import React, { useState, useEffect, useRef, useCallback } from "react";
import debounce from "lodash/debounce";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import { toast } from "../../../components/ui/Notify";

import Api from "../../../services/Api.jsx";
import Header from "../../../components/layout/Header.jsx";
import TambahPesertaForm from "../components/TambahPesertaForm.jsx";
import UploadPesertaBulk from "../components/UploadPesertaBulk.jsx";
import EditPesertaForm from "../components/EditPesertaForm.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, SegmentedControl, IconButton,
  DataTable, Badge, paketTone, ModalShell,
} from "../../../components/ui";

const DaftarAkunPublik = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [userData, setUserData] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState("single"); // tab aktif

  // --- STATE BARU UNTUK SERVER-SIDE ---
  const [isLoading, setIsLoading] = useState(true); // render pertama = sedang memuat
  const [error, setError] = useState("");
  const [batchFilter, setBatchFilter] = useState("publik"); // Default ke Alumni (nonaktif)

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [limit, setLimit] = useState(20);

  // state untuk sort
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  // 2. Fungsi Fetch Utama
  const fetchUsers = useCallback(
    async (
      page = 1,
      search = "",
      currentLimit = 20,
      currentFilter = "publik",
    ) => {
      setIsLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        params.append("page", page);
        params.append("limit", currentLimit);

        if (currentFilter) {
          params.append("batch_filter", currentFilter);
        }

        if (search && search.trim() !== "") {
          params.append("search", search);
        }

        const response = await Api.get(`/peserta/aktif?${params.toString()}`);
        const result = response.data;

        setUserData(result.data || []);
        setTotalData(result.meta?.total || 0);
        setTotalPage(result.meta?.total_page || 1);
      } catch (err) {
        setError("Gagal mengambil data.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // 3. Debounce
  const debouncedFetch = useRef(
    debounce((nextSearch, nextFilter, nextLimit) => {
      fetchUsers(1, nextSearch, nextLimit, nextFilter);
    }, 500),
  ).current;

  // Trigger Fetch saat state berubah
  useEffect(() => {
    setCurrentPage(1);
    debouncedFetch(searchTerm, batchFilter, limit);
    return () => debouncedFetch.cancel();
  }, [searchTerm, batchFilter, limit, debouncedFetch]);

  // Handle Ganti Halaman
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPage) {
      setCurrentPage(newPage);
      fetchUsers(newPage, searchTerm, limit, batchFilter);
    }
  };

  // fungsi handle sort
  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        // toggle asc <-> desc
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  // Search sudah ditangani server (nama/email/kelas/kelompok)
  const filteredData = userData;

  // apply sort ke filteredData
  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortConfig.key) return 0;
    const valA = a[sortConfig.key] || "";
    const valB = b[sortConfig.key] || "";
    return sortConfig.direction === "asc"
      ? valA.localeCompare(valB, "id", { sensitivity: "base" })
      : valB.localeCompare(valA, "id", { sensitivity: "base" });
  });

  // Muat ulang data dengan halaman, search, filter & limit yang sedang aktif
  const refreshUsers = () => {
    fetchUsers(currentPage, searchTerm, limit, batchFilter);
  };

  const handleCopyToken = async (token) => {
    try {
      await navigator.clipboard.writeText(token);
      toast.success("Token berhasil disalin.");
    } catch {
      toast.error("Gagal menyalin token.");
    }
  };

  const handleEdit = (user) => {
    setEditData(user);
    // setSelectedId(user.id_user);
    setEditMode(true);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    ConfirmToast("Yakin ingin menghapus peserta ini?", async () => {
      await Api.delete(`/peserta/${id}`);
      toast.success("Peserta berhasil dihapus.");
      refreshUsers();
    });
  };

  const closeModal = () => {
    setShowModal(false);
    setEditMode(false);
  };

  const FILTERS = {
    publik: "Semua (Publik & Alumni)",
    nonaktif: "Alumni (Batch Nonaktif)",
    tanpa: "Publik (Tanpa Batch)",
  };
  const FILTER_TABS = [
    { value: "publik", label: "Semua" },
    { value: "nonaktif", label: "Alumni" },
    { value: "tanpa", label: "Publik" },
  ];

  // Kolom tabel (standar DataTable)
  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + i + 1 },
    { key: "nama", header: "Nama", sortable: true, nowrap: true, className: "font-semibold capitalize" },
    { key: "email", header: "Email", sortable: true, muted: true },
    {
      key: "token",
      header: "Token",
      render: (u) =>
        u.kode_pemulihan ? (
          <span
            onClick={() => handleCopyToken(u.kode_pemulihan)}
            title="Klik untuk menyalin"
            className="cursor-pointer select-none font-mono blur-sm transition-all duration-200 hover:blur-none"
          >
            {u.kode_pemulihan}
          </span>
        ) : (
          "-"
        ),
    },
    { key: "no_hp", header: "No HP", nowrap: true, className: "tabular-nums", render: (u) => u.no_hp || "-" },
    { key: "nama_batch", header: "Batch", sortable: true, nowrap: true, render: (u) => u.nama_batch || "-" },
    {
      key: "nama_paket",
      header: "Paket",
      sortable: true,
      render: (u) => (u.nama_paket ? <Badge tone={paketTone(u.nama_paket)}>{u.nama_paket}</Badge> : "-"),
    },
    { key: "nama_kelas", header: "Kelas", sortable: true, render: (u) => u.nama_kelas || "-" },
    { key: "nama_kelompok", header: "Kelompok", sortable: true, render: (u) => u.nama_kelompok || <span className="text-fg-subtle">-</span> },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (u) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Edit data" onClick={() => handleEdit(u)}>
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
        loading={isLoading}
        crumb="Pengguna"
        title="Akun Publik & Alumni"
        meta={`${totalData.toLocaleString("id-ID")} akun · ${FILTERS[batchFilter]}`}
      />
      <PageSheet>
        <Card fill>
          <Toolbar>
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama, email, kelas, kelompok..."
              onClear={() => setSearchTerm("")}
              aria-label="Cari akun"
              className="w-full sm:w-80"
            />
            {/* Filter status: Semua / Alumni (batch nonaktif) / Publik (tanpa batch) */}
            <SegmentedControl
              label="Filter status akun"
              options={FILTER_TABS}
              value={batchFilter}
              onChange={setBatchFilter}
            />
          </Toolbar>

          <DataTable
            columns={columns}
            rows={sortedData}
            rowKey={(u, i) => u.id_user || i}
            loading={isLoading}
            error={error}
            empty={{ title: "Tidak ada akun", description: "Coba ubah kata kunci atau filter status." }}
            sort={sortConfig}
            onSort={handleSort}
            minWidth={960}
            pagination={{
              page: currentPage,
              totalPages: totalPage,
              total: totalData,
              limit,
              limits: [5, 10, 20, 50],
              unit: "akun",
              onPageChange: handlePageChange,
              onLimitChange: (newLimit) => {
                setLimit(newLimit);
                setCurrentPage(1); // Reset ke hal 1 setiap ganti limit
              },
            }}
          />
        </Card>
      </PageSheet>

      {showModal && (
        <ModalShell size="lg" onClose={closeModal}>
          {/* Kalau EDIT → langsung form edit */}
          {editMode && editData ? (
            <EditPesertaForm
              setShowModal={setShowModal}
              setEditMode={setEditMode}
              fetchUsers={refreshUsers}
              initialData={editData}
            />
          ) : (
            <>
              {/* Kalau TAMBAH → ada Tab */}
              <div role="tablist" className="mb-4 mr-8 flex border-b border-line">
                {[
                  ["single", "Tambah Peserta"],
                  ["bulk", "Upload Bulk"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={activeTab === key}
                    className={`-mb-px flex-1 border-b-2 py-2 text-center text-sm font-semibold transition-colors ${
                      activeTab === key ? "border-accent text-ink" : "border-transparent text-fg-muted hover:text-fg"
                    }`}
                    onClick={() => setActiveTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeTab === "single" ? (
                <TambahPesertaForm setShowModal={setShowModal} fetchUsers={refreshUsers} />
              ) : (
                <UploadPesertaBulk setShowModal={setShowModal} fetchUsers={refreshUsers} />
              )}
            </>
          )}
        </ModalShell>
      )}
    </AdminPage>
  );
};

export default DaftarAkunPublik;
