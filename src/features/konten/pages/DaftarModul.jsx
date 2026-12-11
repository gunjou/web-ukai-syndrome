import React, { useState, useEffect, useCallback, useRef } from "react";
import debounce from "lodash/debounce";
import { toast } from "../../../components/ui/Notify";
import { FiPlus, FiEdit2, FiTrash2, FiBookOpen } from "react-icons/fi";

import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";
import TambahModulForm from "../components/TambahModulForm.jsx";
import EditModulForm from "../components/EditModalForm.jsx";
import ListKelasModal from "../../akademik/components/ListKelasModal.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, Button, IconButton, DataTable, ModalShell, Badge, Alert, StatusSelect,
} from "../../../components/ui";

const DaftarModul = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [modulData, setModulData] = useState([]);
  const [totalModul, setTotalModul] = useState(0); // State untuk total dari meta
  const [selectedId, setSelectedId] = useState(null);
  const [selectedModul, setSelectedModul] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showListKelasModal, setShowListKelasModal] = useState(false);
  const [showAddModulModal, setShowAddModulModal] = useState(false);
  const [showEditModulModal, setShowEditModulModal] = useState(false);
  const [loadingVisibility, setLoadingVisibility] = useState(false);

  // 1. Fungsi Fetch Server-Side dengan parameter Search Opsional
  const fetchModulData = useCallback(async (search = "") => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search && search.trim() !== "") {
        params.append("search", search);
      }

      const response = await Api.get(`/modul?${params.toString()}`);
      const result = response.data;
      let data = result.data || [];

      // Tetap gunakan logic sorting manual jika backend belum menyediakannya
      data.sort((a, b) => {
        if (a.owner === "admin" && b.owner !== "admin") return -1;
        if (a.owner !== "admin" && b.owner === "admin") return 1;
        return a.judul.localeCompare(b.judul, "id", { sensitivity: "base" });
      });

      setModulData(data);
      setTotalModul(result.meta?.total || 0); // Ambil total dari meta
    } catch (error) {
      console.error("Gagal mengambil data modul:", error);
      setError("Gagal memuat data modul.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 2. Debounce Search
  const debouncedFetch = useRef(
    debounce((nextSearch) => {
      fetchModulData(nextSearch);
    }, 500),
  ).current;

  // 3. Effect untuk memantau perubahan search
  useEffect(() => {
    debouncedFetch(searchTerm);
    return () => debouncedFetch.cancel();
  }, [searchTerm, debouncedFetch]);

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const handleRefreshFetch = () => fetchModulData(searchTerm);

  const handleEditClick = (modul) => {
    setSelectedModul(modul);
    setShowEditModulModal(true);
  };

  const handleVisibilityChange = async (id, newStatus) => {
    setLoadingVisibility(true); // tampilkan overlay

    try {
      await Api.put(`/modul/${id}/visibility`, { visibility: newStatus });
      // Update lokal
      setModulData((prev) =>
        prev.map((modul) =>
          modul.id_modul === id ? { ...modul, visibility: newStatus } : modul,
        ),
      );
    } catch (error) {
      console.error("Gagal mengubah visibility:", error);
      toast.error("Gagal mengubah status modul.");
    } finally {
      toast.success("Status modul berhasil diubah.");
      setLoadingVisibility(false); // sembunyikan overlay
    }
  };

  const handleDelete = (id) => {
    ConfirmToast("Yakin ingin menghapus modul ini?", async () => {
      await Api.delete(`/modul/${id}`);
      toast.success("Modul berhasil dihapus.");
      fetchModulData();
    });
  };

  const handleOpenListKelasModal = (id) => {
    setSelectedId(id);
    setShowListKelasModal(true);
  };


  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => i + 1 },
    { key: "judul", header: "Judul Modul", className: "font-semibold" },
    {
      key: "owner",
      header: "Owner",
      render: (m) => (
        <Badge tone={m.owner === "admin" ? "info" : "warning"} className="uppercase">
          {m.owner}
        </Badge>
      ),
    },
    { key: "deskripsi", header: "Deskripsi", muted: true, className: "max-w-[280px]", render: (m) => m.deskripsi || "-" },
    {
      key: "kelas",
      header: "Kelas",
      render: (m) =>
        m.owner === "admin" ? (
          <button
            type="button"
            onClick={() => handleOpenListKelasModal(m.id_modul)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-fg transition-colors hover:border-accent hover:bg-accent-50"
          >
            <FiBookOpen size={13} className="text-fg-subtle" />
            <span className="tabular-nums">{m.total_kelas}</span> kelas
          </button>
        ) : (
          <span className="text-[13px] font-medium text-fg-muted">{m.paketkelas?.[0]?.nama_kelas || "-"}</span>
        ),
    },
    {
      key: "visibility",
      header: "Visibility",
      render: (m) => (
        <StatusSelect
          value={m.visibility}
          onChange={(e) => handleVisibilityChange(m.id_modul, e.target.value)}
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
          <IconButton label="Hapus modul" tone="danger" onClick={() => handleDelete(m.id_modul)}>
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
        title="Modul"
        meta={`${Number(totalModul || 0).toLocaleString("id-ID")} modul${searchTerm ? ` · hasil untuk "${searchTerm}"` : ""}`}
        actions={
          <Button icon={<FiPlus />} onClick={() => setShowAddModulModal(true)}>
            Tambah Modul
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
              placeholder="Cari judul atau deskripsi..."
              aria-label="Cari modul"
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
              rows={modulData}
              rowKey={(m, i) => m.id_modul || i}
              loading={isLoading}
              empty={{ title: "Belum ada modul", description: searchTerm ? "Coba kata kunci lain." : "Klik Tambah Modul untuk membuat." }}
              minWidth={960}
            />
          )}
        </Card>
      </PageSheet>

      {showAddModulModal && (
        <ModalShell onClose={() => setShowAddModulModal(false)}>
          <TambahModulForm onClose={() => setShowAddModulModal(false)} onRefresh={handleRefreshFetch} />
        </ModalShell>
      )}

      {showEditModulModal && (
        <ModalShell onClose={() => setShowEditModulModal(false)}>
          <EditModulForm modul={selectedModul} onClose={() => setShowEditModulModal(false)} onRefresh={handleRefreshFetch} />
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

      {showListKelasModal && (
        <ModalShell size="xl" onClose={() => setShowListKelasModal(false)}>
          <ListKelasModal
            mode="modul"
            idTarget={selectedId}
            title="Daftar Kelas Modul"
            onClose={() => setShowListKelasModal(false)}
            onRefresh={() => handleRefreshFetch()}
          />
        </ModalShell>
      )}
    </AdminPage>
  );
};

export default DaftarModul;
