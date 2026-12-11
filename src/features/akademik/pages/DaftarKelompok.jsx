import React, { useEffect, useState } from "react";
import { FiEye, FiRefreshCw, FiEdit2, FiTrash2, FiPlus, FiUploadCloud, FiUsers } from "react-icons/fi";
import { toast } from "../../../components/ui/Notify";
import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";
import DetailKelompokModal from "../components/DetailKelompokModal.jsx";
import ImportKelompokModal from "../components/ImportKelompokModal.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, FilterSelect, Button, IconButton, DataTable, Alert, Badge,
  Field, Input, Select, FormHeader, ModalShell
} from "../../../components/ui";

const getResponseRows = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
};

const getStatusLabel = (status) => {
  if (status === 1 || status === "1" || status === true) return "Aktif";
  if (status === 0 || status === "0" || status === false) return "Tidak aktif";
  return status ?? "-";
};

const DaftarKelompok = () => {
  const [kelompokData, setKelompokData] = useState([]);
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
  const [batchError, setBatchError] = useState("");
  const [kelompokOptions, setKelompokOptions] = useState([]);
  const [kelompokOptionsError, setKelompokOptionsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedKelompokId, setSelectedKelompokId] = useState(null);
  const [editingKelompok, setEditingKelompok] = useState(null);
  const [editedNamaKelompok, setEditedNamaKelompok] = useState("");
  const [editedKelompokBatchId, setEditedKelompokBatchId] = useState("");
  const [isSavingKelompok, setIsSavingKelompok] = useState(false);
  const [editKelompokError, setEditKelompokError] = useState("");
  const [showCreateKelompok, setShowCreateKelompok] = useState(false);
  const [newNamaKelompok, setNewNamaKelompok] = useState("");
  const [newKelompokBatchId, setNewKelompokBatchId] = useState("");
  const [isCreatingKelompok, setIsCreatingKelompok] = useState(false);
  const [createKelompokError, setCreateKelompokError] = useState("");

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setCurrentPage(1);
    }, 350);

    return () => clearTimeout(timeoutId);
  }, [searchInput]);

  useEffect(() => {
    let isCurrentRequest = true;
    const timeoutId = setTimeout(async () => {
      setIsLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(limit),
        });
        if (searchTerm) params.set("search", searchTerm);
        if (selectedBatchId) params.set("id_batch", selectedBatchId);

        const response = await Api.get(`/kelompok?${params.toString()}`);
        if (!isCurrentRequest) return;

        const payload = response.data;
        const rows = getResponseRows(payload);
        const metadata = payload?.meta || payload?.pagination || payload || {};
        const total = Number(metadata.total) || 0;
        const pages =
          Number(metadata.total_page) ||
          (total > 0 ? Math.ceil(total / limit) : 1);

        setKelompokData(rows);
        setTotalData(total);
        setTotalPage(Math.max(pages, 1));
        setCurrentPage(Number(metadata.page) || currentPage);
      } catch (requestError) {
        if (!isCurrentRequest) return;
        console.error("Gagal mengambil data kelompok:", requestError);
        setError("Gagal memuat data kelompok. Silakan coba lagi.");
      } finally {
        if (isCurrentRequest) setIsLoading(false);
      }
    }, 250);

    return () => {
      isCurrentRequest = false;
      clearTimeout(timeoutId);
    };
  }, [currentPage, limit, searchTerm, selectedBatchId, refreshKey]);

  useEffect(() => {
    let isCurrentRequest = true;

    const fetchBatches = async () => {
      setBatchError("");
      try {
        const response = await Api.get("/batch");
        if (isCurrentRequest) setBatchData(getResponseRows(response.data));
      } catch (requestError) {
        if (!isCurrentRequest) return;
        console.error("Gagal mengambil daftar batch:", requestError);
        setBatchError("Daftar batch tidak dapat dimuat.");
      }
    };

    fetchBatches();
    return () => {
      isCurrentRequest = false;
    };
  }, []);

  useEffect(() => {
    let isCurrentRequest = true;

    const fetchKelompokOptions = async () => {
      setKelompokOptionsError("");
      try {
        const params = new URLSearchParams();
        if (selectedBatchId) params.set("id_batch", selectedBatchId);
        const query = params.toString();
        const response = await Api.get(
          `/kelompok/all${query ? `?${query}` : ""}`
        );
        if (isCurrentRequest) {
          setKelompokOptions(getResponseRows(response.data));
        }
      } catch (requestError) {
        if (!isCurrentRequest) return;
        console.error("Gagal mengambil opsi kelompok:", requestError);
        setKelompokOptionsError("Saran kelompok tidak dapat dimuat.");
      }
    };

    fetchKelompokOptions();
    return () => {
      isCurrentRequest = false;
    };
  }, [selectedBatchId]);

  const handleBatchChange = (event) => {
    setSelectedBatchId(event.target.value);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPage) setCurrentPage(page);
  };

  const handleRetry = () => setRefreshKey((key) => key + 1);
  const handleImportSuccess = () => {
    setRefreshKey((key) => key + 1);
  };

  const openEditKelompok = (kelompok) => {
    setEditingKelompok(kelompok);
    setEditedNamaKelompok(kelompok.nama_kelompok || "");
    const batchId =
      kelompok.id_batch ??
      kelompok.batch?.id_batch ??
      batchData.find((batch) => batch.nama_batch === kelompok.nama_batch)
        ?.id_batch ??
      "";
    setEditedKelompokBatchId(batchId === "" ? "" : String(batchId));
    setEditKelompokError("");
  };

  const closeEditKelompok = () => {
    if (isSavingKelompok) return;
    setEditingKelompok(null);
    setEditedNamaKelompok("");
    setEditedKelompokBatchId("");
    setEditKelompokError("");
  };

  const handleUpdateKelompok = async (event) => {
    event.preventDefault();
    const namaKelompok = editedNamaKelompok.trim();
    if (!namaKelompok || !editedKelompokBatchId) {
      setEditKelompokError("Batch dan nama kelompok wajib diisi.");
      return;
    }

    setIsSavingKelompok(true);
    setEditKelompokError("");
    try {
      const numericBatchId = Number(editedKelompokBatchId);
      await Api.put(
        `/kelompok/${encodeURIComponent(editingKelompok.id_kelompok)}`,
        {
          id_batch: Number.isNaN(numericBatchId)
            ? editedKelompokBatchId
            : numericBatchId,
          nama_kelompok: namaKelompok,
        }
      );
      toast.success("Nama kelompok berhasil diperbarui.");
      setEditingKelompok(null);
      setEditedNamaKelompok("");
      setEditedKelompokBatchId("");
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      console.error("Gagal memperbarui nama kelompok:", requestError);
      setEditKelompokError(
        requestError.response?.data?.message ||
          "Gagal memperbarui kelompok. Silakan coba lagi."
      );
    } finally {
      setIsSavingKelompok(false);
    }
  };

  const closeCreateKelompok = () => {
    if (isCreatingKelompok) return;
    setShowCreateKelompok(false);
    setNewNamaKelompok("");
    setNewKelompokBatchId("");
    setCreateKelompokError("");
  };

  const handleCreateKelompok = async (event) => {
    event.preventDefault();
    const namaKelompok = newNamaKelompok.trim();
    if (!newKelompokBatchId || !namaKelompok) {
      setCreateKelompokError("Batch dan nama kelompok wajib diisi.");
      return;
    }

    setIsCreatingKelompok(true);
    setCreateKelompokError("");
    try {
      const numericBatchId = Number(newKelompokBatchId);
      await Api.post("/kelompok", {
        id_batch: Number.isNaN(numericBatchId)
          ? newKelompokBatchId
          : numericBatchId,
        nama_kelompok: namaKelompok,
      });
      toast.success("Kelompok berhasil ditambahkan.");
      setShowCreateKelompok(false);
      setNewNamaKelompok("");
      setNewKelompokBatchId("");
      setCurrentPage(1);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      console.error("Gagal menambahkan kelompok:", requestError);
      setCreateKelompokError(
        requestError.response?.data?.message ||
          "Gagal menambahkan kelompok. Silakan coba lagi."
      );
    } finally {
      setIsCreatingKelompok(false);
    }
  };

  const handleDeleteKelompok = (kelompok) => {
    ConfirmToast(
      `Hapus kelompok "${
        kelompok.nama_kelompok || "ini"
      }" beserta seluruh anggotanya?`,
      async () => {
        try {
          await Api.delete(
            `/kelompok/${encodeURIComponent(kelompok.id_kelompok)}`
          );
          toast.success("Kelompok dan seluruh anggotanya berhasil dihapus.");
          if (String(selectedKelompokId) === String(kelompok.id_kelompok)) {
            setSelectedKelompokId(null);
          }
          setRefreshKey((key) => key + 1);
        } catch (requestError) {
          console.error("Gagal menghapus kelompok:", requestError);
          toast.error(
            requestError.response?.data?.message ||
              "Gagal menghapus kelompok. Silakan coba lagi."
          );
        }
      }
    );
  };

  const statusTone = (status) => {
    const s = String(status).toLowerCase();
    if (s === "aktif" || s === "active") return "success";
    if (s === "nonaktif" || s === "inactive" || s === "tidak aktif") return "neutral";
    return "warning";
  };

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + i + 1 },
    { key: "nama_kelompok", header: "Nama Kelompok", className: "font-semibold", render: (k) => k.nama_kelompok || "-" },
    { key: "nama_batch", header: "Batch", nowrap: true, render: (k) => k.nama_batch || "-" },
    {
      key: "anggota",
      header: "Anggota",
      render: (k) => (
        <button
          type="button"
          onClick={() => setSelectedKelompokId(k.id_kelompok)}
          disabled={!k.id_kelompok}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-fg transition-colors hover:border-accent hover:bg-accent-50 disabled:opacity-50"
        >
          <FiUsers size={13} className="text-fg-subtle" />
          <span className="tabular-nums">{k.jumlah_anggota ?? k.total_anggota ?? k.jumlah_member ?? 0}</span> anggota
        </button>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (k) => {
        const status = getStatusLabel(k.status ?? k.status_kelompok);
        return <Badge tone={statusTone(status)}>{status}</Badge>;
      },
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (kelompok) => (
        <div className="inline-flex gap-1.5">
          <IconButton label={`Lihat detail ${kelompok.nama_kelompok || "kelompok"}`} onClick={() => setSelectedKelompokId(kelompok.id_kelompok)} disabled={!kelompok.id_kelompok}>
            <FiEye />
          </IconButton>
          <IconButton label={`Edit ${kelompok.nama_kelompok || "kelompok"}`} onClick={() => openEditKelompok(kelompok)} disabled={!kelompok.id_kelompok}>
            <FiEdit2 />
          </IconButton>
          <IconButton label={`Hapus ${kelompok.nama_kelompok || "kelompok"}`} tone="danger" onClick={() => handleDeleteKelompok(kelompok)} disabled={!kelompok.id_kelompok}>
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
        title="Kelompok"
        meta={`${totalData.toLocaleString("id-ID")} kelompok`}
        actions={
          <>
            <Button variant="secondary" icon={<FiUploadCloud />} onClick={() => setShowImportModal(true)}>
              Import Anggota
            </Button>
            <Button
              icon={<FiPlus />}
              onClick={() => {
                setCreateKelompokError("");
                setShowCreateKelompok(true);
              }}
            >
              Tambah Kelompok
            </Button>
          </>
        }
      />
      <PageSheet>
        <Card fill>
          <Toolbar
            actions={
              <Button size="sm" variant="ghost" icon={<FiRefreshCw className={isLoading ? "animate-spin" : ""} />} onClick={handleRetry} disabled={isLoading} aria-label="Refresh daftar kelompok">
                Refresh
              </Button>
            }
          >
            <SearchInput
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onClear={() => setSearchInput("")}
              placeholder="Cari kelompok atau batch..."
              aria-label="Cari nama kelompok atau batch"
              list="kelompok-suggestions"
              className="w-full sm:w-80"
            />
            <datalist id="kelompok-suggestions">
              {kelompokOptions.map((kelompok, index) => (
                <option key={kelompok.id_kelompok ?? `${kelompok.nama_kelompok}-${index}`} value={kelompok.nama_kelompok || ""} label={kelompok.nama_batch || ""} />
              ))}
            </datalist>
            <FilterSelect label="Batch" value={selectedBatchId} onChange={handleBatchChange} aria-label="Filter berdasarkan batch" className="w-full sm:w-auto sm:max-w-[260px]">
              <option value="">Semua</option>
              {batchData.map((batch) => (
                <option key={batch.id_batch} value={batch.id_batch}>
                  {batch.nama_batch}
                </option>
              ))}
            </FilterSelect>
          </Toolbar>
          {(batchError || kelompokOptionsError) && (
            <div className="space-y-2 px-4 pt-3">
              {batchError && <Alert tone="warning" title={batchError} />}
              {kelompokOptionsError && <Alert tone="warning" title={kelompokOptionsError} />}
            </div>
          )}
          {error && !isLoading ? (
            <div className="flex flex-col items-start gap-3 p-4">
              <Alert tone="danger" title={error} className="w-full" />
              <Button variant="secondary" icon={<FiRefreshCw />} onClick={handleRetry}>
                Coba lagi
              </Button>
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={kelompokData}
              rowKey={(k, i) => k.id_kelompok ?? `${currentPage}-${i}`}
              loading={isLoading}
              empty={{ title: "Tidak ada kelompok yang sesuai", description: "Coba ubah kata kunci atau filter batch." }}
              minWidth={900}
              pagination={{
                page: currentPage,
                totalPages: totalPage,
                total: totalData,
                limit,
                limits: [5, 10, 20, 50],
                unit: "kelompok",
                onPageChange: handlePageChange,
                onLimitChange: (n) => {
                  setLimit(Number(n));
                  setCurrentPage(1);
                },
              }}
            />
          )}
        </Card>
      </PageSheet>
      {showImportModal && (
        <ImportKelompokModal batchData={batchData} onClose={() => setShowImportModal(false)} onSuccess={handleImportSuccess} />
      )}
      {selectedKelompokId && (
        <DetailKelompokModal
          kelompokId={selectedKelompokId}
          onClose={() => setSelectedKelompokId(null)}
          onGroupDeleted={() => {
            setSelectedKelompokId(null);
            setRefreshKey((key) => key + 1);
          }}
        />
      )}
      {editingKelompok && (
        <ModalShell nested onClose={closeEditKelompok}>
          <form onSubmit={handleUpdateKelompok} role="dialog" aria-modal="true">
            <FormHeader icon={<FiEdit2 size={22} />} eyebrow="Kelompok" title="Edit Data Kelompok" />
            <div className="space-y-4">
              <Field label="Batch" required>
                <Select required value={editedKelompokBatchId} onChange={(event) => setEditedKelompokBatchId(event.target.value)} disabled={isSavingKelompok} placeholder="Pilih batch">
                  <option value="">Pilih batch</option>
                  {batchData.map((batch) => (
                    <option key={batch.id_batch} value={batch.id_batch}>
                      {batch.nama_batch}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Nama kelompok" required>
                <Input value={editedNamaKelompok} onChange={(event) => setEditedNamaKelompok(event.target.value)} maxLength={150} autoFocus disabled={isSavingKelompok} />
              </Field>
              {editKelompokError && <Alert tone="danger" title={editKelompokError} />}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={closeEditKelompok} disabled={isSavingKelompok}>
                Batal
              </Button>
              <Button type="submit" loading={isSavingKelompok} disabled={isSavingKelompok || !editedNamaKelompok.trim() || !editedKelompokBatchId}>
                {isSavingKelompok ? "Menyimpan…" : "Simpan"}
              </Button>
            </div>
          </form>
        </ModalShell>
      )}
      {showCreateKelompok && (
        <ModalShell nested onClose={closeCreateKelompok}>
          <form onSubmit={handleCreateKelompok} role="dialog" aria-modal="true">
            <FormHeader icon={<FiUsers size={22} />} eyebrow="Kelompok" title="Tambah Kelompok" />
            <div className="space-y-4">
              <Field label="Batch" required>
                <Select required value={newKelompokBatchId} onChange={(event) => setNewKelompokBatchId(event.target.value)} disabled={isCreatingKelompok} placeholder="Pilih batch">
                  <option value="">Pilih batch</option>
                  {batchData.map((batch) => (
                    <option key={batch.id_batch} value={batch.id_batch}>
                      {batch.nama_batch}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Nama kelompok" required>
                <Input required value={newNamaKelompok} onChange={(event) => setNewNamaKelompok(event.target.value)} maxLength={150} autoFocus disabled={isCreatingKelompok} />
              </Field>
              {createKelompokError && <Alert tone="danger" title={createKelompokError} />}
              {batchError && <Alert tone="warning" title={batchError} />}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={closeCreateKelompok} disabled={isCreatingKelompok}>
                Batal
              </Button>
              <Button type="submit" loading={isCreatingKelompok} disabled={isCreatingKelompok || !newKelompokBatchId || !newNamaKelompok.trim()}>
                {isCreatingKelompok ? "Menyimpan…" : "Simpan"}
              </Button>
            </div>
          </form>
        </ModalShell>
      )}
    </AdminPage>
  );
};

export default DaftarKelompok;
