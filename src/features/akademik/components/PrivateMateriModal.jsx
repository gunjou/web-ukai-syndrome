import { useEffect, useState } from "react";
import { FiPlayCircle, FiFile, FiPlus, FiX, FiEdit2, FiTrash2, FiFileText } from "react-icons/fi";
import { FormHeader, DataTable, Button, IconButton, Badge } from "../../../components/ui";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import { isR2, openVideoPreview } from "../../konten/components/VideoR2Panel.jsx";

import TambahMateriPrivateForm from "./TambahMateriPrivateForm.jsx";
import EditMateriPrivateForm from "./EditMateriPrivateForm.jsx";

// idMentorship di sini adalah idTarget yang dipassing dari luar
const PrivateMateriModal = ({
  idTarget: idMentorship,
  namaTarget,
  onRefresh,
}) => {
  const [materiData, setMateriData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editMateri, setEditMateri] = useState(null);

  const fetchMateri = async () => {
    if (!idMentorship) return;
    setLoading(true);
    try {
      const res = await Api.get(`/kelas-private/${idMentorship}/materi`);
      const data = res.data.data;
      const list = Array.isArray(data) ? data : data ? [data] : [];
      setMateriData(list);
    } catch (err) {
      console.error("Gagal fetch materi private:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMateri();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idMentorship]);

  const handleDeleteMateri = (idMateriPrivate) => {
    ConfirmToast("Yakin ingin menghapus materi ini?", async () => {
      try {
        await Api.delete(`/kelas-private/materi/${idMateriPrivate}`);
        toast.success("Materi berhasil dihapus.");
        fetchMateri();
        onRefresh?.();
      } catch (err) {
        toast.error("Gagal menghapus materi.");
      }
    });
  };

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => i + 1 },
    { key: "judul", header: "Judul Materi", className: "font-semibold" },
    {
      key: "tipe_materi",
      header: "Tipe",
      render: (m) => (
        <Badge tone={m.tipe_materi === "video" ? "brand" : "info"} className="capitalize">
          {m.tipe_materi}
        </Badge>
      ),
    },
    {
      key: "visibility",
      header: "Status",
      render: (m) => (
        <Badge tone={m.visibility === "open" ? "success" : "warning"} className="capitalize">
          {m.visibility}
        </Badge>
      ),
    },
    {
      key: "preview",
      header: "Preview",
      render: (materi) => (
        <a
          href={materi.url_file}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (!isR2(materi.url_file)) return;
            e.preventDefault();
            openVideoPreview("private", materi.id_materi_private, materi.url_file);
          }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-fg transition-colors hover:border-accent hover:bg-accent-50"
        >
          {materi.tipe_materi === "video" ? <FiPlayCircle size={14} /> : <FiFile size={14} />}
          Buka file
        </a>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (materi) => (
        <div className="inline-flex gap-1.5">
          <IconButton
            label="Edit materi"
            onClick={() => {
              setEditMateri(materi);
              setShowAddForm(false); // Tutup tambah jika buka edit
            }}
          >
            <FiEdit2 />
          </IconButton>
          <IconButton label="Hapus materi" tone="danger" onClick={() => handleDeleteMateri(materi.id_materi_private)}>
            <FiTrash2 />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
        <FormHeader
          icon={<FiFileText size={22} />}
          eyebrow="Materi private"
          title={namaTarget}
          description={loading ? "Memuat materi…" : `${materiData.length} materi`}
        />
        <Button
          variant={showAddForm ? "secondary" : "primary"}
          icon={showAddForm ? <FiX /> : <FiPlus />}
          onClick={() => {
            setShowAddForm(!showAddForm);
            setEditMateri(null); // Tutup edit jika buka tambah
          }}
        >
          {showAddForm ? "Tutup form" : "Tambah materi"}
        </Button>
      </div>

      {/* FORM TAMBAH */}
      {showAddForm && (
        <TambahMateriPrivateForm
          idMentorship={idMentorship}
          setShowForm={setShowAddForm}
          onRefresh={() => {
            fetchMateri();
            onRefresh?.();
          }}
        />
      )}

      {/* FORM EDIT */}
      {editMateri && (
        <EditMateriPrivateForm
          materi={editMateri}
          setEditMode={setEditMateri}
          onRefresh={() => {
            fetchMateri();
            onRefresh?.();
          }}
        />
      )}

      <div className="-mx-6 -mb-6 flex h-[55vh] flex-col overflow-hidden border-t border-line">
        <DataTable
          columns={columns}
          rows={materiData}
          rowKey={(m, i) => m.id_materi_private || i}
          loading={loading}
          empty={{ title: "Belum ada materi", description: "Belum ada materi yang diunggah untuk mentorship ini." }}
          minWidth={680}
        />
      </div>
    </div>
  );
};

export default PrivateMateriModal;
