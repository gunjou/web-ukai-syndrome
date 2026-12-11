import React, { useState, useEffect, useRef, useCallback } from "react";
import debounce from "lodash/debounce";
import { FiEdit2, FiTrash2, FiPlus } from "react-icons/fi";
import { toast } from "../../../components/ui/Notify";

import Api from "../../../services/Api.jsx";
import Header from "../../../components/layout/Header.jsx";
import TambahPesertaForm from "../components/TambahPesertaForm.jsx";
import UploadPesertaBulk from "../components/UploadPesertaBulk.jsx";
import EditPesertaForm from "../components/EditPesertaForm.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, FilterSelect, Button, IconButton,
  DataTable, Badge, paketTone, ModalShell,
} from "../../../components/ui";

const DaftarPeserta = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [userData, setUserData] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState("single"); // tab aktif

  // --- STATE BARU UNTUK SERVER-SIDE ---
  const [isLoading, setIsLoading] = useState(true); // render pertama = sedang memuat
  const [error, setError] = useState("");
  const [batchOptions, setBatchOptions] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [limit, setLimit] = useState(20);

  // state untuk sort
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const didFetch = useRef(false);

  // 1. Ambil Daftar Batch untuk Dropdown
  useEffect(() => {
    const fetchBatch = async () => {
      try {
        const { data } = await Api.get("/batch");
        setBatchOptions(data.data || []);
      } catch (err) {
        console.error("Gagal ambil batch", err);
      }
    };
    fetchBatch();
  }, []);

  useEffect(() => {
    if (didFetch.current) return; // guard StrictMode (dev) agar hanya sekali
    didFetch.current = true;
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Fungsi Fetch Utama (Server Side)
  const fetchUsers = useCallback(
    async (
      page = 1,
      search = "",
      batchId = "",
      currentLimit = 20,
      batchFilter = "aktif",
    ) => {
      setIsLoading(true);
      setError("");
      try {
        // Gunakan URLSearchParams agar parameter bersih
        const params = new URLSearchParams();
        params.append("page", page);
        params.append("limit", currentLimit);
        params.append("batch_filter", batchFilter);

        // Hanya tambahkan jika ada isinya (bukan string kosong atau null)
        if (search && search.trim() !== "") {
          params.append("search", search);
        }

        if (batchId && batchId !== "") {
          params.append("id_batch", batchId);
        }

        // Hasilnya: /peserta/aktif?page=1&limit=5 (tanpa &search= jika kosong)
        const response = await Api.get(`/peserta/aktif?${params.toString()}`);

        const result = response.data;
        setUserData(result.data || []);
        setTotalData(result.meta?.total || 0);
        setTotalPage(result.meta?.total_page || 1);
      } catch (err) {
        setError("Gagal mengambil data peserta.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // 3. Debounce Search agar tidak spam API
  const debouncedFetch = useRef(
    debounce((nextSearch, nextBatch, nextLimit) => {
      fetchUsers(1, nextSearch, nextBatch, nextLimit);
    }, 500),
  ).current;

  useEffect(() => {
    setCurrentPage(1);
    // Jalankan fetch
    debouncedFetch(searchTerm, selectedBatch, limit);

    // Cleanup debounce jika komponen unmount
    return () => debouncedFetch.cancel();
  }, [searchTerm, selectedBatch, limit, debouncedFetch]);

  // Handle Ganti Halaman
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPage) {
      setCurrentPage(newPage);
      fetchUsers(newPage, searchTerm, selectedBatch, limit);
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
    fetchUsers(currentPage, searchTerm, selectedBatch, limit);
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

  const selectedBatchName = batchOptions.find((b) => String(b.id_batch) === String(selectedBatch))?.nama_batch;

  // Kolom tabel (standar DataTable)
  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + i + 1 },
    { key: "nama", header: "Nama", sortable: true, nowrap: true, className: "font-semibold capitalize" },
    { key: "email", header: "Email", sortable: true, muted: true, render: (u) => u.email || "-" },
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
        title="Peserta"
        meta={`${totalData.toLocaleString("id-ID")} peserta ${selectedBatchName ? `· ${selectedBatchName}` : "aktif"}`}
        actions={
          <Button
            icon={<FiPlus />}
            onClick={() => {
              setShowModal(true);
              setEditMode(false);
            }}
          >
            Tambah Peserta
          </Button>
        }
      />
      <PageSheet>
        <Card fill>
          <Toolbar
            actions={
              (searchTerm || selectedBatch) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedBatch("");
                  }}
                >
                  Reset filter
                </Button>
              )
            }
          >
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClear={() => setSearchTerm("")}
              placeholder="Cari nama, email, kelas, kelompok..."
              aria-label="Cari peserta"
              className="w-full sm:w-80"
            />
            <FilterSelect
              label="Batch"
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="w-full sm:w-auto sm:max-w-[260px]"
            >
              <option value="">Semua</option>
              {batchOptions.map((b) => (
                <option key={b.id_batch} value={b.id_batch}>
                  {b.nama_batch}
                </option>
              ))}
            </FilterSelect>
          </Toolbar>

          <DataTable
            columns={columns}
            rows={sortedData}
            rowKey={(u, i) => u.id_user || i}
            loading={isLoading}
            error={error}
            empty={{ title: "Tidak ada peserta", description: "Coba ubah kata kunci atau filter batch." }}
            sort={sortConfig}
            onSort={handleSort}
            minWidth={960}
            pagination={{
              page: currentPage,
              totalPages: totalPage,
              total: totalData,
              limit,
              limits: [5, 10, 20, 50],
              unit: "peserta",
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

export default DaftarPeserta;
