import React, { useState, useEffect } from "react";
import Header from "../../../components/layout/Header.jsx";
import { FiEdit2, FiTrash2, FiPlus, FiUsers } from "react-icons/fi";
import Api from "../../../services/Api.jsx";
import TambahBatchForm from "../components/TambahBatchForm.jsx";
import EditBatchForm from "../components/EditBatchForm.jsx";
import { toast } from "../../../components/ui/Notify";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import ListPesertaModal from "../components/ListPesertaModal.jsx";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, Button, IconButton, DataTable, ModalShell,
} from "../../../components/ui";

const DaftarBatch = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [batchData, setBatchData] = useState([]);
  const [loading, setLoading] = useState(true); // render pertama = sedang memuat
  const [selectedBatch, setSelectedBatch] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedNamaBatch, setSelectedNamaBatch] = useState(null);
  const [showAddBatchModal, setShowAddBatchModal] = useState(false);
  const [showEditBatchModal, setShowEditBatchModal] = useState(false);
  const [showListPesertaModal, setShowListPesertaModal] = useState(false);

  const handleRefreshFetch = async () => fetchBatchData();

  useEffect(() => {
    fetchBatchData();
  }, []);

  const fetchBatchData = async () => {
    setLoading(true);
    try {
      const response = await Api.get("/batch");
      setBatchData(response.data.data);
    } catch (error) {
      console.error("Gagal mengambil data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const filteredData = batchData
    .filter((batch) =>
      batch.nama_batch.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    .sort((a, b) => a.tanggal_mulai.localeCompare(b.tanggal_mulai));

  const handleEditClick = (batch) => {
    setSelectedBatch(batch);
    setShowEditBatchModal(true);
  };

  const handleDelete = (id) => {
    ConfirmToast("Yakin ingin menghapus batch ini?", async () => {
      await Api.delete(`/batch/${id}`);
      toast.success("Batch berhasil dihapus.");
      fetchBatchData();
    });
  };

  const handleOpenListPesertaModal = (id, nama) => {
    // console.log(id);
    setShowListPesertaModal(true);
    setSelectedId(id);
    setSelectedNamaBatch(nama);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-"; // kalau kosong

    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();

    return `${day}-${month}-${year}`;
  };

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => i + 1 },
    { key: "nama_batch", header: "Nama Batch", className: "font-semibold capitalize" },
    {
      key: "total_peserta",
      header: "Total Peserta",
      render: (b) => (
        <button
          type="button"
          onClick={() => handleOpenListPesertaModal(b.id_batch, b.nama_batch)}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-fg transition-colors hover:border-accent hover:bg-accent-50"
        >
          <FiUsers size={13} className="text-fg-subtle" />
          <span className="tabular-nums">{b.total_peserta}</span> peserta
        </button>
      ),
    },
    { key: "tanggal_mulai", header: "Tanggal Mulai", nowrap: true, className: "tabular-nums", render: (b) => formatDate(b.tanggal_mulai) },
    { key: "tanggal_selesai", header: "Tanggal Selesai", nowrap: true, className: "tabular-nums", render: (b) => formatDate(b.tanggal_selesai) },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (b) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Edit data" onClick={() => handleEditClick(b)}>
            <FiEdit2 />
          </IconButton>
          <IconButton label="Hapus data" tone="danger" onClick={() => handleDelete(b.id_batch)}>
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
        loading={loading}
        crumb="Akademik"
        title="Batch"
        meta={`${batchData.length.toLocaleString("id-ID")} batch`}
        actions={
          <Button icon={<FiPlus />} onClick={() => setShowAddBatchModal(true)}>
            Tambah Batch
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
              placeholder="Cari nama batch..."
              aria-label="Cari batch"
              className="w-full sm:w-80"
            />
          </Toolbar>
          <DataTable
            columns={columns}
            rows={filteredData}
            rowKey={(b, i) => b.id_batch || i}
            loading={loading}
            empty={{ title: "Tidak ada batch", description: searchTerm ? "Coba kata kunci lain." : "Klik Tambah Batch untuk membuat batch baru." }}
            minWidth={720}
          />
        </Card>
      </PageSheet>

      {showAddBatchModal && (
        <ModalShell onClose={() => setShowAddBatchModal(false)}>
          <TambahBatchForm onClose={() => setShowAddBatchModal(false)} onRefresh={fetchBatchData} />
        </ModalShell>
      )}

      {showEditBatchModal && selectedBatch && (
        <ModalShell onClose={() => setShowEditBatchModal(false)}>
          <EditBatchForm selectedBatch={selectedBatch} onClose={() => setShowEditBatchModal(false)} onRefresh={fetchBatchData} />
        </ModalShell>
      )}

      {showListPesertaModal && (
        <ModalShell size="xl" onClose={() => setShowListPesertaModal(false)}>
          <ListPesertaModal
            idTarget={selectedId}
            namaTarget={selectedNamaBatch}
            onClose={() => setShowListPesertaModal(false)}
            onRefresh={() => handleRefreshFetch()}
          />
        </ModalShell>
      )}
    </AdminPage>
  );
};

export default DaftarBatch;
