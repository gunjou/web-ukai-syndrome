// ListPesertaModal.jsx
import { useEffect, useState } from "react";
import { FiTrash2, FiUsers } from "react-icons/fi";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import { FormHeader, DataTable, IconButton } from "../../../components/ui";

const KelasPesertaModal = ({ idTarget, namaTarget, onRefresh }) => {
  const [pesertaData, setPesertaData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchKelas = async () => {
    if (!idTarget) return;
    setLoading(true);
    try {
      const res = await Api.get(`/paket-kelas/peserta/${idTarget}`);
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      setPesertaData(list);
    } catch (err) {
      console.error("Gagal fetch list peserta:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKelas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idTarget]);

  const handleDelete = (id_pesertakelas) => {
    ConfirmToast(
      `Yakin ingin menghapus peserta untuk peserta ini?`,
      async () => {
        try {
          await Api.delete(`/paket-kelas/peserta/${id_pesertakelas}`);
          toast.success(`Peserta untuk kelas ini berhasil dihapus.`);
          fetchKelas();
          onRefresh?.();
        } catch (err) {
          toast.error(`Gagal menghapus peserta.`);
          console.error(err);
        }
      }
    );
  };

  const toTitleCase = (str) =>
    str
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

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
    { key: "nama", header: "Nama", nowrap: true, className: "font-semibold", render: (p) => toTitleCase(p.nama) },
    { key: "email", header: "Email", muted: true },
    { key: "no_hp", header: "No HP", nowrap: true, className: "tabular-nums", render: (p) => p.no_hp || "-" },
    { key: "tanggal_join", header: "Tanggal Join", nowrap: true, className: "tabular-nums", render: (p) => formatDate(p.tanggal_join) },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (p) => (
        <IconButton label="Hapus dari kelas" tone="danger" onClick={() => handleDelete(p.id_pesertakelas)}>
          <FiTrash2 />
        </IconButton>
      ),
    },
  ];

  return (
    <div>
      <FormHeader
        icon={<FiUsers size={22} />}
        eyebrow="Peserta kelas"
        title={namaTarget}
        description={loading ? "Memuat peserta…" : `${pesertaData.length} peserta di kelas ini`}
      />
      <div className="-mx-6 -mb-6 flex h-[60vh] flex-col overflow-hidden border-t border-line">
        <DataTable
          columns={columns}
          rows={pesertaData}
          rowKey={(p, i) => p.id_pesertakelas || i}
          loading={loading}
          empty={{ title: "Belum ada peserta", description: "Peserta yang masuk ke kelas ini akan muncul di sini." }}
          minWidth={640}
        />
      </div>
    </div>
  );
};

export default KelasPesertaModal;
