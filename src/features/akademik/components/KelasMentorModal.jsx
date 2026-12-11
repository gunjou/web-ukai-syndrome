import { useEffect, useState, useMemo, useRef } from "react";
import { FiTrash2, FiPlus, FiUserCheck } from "react-icons/fi";
import {
  FormHeader, FormFooter, SearchInput, Button, IconButton,
  Table, Th, Td, Tr, TableSkeleton, EmptyState, cn, ModalShell
} from "../../../components/ui";
import Api from "../../../services/Api";
import { toast } from "../../../components/ui/Notify";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import AssignMentorModal from "./AssignMentorModal.jsx";

const KelasMentorModal = ({ idTarget, namaTarget, onRefresh }) => {
  const [mentorData, setMentorData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAssignModal, setShowAssignModal] = useState(false);

  // Filter
  const [searchTerm, setSearchTerm] = useState("");

  // Selected mentor untuk bulk delete
  const [selectedIds, setSelectedIds] = useState([]);
  const selectAllRef = useRef(null);

  const fetchMentor = async () => {
    if (!idTarget) return;

    setLoading(true);

    try {
      const res = await Api.get(`/paket-kelas/mentor/${idTarget}`);

      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
          ? res.data.data
          : [];

      setMentorData(list);
      setSelectedIds([]);
    } catch (err) {
      console.error("Gagal fetch list mentor:", err);
      toast.error("Gagal memuat daftar mentor.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idTarget]);

  // =========================
  // FILTER
  // =========================
  const filteredData = useMemo(() => {
    return mentorData.filter((mentor) => {
      const keyword = searchTerm.toLowerCase();

      return (
        mentor.nama?.toLowerCase().includes(keyword) ||
        mentor.email?.toLowerCase().includes(keyword) ||
        mentor.no_hp?.toLowerCase().includes(keyword)
      );
    });
  }, [mentorData, searchTerm]);

  // =========================
  // SELECT
  // =========================
  const isAllFilteredSelected =
    filteredData.length > 0 &&
    filteredData.every((mentor) => selectedIds.includes(mentor.id_mentorkelas));

  const isIndeterminate = selectedIds.length > 0 && !isAllFilteredSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredData.map((mentor) => mentor.id_mentorkelas);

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

  // =========================
  // DELETE SATU
  // =========================
  const handleDelete = (id_mentorkelas) => {
    ConfirmToast(`Yakin ingin menghapus mentor dari kelas ini?`, async () => {
      try {
        await Api.delete(`/paket-kelas/mentor/${id_mentorkelas}`);

        toast.success("Mentor berhasil dihapus dari kelas.");

        fetchMentor();
        onRefresh?.();
      } catch (err) {
        toast.error("Gagal menghapus mentor.");
        console.error(err);
      }
    });
  };

  // =========================
  // BULK DELETE
  // =========================
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      toast.warn("Pilih minimal satu mentor.");
      return;
    }

    ConfirmToast(
      `Yakin ingin menghapus ${selectedIds.length} mentor terpilih dari kelas ini?`,
      async () => {
        try {
          await Promise.all(
            selectedIds.map((id) => Api.delete(`/paket-kelas/mentor/${id}`)),
          );

          toast.success(`${selectedIds.length} mentor berhasil dihapus.`);

          setSelectedIds([]);
          fetchMentor();
          onRefresh?.();
        } catch (err) {
          toast.error("Gagal menghapus beberapa mentor.");
          console.error(err);
        }
      },
    );
  };

  // =========================
  // ASSIGN MENTOR
  // =========================
  const handleSaveAssign = async (idMentorList) => {
    if (!idTarget) return;

    try {
      await Api.post(`/mentor-kelas/assign-mentor/${idTarget}`, {
        id_mentor: idMentorList,
      });
      console.log(idMentorList);

      toast.success("Mentor berhasil di-assign.");

      setShowAssignModal(false);

      fetchMentor();
      onRefresh?.();
    } catch (err) {
      toast.error("Gagal assign mentor.");
      console.error(err);
    }
  };

  // =========================
  // TITLE CASE
  // =========================
  const toTitleCase = (str) =>
    str
      ?.toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  return (
    <div className="relative">
      <FormHeader
        icon={<FiUserCheck size={22} />}
        eyebrow="Mentor kelas"
        title={namaTarget}
        description={loading ? "Memuat…" : `${mentorData.length} mentor ter-assign`}
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput
          className="min-w-[180px] flex-1"
          placeholder="Cari mentor…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onClear={() => setSearchTerm("")}
        />
      </div>

      {loading ? (
        <div className="overflow-hidden rounded-xl border border-line">
          <TableSkeleton rows={6} columns={["", "No", "Nama", "Email", "No HP", "Aksi"].map((h, i) => ({ key: h === "Aksi" ? "aksi" : h === "No" ? "no" : i, header: h }))} />
        </div>
      ) : mentorData.length === 0 ? (
        <EmptyState title="Belum ada mentor" description="Klik Assign mentor untuk menambahkan." />
      ) : (
        <>
          <div className="mb-2 flex h-10 items-center">
            {selectedIds.length > 0 ? (
              <div className="flex w-full items-center justify-between rounded-xl bg-ink py-1.5 pl-4 pr-1.5 text-white">
                <span className="text-[13px] font-semibold">
                  <span className="mr-1 font-mono text-accent">{selectedIds.length}</span> mentor terpilih
                </span>
                <Button variant="danger" size="sm" icon={<FiTrash2 />} onClick={handleBulkDelete}>
                  Hapus terpilih
                </Button>
              </div>
            ) : (
              <p className="text-xs text-fg-subtle">Centang baris untuk menghapus beberapa mentor sekaligus.</p>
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
                  <Th>Nama</Th>
                  <Th>Email</Th>
                  <Th>No HP</Th>
                  <Th align="center">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((mentor, index) => {
                  const id = mentor.id_mentorkelas;
                  const isSelected = selectedIds.includes(id);
                  return (
                    <Tr key={id ?? index} className={cn("cursor-pointer", isSelected && "bg-accent-50 hover:bg-accent-50")} onClick={() => handleCheckboxChange(id)}>
                      <Td className="text-center">
                        <input type="checkbox" checked={isSelected} onChange={() => {}} className="h-4 w-4 cursor-pointer accent-[#a16207]" />
                      </Td>
                      <Td muted className="text-center tabular-nums">{index + 1}</Td>
                      <Td className="whitespace-nowrap font-semibold">{toTitleCase(mentor.nama)}</Td>
                      <Td className="whitespace-nowrap text-fg-muted">{mentor.email}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-fg-muted">{mentor.no_hp || "-"}</Td>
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

      <FormFooter note={`Menampilkan ${filteredData.length} dari ${mentorData.length} mentor`}>
        <Button icon={<FiPlus />} onClick={() => setShowAssignModal(true)}>
          Assign mentor
        </Button>
      </FormFooter>

      {showAssignModal && (
        <ModalShell nested size="lg" onClose={() => setShowAssignModal(false)}>
            <AssignMentorModal
              onClose={() => setShowAssignModal(false)}
              onSave={handleSaveAssign}
              excludedIds={mentorData.map((mentor) => mentor.id_user)}
            />
        </ModalShell>
      )}
    </div>
  );
};

export default KelasMentorModal;
