import React, { useState, useEffect, useCallback, useRef } from "react";
import debounce from "lodash/debounce";
import { toast } from "../../../components/ui/Notify";
import { FiPlus, FiEdit2, FiTrash2, FiPlay, FiFile } from "react-icons/fi";

import Header from "../../../components/layout/Header.jsx";
import TambahMateriForm from "../components/TambahMateriModal.jsx";
import EditMateriForm from "../components/EditMateriForm.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import { isR2, openVideoPreview } from "../components/VideoR2Panel.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, Button, IconButton, DataTable, ModalShell, Badge, Alert, StatusSelect,
} from "../../../components/ui";

import Api from "../../../services/Api.jsx";

const DaftarMateri = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [materiData, setMateriData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // --- STATE PAGINATION & META ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [limit, setLimit] = useState(20);

  const [loadingVisibility, setLoadingVisibility] = useState(false);
  const [selectedMateri, setSelectedMateri] = useState(null);
  const [showAddMateriModal, setShowAddMateriModal] = useState(false);
  const [showEditMateriModal, setShowEditMateriModal] = useState(false);

  // 1. Fungsi Fetch Server-Side
  const fetchMateriData = useCallback(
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

        const response = await Api.get(`/materi?${params.toString()}`);
        const result = response.data;

        // Sesuai JSON: result.data dan result.meta
        setMateriData(result.data || []);
        setTotalData(result.meta?.total || 0);
        setTotalPage(result.meta?.total_page || 1);
      } catch (err) {
        console.error("Gagal mengambil data materi:", err);
        setError("Gagal memuat data materi.");
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // 2. Debounce Search
  const debouncedFetch = useRef(
    debounce((nextSearch, nextLimit) => {
      fetchMateriData(1, nextSearch, nextLimit);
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
      fetchMateriData(newPage, searchTerm, limit);
    }
  };

  const handleRefreshFetch = () =>
    fetchMateriData(currentPage, searchTerm, limit);

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const handleEditClick = (materi) => {
    setSelectedMateri(materi);
    setShowEditMateriModal(true);
  };

  const handleDelete = (id) => {
    ConfirmToast("Yakin ingin menghapus materi ini?", async () => {
      await Api.delete(`/materi/${id}`);
      toast.success("Materi berhasil dihapus.");
      fetchMateriData();
    });
  };

  const handleVisibilityChange = async (id, newStatus) => {
    setLoadingVisibility(true); // tampilkan overlay

    try {
      await Api.put(`/materi/${id}/visibility`, { visibility: newStatus });
      // Update lokal
      setMateriData((prev) =>
        prev.map((materi) =>
          materi.id_materi === id
            ? { ...materi, visibility: newStatus }
            : materi,
        ),
      );
    } catch (error) {
      console.error("Gagal mengubah visibility:", error);
      toast.error("Gagal mengubah status materi.");
    } finally {
      toast.success("Status materi berhasil diubah.");
      setLoadingVisibility(false); // sembunyikan overlay
    }
  };

  const toTitleCase = (str) =>
    str
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");


  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + (i + 1) },
    { key: "judul", header: "Judul Materi", className: "font-semibold" },
    { key: "owner", header: "Owner", nowrap: true, render: (m) => toTitleCase(m.owner) },
    { key: "judul_modul", header: "Modul", render: (m) => <span className="font-medium text-fg-muted">{m.judul_modul}</span> },
    {
      key: "tipe",
      header: "Tipe",
      render: (materi) => (
        <a
          href={materi.url_file}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (!isR2(materi.url_file)) return;
            e.preventDefault();
            openVideoPreview("materi", materi.id_materi, materi.url_file);
          }}
          title="Preview"
          className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white py-1 pl-1 pr-3 text-[12px] font-bold uppercase tracking-wide text-fg transition-colors hover:border-accent hover:bg-accent-50"
        >
          <span className={`grid h-6 w-6 place-items-center rounded-full ${materi.tipe_materi === "video" ? "bg-ink text-accent" : "bg-surface text-fg-muted"}`}>
            {materi.tipe_materi === "video" ? <FiPlay size={12} /> : <FiFile size={12} />}
          </span>
          <span className="group-hover:hidden">{materi.tipe_materi}</span>
          <span className="hidden group-hover:inline">Preview</span>
        </a>
      ),
    },
    {
      key: "download",
      header: "Download",
      render: (m) => (m.is_downloadable === 1 ? <Badge tone="success">Ya</Badge> : <Badge tone="neutral">Tidak</Badge>),
    },
    {
      key: "visibility",
      header: "Visibility",
      render: (m) => (
        <StatusSelect
          value={m.visibility}
          onChange={(e) => handleVisibilityChange(m.id_materi, e.target.value)}
          aria-label={`Visibility ${m.judul}`}
          options={[{ value: "open", label: "Open", tone: "success" }, { value: "hold", label: "Hold", tone: "warning" }, { value: "close", label: "Close", tone: "danger" }]}
        />
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (m) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Edit data" onClick={() => handleEditClick(m)}>
            <FiEdit2 />
          </IconButton>
          <IconButton label="Hapus data" tone="danger" onClick={() => handleDelete(m.id_materi)}>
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
        crumb="Konten"
        title="Materi"
        meta={`${Number(totalData || 0).toLocaleString("id-ID")} materi`}
        actions={
          <Button icon={<FiPlus />} onClick={() => setShowAddMateriModal(true)}>
            Tambah Materi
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
              placeholder="Cari judul, modul, atau owner..."
              aria-label="Cari materi"
              className="w-full sm:w-80"
            />
          </Toolbar>
          {error && !isLoading ? (
            <div className="p-4">
              <Alert tone="danger" title={error} />
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={materiData}
              rowKey={(m, i) => m.id_materi || i}
              loading={isLoading}
              empty={{ title: "Belum ada materi", description: searchTerm ? "Coba kata kunci lain." : "Klik Tambah Materi untuk membuat." }}
              minWidth={1000}
              pagination={{
                page: currentPage,
                totalPages: totalPage,
                total: totalData,
                limit,
                limits: [10, 20, 50],
                unit: "materi",
                onPageChange: handlePageChange,
                onLimitChange: (n) => setLimit(Number(n)),
              }}
            />
          )}
        </Card>
      </PageSheet>

      {showAddMateriModal && (
        <ModalShell onClose={() => setShowAddMateriModal(false)}>
          <TambahMateriForm onClose={() => setShowAddMateriModal(false)} onRefresh={handleRefreshFetch} />
        </ModalShell>
      )}

      {showEditMateriModal && (
        <ModalShell onClose={() => setShowEditMateriModal(false)}>
          <EditMateriForm materi={selectedMateri} onClose={() => setShowEditMateriModal(false)} onRefresh={handleRefreshFetch} />
        </ModalShell>
      )}

      {loadingVisibility && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-[#1f1a1a]/40">
          <div className="notify-pop flex items-center gap-3 rounded-2xl bg-ink px-5 py-3.5 text-white shadow-2xl" role="status">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/25 border-t-accent" />
            <p className="text-sm font-semibold">Menyimpan…</p>
          </div>
        </div>
      )}
    </AdminPage>
  );
};

export default DaftarMateri;
