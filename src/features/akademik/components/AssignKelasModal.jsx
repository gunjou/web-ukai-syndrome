import { useEffect, useState, useMemo } from "react"; // Tambah useMemo
import Api from "../../../services/Api";
import { FiPlusSquare, FiX } from "react-icons/fi";
import {
  FormHeader, SearchInput, FilterSelect, Button, IconButton, Badge, paketTone,
  Table, Th, Td, Tr, TableSkeleton, EmptyState, cn, ModalShell
} from "../../../components/ui";
import { toast } from "../../../components/ui/Notify";

const AssignKelasModal = ({
  show,
  onClose,
  onSave,
  idModul,
  idMentor,
  mode,
}) => {
  const [kelasList, setKelasList] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // --- STATE FILTER BARU ---
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("");

  const idTarget = mode === "mentor" ? idMentor : idModul;

  useEffect(() => {
    if (show) {
      fetchKelas();
    } else {
      setSelectedIds([]);
      setSearchTerm(""); // Reset filter saat tutup
      setSelectedBatch("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const fetchKelas = async () => {
    if (!idTarget) return;
    setLoading(true);
    try {
      let url =
        mode === "modul"
          ? `/modul/kelas-tersedia/${idTarget}`
          : `/mentor-kelas/kelas-tersedia/${idTarget}`;

      const res = await Api.get(url);
      setKelasList(res.data.data || []);
    } catch (err) {
      toast.error("Gagal memuat data kelas.");
    } finally {
      setLoading(false);
    }
  };

  // --- LOGIKA FILTERING ---
  const filteredKelas = useMemo(() => {
    return kelasList.filter((k) => {
      const matchSearch = k.nama_kelas
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchBatch = selectedBatch === "" || k.nama_batch === selectedBatch;
      return matchSearch && matchBatch;
    });
  }, [kelasList, searchTerm, selectedBatch]);

  // --- LOGIKA BATCH OPTIONS ---
  const batchOptions = useMemo(() => {
    const batches = kelasList.map((k) => k.nama_batch);
    return [...new Set(batches)].sort();
  }, [kelasList]);

  // Pilih Semua hanya untuk yang tampil (filtered)
  const isAllFilteredSelected =
    filteredKelas.length > 0 &&
    filteredKelas.every((k) => selectedIds.includes(k.id_paketkelas));

  const handleSelectAllFiltered = () => {
    if (isAllFilteredSelected) {
      // Hapus hanya yang ada di list terfilter dari selection
      const filteredIds = filteredKelas.map((k) => k.id_paketkelas);
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      // Tambahkan yang ada di list terfilter ke selection
      const filteredIds = filteredKelas.map((k) => k.id_paketkelas);
      setSelectedIds((prev) => [...new Set([...prev, ...filteredIds])]);
    }
  };

  const handleCheckboxChange = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSave = async () => {
    if (selectedIds.length === 0) {
      toast.warn("Pilih minimal satu kelas!");
      return;
    }
    setSaving(true);
    try {
      await onSave(selectedIds, mode);
      onClose();
    } catch (err) {
      toast.error("Gagal assign kelas.");
    } finally {
      setSaving(false);
    }
  };

  if (!show) return null;

  return (
    <ModalShell bare nested size="xl" onClose={onClose}>
      <div role="dialog" aria-modal="true" className="relative flex min-h-0 flex-1 flex-col">
        <IconButton label="Tutup" onClick={onClose} className="absolute right-4 top-4 border-transparent">
          <FiX />
        </IconButton>

        <div className="px-6 pt-6">
          <FormHeader
            icon={<FiPlusSquare size={22} />}
            eyebrow={mode === "modul" ? "Modul" : "Mentor"}
            title={mode === "modul" ? "Assign kelas ke modul" : "Assign kelas ke mentor"}
            description="Centang kelas yang ingin ditambahkan."
          />
        </div>

        {loading ? (
          <div className="overflow-hidden rounded-xl border border-line mx-6">
            <TableSkeleton
              rows={6}
              columns={["", "Nama Kelas", "Paket", "Batch", "Modul", "Peserta", "Mentor"].map((h, i) => ({ key: h === "Aksi" ? "aksi" : h === "No" ? "no" : i, header: h, align: i > 3 ? "center" : undefined }))}
            />
          </div>
        ) : kelasList.length === 0 ? (
          <EmptyState title="Tidak ada kelas tersedia" />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col px-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <SearchInput
                className="min-w-[200px] flex-1"
                placeholder="Cari nama kelas…"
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
              <Button variant="secondary" onClick={handleSelectAllFiltered}>
                {isAllFilteredSelected ? "Batalkan semua" : "Pilih semua"}
              </Button>
            </div>

            <div className="min-h-0 overflow-hidden rounded-xl border border-line">
              <Table maxHeight={400}>
                <thead>
                  <tr>
                    <Th align="center" className="w-10">
                      <input
                        type="checkbox"
                        checked={isAllFilteredSelected}
                        onChange={handleSelectAllFiltered}
                        aria-label="Pilih semua"
                        className="h-4 w-4 cursor-pointer accent-[#a16207]"
                      />
                    </Th>
                    <Th>Nama Kelas</Th>
                    <Th>Paket</Th>
                    <Th>Batch</Th>
                    <Th align="center">Modul</Th>
                    <Th align="center">Peserta</Th>
                    <Th align="center">Mentor</Th>
                  </tr>
                </thead>
                <tbody>
                  {filteredKelas.map((kelas) => {
                    const isChecked = selectedIds.includes(kelas.id_paketkelas);
                    return (
                      <Tr
                        key={kelas.id_paketkelas}
                        className={cn("cursor-pointer", isChecked && "bg-accent-50 hover:bg-accent-50")}
                        onClick={() => handleCheckboxChange(kelas.id_paketkelas)}
                      >
                        <Td className="text-center">
                          <input type="checkbox" checked={isChecked} onChange={() => {}} className="h-4 w-4 cursor-pointer accent-[#a16207]" />
                        </Td>
                        <Td className="font-semibold">{kelas.nama_kelas}</Td>
                        <Td>
                          <Badge tone={paketTone(kelas.nama_paket)}>{kelas.nama_paket}</Badge>
                        </Td>
                        <Td className="whitespace-nowrap text-fg-muted">{kelas.nama_batch}</Td>
                        <Td className="text-center tabular-nums">{kelas.total_modul}</Td>
                        <Td className="text-center tabular-nums">{kelas.total_peserta}</Td>
                        <Td className="text-center tabular-nums">{kelas.total_mentor}</Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </Table>
              {filteredKelas.length === 0 && <EmptyState title="Tidak ditemukan" description="Coba kata kunci atau batch lain." />}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4">
          <p className="text-[13px] text-fg-muted">
            <span className="font-mono font-bold text-fg">{selectedIds.length}</span> kelas dipilih
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button onClick={handleSave} loading={saving}>
              {saving ? "Menyimpan…" : "Simpan perubahan"}
            </Button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

export default AssignKelasModal;
