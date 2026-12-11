// ListModulModal.jsx
import { useEffect, useState, useRef, useMemo } from "react";
import { FiTrash2, FiPlus, FiBook } from "react-icons/fi";
import {
  FormHeader, FormFooter, SearchInput, FilterSelect, Button, IconButton, Badge,
  Table, Th, Td, Tr, TableSkeleton, EmptyState, cn, ModalShell
} from "../../../components/ui";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import AssignModulModal from "./AssignModulModal.jsx";

const KelasModulModal = ({ idTarget, namaTarget, onRefresh }) => {
  const [modulData, setModulData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAssignModal, setShowAssignModal] = useState(false);

  // --- STATE FILTER ---
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [selectedIds, setSelectedIds] = useState([]);
  const selectAllRef = useRef(null);

  const fetchKelas = async () => {
    if (!idTarget) return;
    setLoading(true);
    try {
      const res = await Api.get(`/paket-kelas/modul/${idTarget}`);
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      setModulData(list);
      setSelectedIds([]);
    } catch (err) {
      console.error("Gagal fetch list modul:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKelas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idTarget]);

  // --- LOGIKA FILTERING ---
  const filteredData = useMemo(() => {
    return modulData.filter((m) => {
      const matchSearch = m.judul
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchStatus =
        selectedStatus === "" || m.visibility === selectedStatus;
      return matchSearch && matchStatus;
    });
  }, [modulData, searchTerm, selectedStatus]);

  // --- LOGIKA STATUS OPTIONS ---
  const statusOptions = useMemo(() => {
    const statuses = modulData.map((m) => m.visibility);
    return [...new Set(statuses)].sort();
  }, [modulData]);

  // --- SELECT LOGIC (FILTERED) ---
  const isAllFilteredSelected =
    filteredData.length > 0 &&
    filteredData.every((m) => selectedIds.includes(m.id_modulkelas));

  const isIndeterminate = selectedIds.length > 0 && !isAllFilteredSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredData.map((m) => m.id_modulkelas);
    if (isAllFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...filteredIds])]);
    }
  };

  const handleCheckboxChange = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // BULK DELETE
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      toast.warn("Pilih minimal satu data.");
      return;
    }

    ConfirmToast(
      `Yakin ingin menghapus ${selectedIds.length} modul terpilih?`,
      async () => {
        try {
          await Promise.all(
            selectedIds.map((id) => Api.delete(`/paket-kelas/modul/${id}`))
          );
          toast.success("Modul berhasil dihapus.");
          setSelectedIds([]);
          fetchKelas();
          onRefresh?.();
        } catch (err) {
          toast.error("Gagal menghapus beberapa modul.");
        }
      }
    );
  };

  const handleDelete = (id_modulkelas) => {
    ConfirmToast(`Yakin ingin menghapus modul untuk kelas ini?`, async () => {
      try {
        await Api.delete(`/paket-kelas/modul/${id_modulkelas}`);
        toast.success(`Modul untuk kelas ini berhasil dihapus.`);
        fetchKelas();
        onRefresh?.();
      } catch (err) {
        toast.error(`Gagal menghapus modul.`);
        console.error(err);
      }
    });
  };

  const handleSaveAssign = async (idModulList) => {
    if (!idTarget) return;
    try {
      await Api.post(`/modul/assign-modul/${idTarget}`, {
        id_modul: idModulList,
      });
      toast.success("Modul berhasil di-assign.");
      setShowAssignModal(false);
      fetchKelas();
      onRefresh?.();
    } catch (err) {
      toast.error("Gagal assign modul.");
    }
  };

  const toTitleCase = (str) =>
    str
      ?.toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  return (
    <div className="relative">
      <FormHeader
        icon={<FiBook size={22} />}
        eyebrow="Modul kelas"
        title={namaTarget}
        description={loading ? "Memuat…" : `${modulData.length} modul ter-assign`}
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput
          className="min-w-[180px] flex-1"
          placeholder="Cari judul modul…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onClear={() => setSearchTerm("")}
        />
        <FilterSelect label="Status" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
          <option value="">Semua</option>
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </FilterSelect>
      </div>

      {loading ? (
        <div className="overflow-hidden rounded-xl border border-line">
          <TableSkeleton rows={6} columns={["", "No", "Judul", "Owner", "Deskripsi", "Status", "Aksi"].map((h, i) => ({ key: h === "Aksi" ? "aksi" : h === "No" ? "no" : i, header: h }))} />
        </div>
      ) : modulData.length === 0 ? (
        <EmptyState title="Belum ada modul" description="Klik Assign modul untuk menambahkan." />
      ) : (
        <>
          <div className="mb-2 flex h-10 items-center">
            {selectedIds.length > 0 ? (
              <div className="flex w-full items-center justify-between rounded-xl bg-ink py-1.5 pl-4 pr-1.5 text-white">
                <span className="text-[13px] font-semibold">
                  <span className="mr-1 font-mono text-accent">{selectedIds.length}</span> modul terpilih
                </span>
                <Button variant="danger" size="sm" icon={<FiTrash2 />} onClick={handleBulkDelete}>
                  Hapus terpilih
                </Button>
              </div>
            ) : (
              <p className="text-xs text-fg-subtle">Centang baris untuk menghapus beberapa modul sekaligus.</p>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-line">
            <Table maxHeight={400}>
              <thead>
                <tr>
                  <Th align="center" className="w-10">
                    <input
                      type="checkbox"
                      ref={selectAllRef}
                      checked={isAllFilteredSelected}
                      onChange={handleSelectAllFiltered}
                      aria-label="Pilih semua"
                      className="h-4 w-4 cursor-pointer accent-[#a16207]"
                    />
                  </Th>
                  <Th align="center">No</Th>
                  <Th>Judul</Th>
                  <Th align="center">Owner</Th>
                  <Th>Deskripsi</Th>
                  <Th align="center">Status</Th>
                  <Th align="center">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((modul, index) => {
                  const id = modul.id_modulkelas;
                  const isSelected = selectedIds.includes(id);
                  return (
                    <Tr key={id ?? index} className={cn("cursor-pointer", isSelected && "bg-accent-50 hover:bg-accent-50")} onClick={() => handleCheckboxChange(id)}>
                      <Td className="text-center">
                        <input type="checkbox" checked={isSelected} onChange={() => {}} className="h-4 w-4 cursor-pointer accent-[#a16207]" />
                      </Td>
                      <Td muted className="text-center tabular-nums">{index + 1}</Td>
                      <Td className="font-semibold">{toTitleCase(modul.judul)}</Td>
                      <Td className="text-center capitalize"><span className={modul.owner === "admin" ? "font-bold" : "text-fg-muted"}>{modul.owner}</span></Td>
                      <Td className="max-w-[260px] text-fg-muted">{modul.deskripsi}</Td>
                      <Td className="text-center"><Badge tone={{ open: "success", hold: "warning", close: "danger" }[modul.visibility] || "neutral"} className="capitalize">{modul.visibility}</Badge></Td>
                      <Td className="text-center">
                        <IconButton
                          label="Hapus"
                          tone="danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(id);
                          }}
                        >
                          <FiTrash2 size={14} />
                        </IconButton>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            {filteredData.length === 0 && <EmptyState title="Tidak ditemukan" description="Coba kata kunci atau filter lain." />}
          </div>
        </>
      )}

      <FormFooter note={`Menampilkan ${filteredData.length} dari ${modulData.length} modul`}>
        <Button icon={<FiPlus />} onClick={() => setShowAssignModal(true)}>
          Assign modul
        </Button>
      </FormFooter>

      {showAssignModal && (
        <ModalShell nested size="xl" onClose={() => setShowAssignModal(false)}>
            <AssignModulModal
              onClose={() => setShowAssignModal(false)}
              onSave={handleSaveAssign}
              excludedIds={modulData.map((m) => m.id_modul)}
              excludedTitles={modulData.map((m) => m.judul)}
            />
        </ModalShell>
      )}
    </div>
  );
};

export default KelasModulModal;
