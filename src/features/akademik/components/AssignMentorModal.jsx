import { useEffect, useState, useMemo } from "react";
import { FiUserPlus } from "react-icons/fi";
import { FormHeader, FormFooter, SearchInput, Button, Table, Th, Td, Tr, TableSkeleton, EmptyState, cn } from "../../../components/ui";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";

const AssignMentorModal = ({ onClose, onSave, excludedIds = [] }) => {
  const [mentorList, setMentorList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  // =========================
  // FETCH SEMUA MENTOR
  // =========================
  const fetchMentor = async () => {
    setLoading(true);

    try {
      // Sesuaikan endpoint ini dengan endpoint list mentor Anda
      const res = await Api.get(`/mentor?page=1&limit=999`);

      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
          ? res.data.data
          : [];

      setMentorList(list);
    } catch (err) {
      console.error("Gagal fetch daftar mentor:", err);

      toast.error("Gagal memuat daftar mentor.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentor();
  }, []);

  // =========================
  // EXCLUDED MENTOR
  // =========================
  const excludedIdSet = useMemo(() => new Set(excludedIds), [excludedIds]);

  const availableMentor = useMemo(() => {
    return mentorList.filter((mentor) => !excludedIdSet.has(mentor.id_user));
  }, [mentorList, excludedIdSet]);

  // =========================
  // SEARCH
  // =========================
  const filteredMentor = useMemo(() => {
    const keyword = searchTerm.toLowerCase();

    return availableMentor.filter((mentor) => {
      return (
        mentor.nama?.toLowerCase().includes(keyword) ||
        mentor.email?.toLowerCase().includes(keyword) ||
        mentor.no_hp?.toLowerCase().includes(keyword)
      );
    });
  }, [availableMentor, searchTerm]);

  // =========================
  // SELECT ALL
  // =========================
  const isAllSelected =
    filteredMentor.length > 0 &&
    filteredMentor.every((mentor) => selectedIds.includes(mentor.id_user));

  const handleSelectAll = () => {
    const ids = filteredMentor.map((mentor) => mentor.id_user);

    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...ids])]);
    }
  };

  // =========================
  // TOGGLE
  // =========================
  const handleToggle = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // =========================
  // SAVE
  // =========================
  const handleSave = async () => {
    if (selectedIds.length === 0) {
      toast.warn("Pilih minimal satu mentor.");
      return;
    }

    setSaving(true);

    try {
      await onSave(selectedIds);
    } finally {
      setSaving(false);
    }
  };

  const toTitleCase = (str) =>
    str
      ?.toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  return (
    <div>
      <FormHeader icon={<FiUserPlus size={22} />} eyebrow="Mentor" title="Assign mentor ke kelas" description="Centang yang ingin ditambahkan." />
      <SearchInput
        className="mb-3"
        placeholder="Cari nama, email, atau no HP…"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        onClear={() => setSearchTerm("")}
      />

      {loading ? (
        <div className="overflow-hidden rounded-xl border border-line">
          <TableSkeleton rows={6} columns={["", "No", "Nama", "Email", "No HP"].map((h, i) => ({ key: h === "No" ? "no" : i, header: h }))} />
        </div>
      ) : filteredMentor.length === 0 ? (
        <EmptyState title="Tidak ada mentor yang bisa di-assign" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <Table maxHeight={420}>
            <thead>
              <tr>
                <Th align="center" className="w-10">
                  <input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} aria-label="Pilih semua" className="h-4 w-4 cursor-pointer accent-[#a16207]" />
                </Th>
                <Th align="center">No</Th>
                <Th>Nama</Th>
                <Th>Email</Th>
                <Th>No HP</Th>
              </tr>
            </thead>
            <tbody>
              {filteredMentor.map((mentor, index) => {
                const id = mentor.id_user;
                const isSelected = selectedIds.includes(id);
                return (
                  <Tr key={id} className={cn("cursor-pointer", isSelected && "bg-accent-50 hover:bg-accent-50")} onClick={() => handleToggle(id)}>
                    <Td className="text-center">
                      <input type="checkbox" checked={isSelected} onChange={() => {}} className="h-4 w-4 cursor-pointer accent-[#a16207]" />
                    </Td>
                    <Td muted className="text-center tabular-nums">{index + 1}</Td>
                    <Td className="whitespace-nowrap font-semibold">{toTitleCase(mentor.nama)}</Td>
                    <Td className="whitespace-nowrap text-fg-muted">{mentor.email}</Td>
                    <Td className="whitespace-nowrap tabular-nums text-fg-muted">{mentor.no_hp || "-"}</Td>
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
            <span className="font-mono font-bold text-fg">{selectedIds.length}</span> mentor dipilih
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

export default AssignMentorModal;
