import { useEffect, useState, useRef, useMemo } from "react"; // Tambah useMemo
import { FiLayers, FiPlus, FiTrash2 } from "react-icons/fi";
import {
  FormHeader, FormFooter, SearchInput, FilterSelect, Button, IconButton, Badge, paketTone,
  Table, Th, Td, Tr, TableSkeleton, EmptyState, cn,
} from "../../../components/ui";
import Api from "../../../services/Api";
import AssignKelasModal from "./AssignKelasModal.jsx";
import { toast } from "../../../components/ui/Notify";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";

const ListKelasModal = ({ mode, idTarget, title, onRefresh }) => {
  const [kelasData, setKelasData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAssignModal, setShowAssignModal] = useState(false);

  // --- STATE FILTER BARU ---
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("");

  const [selectedIds, setSelectedIds] = useState([]);
  const selectAllRef = useRef(null);

  const prefix = mode === "mentor" ? "mentor-kelas" : "modul";

  const fetchKelas = async () => {
    if (!idTarget) return;
    setLoading(true);
    try {
      const res = await Api.get(`/${prefix}/list-kelas/${idTarget}`);
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
          ? res.data.data
          : [];
      setKelasData(list);
      setSelectedIds([]);
    } catch (err) {
      console.error("Gagal fetch list kelas:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKelas();
    // eslint-disable-next-line
  }, [idTarget]);

  // --- LOGIKA FILTERING ---
  const filteredData = useMemo(() => {
    return kelasData.filter((k) => {
      const matchSearch = k.nama_kelas
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchBatch = selectedBatch === "" || k.nama_batch === selectedBatch;
      return matchSearch && matchBatch;
    });
  }, [kelasData, searchTerm, selectedBatch]);

  // --- LOGIKA BATCH OPTIONS ---
  const batchOptions = useMemo(() => {
    const batches = kelasData.map((k) => k.nama_batch);
    return [...new Set(batches)].sort();
  }, [kelasData]);

  const getId = (kelas) =>
    mode === "mentor" ? kelas.id_mentorkelas : kelas.id_modulkelas;

  // --- SELECT LOGIC (FILTERED) ---
  const isAllFilteredSelected =
    filteredData.length > 0 &&
    filteredData.every((k) => selectedIds.includes(getId(k)));

  const isIndeterminate = selectedIds.length > 0 && !isAllFilteredSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredData.map((k) => getId(k));
    if (isAllFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...filteredIds])]);
    }
  };

  const handleCheckboxChange = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // BULK DELETE
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      toast.warn("Pilih minimal satu data.");
      return;
    }

    ConfirmToast(
      `Yakin ingin menghapus ${selectedIds.length} data terassign?`,
      async () => {
        try {
          await Promise.all(
            selectedIds.map((id) => Api.delete(`/${prefix}/kelas/${id}`)),
          );
          toast.success("Data berhasil dihapus.");
          setSelectedIds([]);
          fetchKelas();
          onRefresh?.();
        } catch (err) {
          toast.error("Gagal menghapus beberapa data.");
        }
      },
    );
  };

  const handleDelete = (id) => {
    ConfirmToast(`Yakin ingin menghapus data ini?`, async () => {
      try {
        await Api.delete(`/${prefix}/kelas/${id}`);
        toast.success("Data berhasil dihapus.");
        fetchKelas();
        onRefresh?.();
      } catch (err) {
        toast.error("Gagal menghapus data.");
      }
    });
  };

  const handleSaveAssign = async (ids) => {
    if (!idTarget) return;
    try {
      await Api.post(`/${prefix}/assign-kelas/${idTarget}`, {
        id_paketkelas: ids,
      });
      toast.success(`Kelas berhasil di-assign.`);
      setShowAssignModal(false);
      fetchKelas();
      onRefresh?.();
    } catch (err) {
      toast.error(`Gagal assign kelas.`);
    }
  };

  return (
    <div className="relative">
      <FormHeader
        icon={<FiLayers size={22} />}
        eyebrow={mode === "mentor" ? "Mentor" : "Modul"}
        title={title}
        description={`${kelasData.length} kelas ter-assign`}
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput
          className="min-w-[180px] flex-1"
          placeholder="Cari kelas…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onClear={() => setSearchTerm("")}
        />
        <FilterSelect label="Batch" value={selectedBatch} onChange={(e) => setSelectedBatch(e.target.value)}>
          <option value="">Semua</option>
          {batchOptions.map((batch) => (
            <option key={batch} value={batch}>
              {batch}
            </option>
          ))}
        </FilterSelect>
      </div>

      {loading ? (
        <div className="overflow-hidden rounded-xl border border-line">
            <TableSkeleton
              rows={6}
              columns={["", "No", "Nama Kelas", "Paket", "Batch", "Modul", "Peserta", "Mentor", "Aksi"].map((h, i) => ({ key: h === "Aksi" ? "aksi" : h === "No" ? "no" : i, header: h, align: i > 3 ? "center" : undefined }))}
            />
          </div>
      ) : kelasData.length === 0 ? (
        <EmptyState title="Belum ada kelas" description="Klik Assign kelas untuk menambahkan." />
      ) : (
        <>
          {/* Bilah aksi massal */}
          <div className="mb-2 flex h-10 items-center">
            {selectedIds.length > 0 ? (
              <div className="flex w-full items-center justify-between rounded-xl bg-ink py-1.5 pl-4 pr-1.5 text-white">
                <span className="text-[13px] font-semibold">
                  <span className="mr-1 font-mono text-accent">{selectedIds.length}</span> kelas terpilih
                </span>
                <Button variant="danger" size="sm" icon={<FiTrash2 />} onClick={handleBulkDelete}>
                  Hapus terpilih
                </Button>
              </div>
            ) : (
              <p className="text-xs text-fg-subtle">Centang baris untuk menghapus beberapa kelas sekaligus.</p>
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
                  <Th>Nama Kelas</Th>
                  <Th>Paket</Th>
                  <Th>Batch</Th>
                  <Th align="center">Modul</Th>
                  <Th align="center">Peserta</Th>
                  <Th align="center">Mentor</Th>
                  <Th align="center">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((kelas, index) => {
                  const id = getId(kelas);
                  const isSelected = selectedIds.includes(id);
                  return (
                    <Tr key={index} className={cn("cursor-pointer", isSelected && "bg-accent-50 hover:bg-accent-50")} onClick={() => handleCheckboxChange(id)}>
                      <Td className="text-center">
                        <input type="checkbox" checked={isSelected} onChange={() => {}} className="h-4 w-4 cursor-pointer accent-[#a16207]" />
                      </Td>
                      <Td muted className="text-center tabular-nums">{index + 1}</Td>
                      <Td className="font-semibold">{kelas.nama_kelas}</Td>
                      <Td>
                        <Badge tone={paketTone(kelas.nama_paket)}>{kelas.nama_paket}</Badge>
                      </Td>
                      <Td className="whitespace-nowrap text-fg-muted">{kelas.nama_batch}</Td>
                      <Td className="text-center tabular-nums">{kelas.total_modul}</Td>
                      <Td className="text-center tabular-nums">{kelas.total_peserta}</Td>
                      <Td className="text-center tabular-nums">{kelas.total_mentor}</Td>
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
            {filteredData.length === 0 && <EmptyState title="Tidak ditemukan" description="Coba kata kunci atau batch lain." />}
          </div>
        </>
      )}

      <FormFooter note={`Menampilkan ${filteredData.length} dari ${kelasData.length} kelas`}>
        <Button icon={<FiPlus />} onClick={() => setShowAssignModal(true)}>
          Assign kelas
        </Button>
      </FormFooter>

      {showAssignModal && (
        <AssignKelasModal
          show={showAssignModal}
          onClose={() => setShowAssignModal(false)}
          onSave={handleSaveAssign}
          {...(mode === "mentor" ? { idMentor: idTarget } : { idModul: idTarget })}
          mode={mode}
        />
      )}
    </div>
  );
};

export default ListKelasModal;
