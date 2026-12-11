import React, { useEffect, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { Button, IconButton, Select, Alert, Table, Th, Td, Tr, TableSkeleton, EmptyState } from "../../../components/ui";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import { getErrorMessage, formatDate } from "../boosterShared";

// Konfigurasi relasi booster: endpoint backend sama polanya (GET/POST /booster/<id>/<jenis>, DELETE /booster/<jenis>/<id_relasi>)
export const RELASI = {
  mentor: {
    label: "Mentor",
    key: "id_mentor",
    rowId: "id_booster_mentor",
    optionsUrl: "/mentor?page=1&limit=999",
    optionId: "id_user",
    optionLabel: (item) => `${item.nama}${item.email ? ` (${item.email})` : ""}`,
    columns: [
      ["Nama", (row) => row.nama],
      ["Nickname", (row) => row.nickname || "-"],
      ["Email", (row) => row.email || "-"],
    ],
  },
  modul: {
    label: "Modul",
    key: "id_modul",
    rowId: "id_booster_modul",
    optionsUrl: "/modul",
    optionId: "id_modul",
    optionLabel: (item) => item.judul,
    columns: [
      ["Judul", (row) => row.judul],
      ["Deskripsi", (row) => row.deskripsi || "-"],
      ["Visibility", (row) => row.visibility || "-"],
    ],
  },
  tryout: {
    label: "Tryout",
    key: "id_tryout",
    rowId: "id_booster_tryout",
    optionsUrl: "/tryout/dropdown-list",
    optionId: "id_tryout",
    optionLabel: (item) => item.judul,
    note: "Hanya tryout khusus booster: tryout yang sudah dipakai kelas reguler akan ditolak.",
    columns: [
      ["Judul", (row) => row.judul],
      ["Jumlah Soal", (row) => row.jumlah_soal ?? "-"],
      ["Durasi (menit)", (row) => row.durasi ?? "-"],
      ["Akses", (row) =>
        row.access_start_at || row.access_end_at
          ? `${formatDate(row.access_start_at)} – ${formatDate(row.access_end_at)}`
          : "-"],
    ],
  },
};

const RelasiTab = ({ idBooster, jenis }) => {
  const cfg = RELASI[jenis];
  const [rows, setRows] = useState([]);
  const [options, setOptions] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isCurrentRequest = true;
    setIsLoading(true);
    Api.get(`/booster/${idBooster}/${jenis}`)
      .then((response) => isCurrentRequest && setRows(response.data?.data || []))
      .catch((requestError) => {
        console.error(`Gagal memuat ${jenis} booster:`, requestError);
        toast.error(getErrorMessage(requestError, `Gagal memuat ${cfg.label.toLowerCase()} booster.`));
      })
      .finally(() => isCurrentRequest && setIsLoading(false));
    return () => {
      isCurrentRequest = false;
    };
  }, [idBooster, jenis, refreshKey, cfg.label]);

  useEffect(() => {
    Api.get(cfg.optionsUrl)
      .then((response) => setOptions(response.data?.data || []))
      .catch((requestError) => console.error(`Gagal memuat pilihan ${jenis}:`, requestError));
  }, [cfg.optionsUrl, jenis]);

  const usedIds = new Set(rows.map((row) => String(row[cfg.key])));
  const availableOptions = options.filter((item) => !usedIds.has(String(item[cfg.optionId])));

  const handleAdd = async () => {
    if (!selectedId) return;
    setIsSaving(true);
    try {
      await Api.post(`/booster/${idBooster}/${jenis}`, { [cfg.key]: [Number(selectedId)] });
      toast.success(`${cfg.label} berhasil ditambahkan ke booster.`);
      setSelectedId("");
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      console.error(`Gagal menambahkan ${jenis}:`, requestError);
      toast.error(getErrorMessage(requestError, `Gagal menambahkan ${cfg.label.toLowerCase()}.`));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (row) => {
    const nama = row.nama || row.judul || cfg.label;
    ConfirmToast(`Keluarkan ${cfg.label.toLowerCase()} "${nama}" dari booster?`, async () => {
      try {
        await Api.delete(`/booster/${jenis}/${row[cfg.rowId]}`);
        toast.success(`${cfg.label} berhasil dikeluarkan.`);
        setRefreshKey((key) => key + 1);
      } catch (requestError) {
        console.error(`Gagal mengeluarkan ${jenis}:`, requestError);
        toast.error(getErrorMessage(requestError, `Gagal mengeluarkan ${cfg.label.toLowerCase()}.`));
      }
    });
  };

  return (
    <div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
          aria-label={`Pilih ${cfg.label.toLowerCase()}`}
          placeholder={`Pilih ${cfg.label.toLowerCase()}...`}
          className="sm:!w-96"
        >
          <option value="">Pilih {cfg.label.toLowerCase()}...</option>
          {availableOptions.map((item) => (
            <option key={item[cfg.optionId]} value={item[cfg.optionId]}>
              {cfg.optionLabel(item)}
            </option>
          ))}
        </Select>
        <Button icon={<FiPlus />} onClick={handleAdd} loading={isSaving} disabled={!selectedId}>
          {isSaving ? "Menyimpan…" : `Tambah ${cfg.label}`}
        </Button>
      </div>
      {cfg.note && <Alert tone="warning" title={cfg.note} className="mb-3" />}

      <div className="overflow-hidden rounded-xl border border-line">
        {isLoading ? (
          <TableSkeleton rows={4} columns={[{ key: "no", header: "No" }, ...cfg.columns.map(([title]) => ({ key: title, header: title })), { key: "aksi", header: "Aksi" }]} />
        ) : (
          <>
            <Table maxHeight="55vh">
              <thead>
                <tr>
                  <Th align="center" className="w-12">No</Th>
                  {cfg.columns.map(([title]) => (
                    <Th key={title}>{title}</Th>
                  ))}
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <Tr key={row[cfg.rowId]}>
                    <Td muted className="text-center tabular-nums">{index + 1}</Td>
                    {cfg.columns.map(([title, render]) => (
                      <Td key={title}>{render(row)}</Td>
                    ))}
                    <Td className="text-right">
                      <IconButton label={`Keluarkan ${cfg.label.toLowerCase()}`} tone="danger" onClick={() => handleDelete(row)}>
                        <FiTrash2 />
                      </IconButton>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            {rows.length === 0 && <EmptyState title={`Belum ada ${cfg.label.toLowerCase()}`} description={`Belum ada ${cfg.label.toLowerCase()} pada booster ini.`} />}
          </>
        )}
      </div>
    </div>
  );
};

export default RelasiTab;
