// AssignModulModal.jsx
import { useEffect, useState, useMemo } from "react";
import { FiBookOpen } from "react-icons/fi";
import { FormHeader, FormFooter, SearchInput, Button, Badge, Table, Th, Td, Tr, TableSkeleton, EmptyState, cn } from "../../../components/ui";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";

const AssignModulModal = ({
  onClose,
  onSave,
  excludedIds = [],
  excludedTitles = [],
}) => {
  const [modulList, setModulList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  const fetchModul = async () => {
    setLoading(true);
    try {
      // NOTE: asumsi endpoint list semua modul. Sesuaikan jika berbeda.
      const res = await Api.get(`/modul`);
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      setModulList(list);
    } catch (err) {
      console.error("Gagal fetch daftar modul:", err);
      toast.error("Gagal memuat daftar modul.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModul();
  }, []);

  const excludedTitleSet = useMemo(
    () => new Set(excludedTitles.map((t) => t?.toLowerCase().trim())),
    [excludedTitles]
  );

  const availableModul = useMemo(() => {
    return modulList.filter((m) => {
      const excludedById =
        m.id_modul != null && excludedIds.includes(m.id_modul);
      const excludedByTitle = excludedTitleSet.has(
        m.judul?.toLowerCase().trim()
      );
      return !excludedById && !excludedByTitle;
    });
  }, [modulList, excludedIds, excludedTitleSet]);

  const filteredModul = useMemo(() => {
    return availableModul.filter((m) =>
      m.judul?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [availableModul, searchTerm]);

  const isAllSelected =
    filteredModul.length > 0 &&
    filteredModul.every((m) => selectedIds.includes(m.id_modul));

  const handleSelectAll = () => {
    const ids = filteredModul.map((m) => m.id_modul);
    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...ids])]);
    }
  };

  const handleToggle = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (selectedIds.length === 0) {
      toast.warn("Pilih minimal satu modul.");
      return;
    }
    setSaving(true);
    try {
      await onSave(selectedIds);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <FormHeader icon={<FiBookOpen size={22} />} eyebrow="Modul" title="Assign modul ke kelas" description="Centang yang ingin ditambahkan." />
      <SearchInput
        className="mb-3"
        placeholder="Cari judul modul…"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        onClear={() => setSearchTerm("")}
      />

      {loading ? (
        <div className="overflow-hidden rounded-xl border border-line">
          <TableSkeleton rows={6} columns={["", "No", "Judul", "Owner", "Status"].map((h, i) => ({ key: h === "No" ? "no" : i, header: h }))} />
        </div>
      ) : filteredModul.length === 0 ? (
        <EmptyState title="Tidak ada modul yang bisa di-assign" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <Table maxHeight={420}>
            <thead>
              <tr>
                <Th align="center" className="w-10">
                  <input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} aria-label="Pilih semua" className="h-4 w-4 cursor-pointer accent-[#a16207]" />
                </Th>
                <Th align="center">No</Th>
                <Th>Judul</Th>
                <Th align="center">Owner</Th>
                <Th align="center">Status</Th>
              </tr>
            </thead>
            <tbody>
              {filteredModul.map((modul, index) => {
                const id = modul.id_modul;
                const isSelected = selectedIds.includes(id);
                return (
                  <Tr key={id} className={cn("cursor-pointer", isSelected && "bg-accent-50 hover:bg-accent-50")} onClick={() => handleToggle(id)}>
                    <Td className="text-center">
                      <input type="checkbox" checked={isSelected} onChange={() => {}} className="h-4 w-4 cursor-pointer accent-[#a16207]" />
                    </Td>
                    <Td muted className="text-center tabular-nums">{index + 1}</Td>
                    <Td className="font-semibold">{modul.judul}</Td>
                    <Td className="text-center capitalize text-fg-muted">{modul.owner}</Td>
                    <Td className="text-center"><Badge tone={{ open: "success", hold: "warning", close: "danger" }[modul.visibility] || "neutral"} className="capitalize">{modul.visibility}</Badge></Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      )}

      <FormFooter
        note={
          <>
            <span className="font-mono font-bold text-fg">{selectedIds.length}</span> modul dipilih
          </>
        }
      >
        <Button variant="secondary" onClick={onClose}>
          Batal
        </Button>
        <Button onClick={handleSave} loading={saving}>
          {saving ? "Menyimpan…" : "Simpan"}
        </Button>
      </FormFooter>
    </div>
  );
};

export default AssignModulModal;
