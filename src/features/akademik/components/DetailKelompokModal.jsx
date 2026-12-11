import React, { useEffect, useRef, useState } from "react";
import { FiX, FiTrash2, FiUsers, FiUserPlus, FiUserMinus, FiRefreshCw } from "react-icons/fi";
import {
  Button, IconButton, SearchInput, Alert, Badge, Table, Th, Td, Tr, TableSkeleton, EmptyState, Skeleton, skeletonWidth, ModalShell
} from "../../../components/ui";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";

const getDetail = (payload) => {
  const data = payload?.data ?? payload;
  return data?.kelompok ?? data?.detail ?? data;
};

const getMembers = (detail) => {
  const members =
    detail?.anggota ??
    detail?.members ??
    detail?.daftar_anggota ??
    detail?.peserta;
  return Array.isArray(members) ? members : [];
};

const getBatchName = (detail) =>
  detail?.nama_batch ??
  detail?.batch?.nama_batch ??
  detail?.batch?.nama ??
  detail?.batch ??
  "-";

const getMemberClass = (member) => {
  const kelas = member?.nama_kelas ?? member?.kelas;
  if (typeof kelas === "string" || typeof kelas === "number") return kelas;
  return kelas?.nama_kelas ?? kelas?.nama ?? "-";
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getStatusLabel = (status) => {
  if (status === 1 || status === "1" || status === true) return "Aktif";
  if (status === 0 || status === "0" || status === false) return "Tidak aktif";
  return status ?? "-";
};

const DetailKelompokModal = ({ kelompokId, onClose, onGroupDeleted }) => {
  const [detail, setDetail] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [deletingMemberId, setDeletingMemberId] = useState(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [isBulkRemovingMembers, setIsBulkRemovingMembers] = useState(false);
  const [showAvailableMembers, setShowAvailableMembers] = useState(false);
  const [availableMembers, setAvailableMembers] = useState([]);
  const [availableSearchInput, setAvailableSearchInput] = useState("");
  const [availableSearch, setAvailableSearch] = useState("");
  const [availableLoading, setAvailableLoading] = useState(false);
  const [availableError, setAvailableError] = useState("");
  const [selectedParticipantIds, setSelectedParticipantIds] = useState([]);
  const [isAssigning, setIsAssigning] = useState(false);
  const [availableRetryKey, setAvailableRetryKey] = useState(0);
  const selectAllRef = useRef(null);
  const selectAllMembersRef = useRef(null);

  useEffect(() => {
    let isCurrentRequest = true;

    const fetchDetail = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await Api.get(
          `/kelompok/${encodeURIComponent(kelompokId)}`
        );
        if (isCurrentRequest) setDetail(getDetail(response.data));
      } catch (requestError) {
        if (!isCurrentRequest) return;
        console.error("Gagal mengambil detail kelompok:", requestError);
        setError(
          requestError.response?.data?.message ||
            "Gagal memuat detail kelompok. Silakan coba lagi."
        );
      } finally {
        if (isCurrentRequest) setIsLoading(false);
      }
    };

    fetchDetail();
    return () => {
      isCurrentRequest = false;
    };
  }, [kelompokId, retryKey]);

  const members = getMembers(detail || {});
  const status = getStatusLabel(detail?.status ?? detail?.status_kelompok);
  const availableParticipantIds = availableMembers.map((participant) =>
    String(participant.id_peserta)
  );
  const removableMemberIds = members
    .map((member) => member.id_kelompok_peserta ?? member.id_kelompokpeserta)
    .filter((id) => id != null)
    .map(String);
  const selectedRemovableMemberCount = removableMemberIds.filter((id) =>
    selectedMemberIds.includes(id)
  ).length;
  const areAllRemovableMembersSelected =
    removableMemberIds.length > 0 &&
    selectedRemovableMemberCount === removableMemberIds.length;
  const selectedAvailableCount = availableParticipantIds.filter((id) =>
    selectedParticipantIds.includes(id)
  ).length;
  const areAllAvailableSelected =
    availableParticipantIds.length > 0 &&
    selectedAvailableCount === availableParticipantIds.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate =
        selectedAvailableCount > 0 && !areAllAvailableSelected;
    }
  }, [selectedAvailableCount, areAllAvailableSelected]);

  useEffect(() => {
    if (selectAllMembersRef.current) {
      selectAllMembersRef.current.indeterminate =
        selectedRemovableMemberCount > 0 && !areAllRemovableMembersSelected;
    }
  }, [selectedRemovableMemberCount, areAllRemovableMembersSelected]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setAvailableSearch(availableSearchInput.trim());
    }, 350);
    return () => clearTimeout(timeoutId);
  }, [availableSearchInput]);

  useEffect(() => {
    if (!showAvailableMembers) return undefined;
    // Tunggu admin mengetik dulu, jangan tampilkan semua peserta
    if (!availableSearch) {
      setAvailableMembers([]);
      setAvailableLoading(false);
      setAvailableError("");
      return undefined;
    }
    let isCurrentRequest = true;
    const timeoutId = setTimeout(async () => {
      setAvailableLoading(true);
      setAvailableError("");
      try {
        const params = new URLSearchParams({ search: availableSearch });
        const response = await Api.get(
          `/kelompok/${encodeURIComponent(kelompokId)}/peserta-tersedia?${params}`
        );
        if (!isCurrentRequest) return;
        const payload = response.data;
        const data = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.data?.data)
          ? payload.data.data
          : [];
        setAvailableMembers(data);
      } catch (requestError) {
        if (!isCurrentRequest) return;
        console.error("Gagal mengambil peserta yang tersedia:", requestError);
        setAvailableError(
          requestError.response?.data?.message ||
            "Gagal memuat peserta yang tersedia."
        );
      } finally {
        if (isCurrentRequest) setAvailableLoading(false);
      }
    }, 200);

    return () => {
      isCurrentRequest = false;
      clearTimeout(timeoutId);
    };
  }, [showAvailableMembers, kelompokId, availableSearch, availableRetryKey]);

  const handleRemoveMember = (member) => {
    const membershipId =
      member.id_kelompok_peserta ?? member.id_kelompokpeserta;
    if (!membershipId) {
      toast.error("ID keanggotaan peserta tidak tersedia.");
      return;
    }

    ConfirmToast(
      `Keluarkan ${
        member.nama || member.email || "peserta"
      } dari kelompok ini?`,
      async () => {
        setDeletingMemberId(membershipId);
        try {
          await Api.delete(
            `/kelompok/peserta/${encodeURIComponent(membershipId)}`
          );
          toast.success("Peserta berhasil dikeluarkan dari kelompok.");
          setSelectedMemberIds((selected) =>
            selected.filter((id) => id !== String(membershipId))
          );
          setRetryKey((key) => key + 1);
        } catch (requestError) {
          console.error(
            "Gagal mengeluarkan peserta dari kelompok:",
            requestError
          );
          toast.error(
            requestError.response?.data?.message ||
              "Gagal mengeluarkan peserta dari kelompok. Silakan coba lagi."
          );
        } finally {
          setDeletingMemberId(null);
        }
      }
    );
  };

  const toggleMemberSelection = (membershipId) => {
    const id = String(membershipId);
    setSelectedMemberIds((selected) =>
      selected.includes(id)
        ? selected.filter((selectedId) => selectedId !== id)
        : [...selected, id]
    );
  };

  const toggleAllMembersSelection = () => {
    setSelectedMemberIds((selected) => {
      if (areAllRemovableMembersSelected) {
        return selected.filter((id) => !removableMemberIds.includes(id));
      }

      return [...new Set([...selected, ...removableMemberIds])];
    });
  };

  const handleRemoveSelectedMembers = () => {
    if (!selectedMemberIds.length || isBulkRemovingMembers) return;
    const selectedMembers = members.filter((member) =>
      selectedMemberIds.includes(
        String(
          member.id_kelompok_peserta ?? member.id_kelompokpeserta ?? ""
        )
      )
    );

    ConfirmToast(
      `Keluarkan ${selectedMembers.length} peserta terpilih dari kelompok ini?`,
      async () => {
        setIsBulkRemovingMembers(true);
        const results = await Promise.allSettled(
          selectedMembers.map((member) => {
            const membershipId =
              member.id_kelompok_peserta ?? member.id_kelompokpeserta;
            return Api.delete(
              `/kelompok/peserta/${encodeURIComponent(membershipId)}`
            );
          })
        );
        const successfulIds = results.flatMap((result, index) =>
          result.status === "fulfilled"
            ? [
                String(
                  selectedMembers[index].id_kelompok_peserta ??
                    selectedMembers[index].id_kelompokpeserta
                ),
              ]
            : []
        );
        const failedCount = results.length - successfulIds.length;

        setSelectedMemberIds((selected) =>
          selected.filter((id) => !successfulIds.includes(id))
        );
        setIsBulkRemovingMembers(false);
        setRetryKey((key) => key + 1);

        if (failedCount === 0) {
          toast.success(
            `${successfulIds.length} peserta berhasil dikeluarkan dari kelompok.`
          );
          return;
        }

        const failedResults = results.filter(
          (result) => result.status === "rejected"
        );
        failedResults.forEach((result) => {
          console.error(
            "Gagal mengeluarkan peserta terpilih:",
            result.reason
          );
        });
        toast.error(
          `${successfulIds.length} peserta berhasil dikeluarkan, ${failedCount} gagal. Peserta yang gagal tetap dipilih.`
        );
      }
    );
  };

  const handleDeleteGroup = () => {
    ConfirmToast(
      `Hapus kelompok "${
        detail?.nama_kelompok || "ini"
      }" beserta seluruh anggotanya?`,
      async () => {
        try {
          await Api.delete(`/kelompok/${encodeURIComponent(kelompokId)}`);
          toast.success("Kelompok dan seluruh anggotanya berhasil dihapus.");
          onGroupDeleted?.();
        } catch (requestError) {
          console.error("Gagal menghapus kelompok:", requestError);
          toast.error(
            requestError.response?.data?.message ||
              "Gagal menghapus kelompok. Silakan coba lagi."
          );
        }
      }
    );
  };

  const toggleParticipantSelection = (participantId) => {
    const id = String(participantId);
    setSelectedParticipantIds((selected) =>
      selected.includes(id)
        ? selected.filter((selectedId) => selectedId !== id)
        : [...selected, id]
    );
  };

  const toggleAllAvailableParticipants = () => {
    setSelectedParticipantIds((selected) => {
      if (areAllAvailableSelected) {
        return selected.filter(
          (id) => !availableParticipantIds.includes(id)
        );
      }

      return [...new Set([...selected, ...availableParticipantIds])];
    });
  };

  const handleAssignParticipants = () => {
    if (!selectedParticipantIds.length) return;
    const movingCount = availableMembers.filter(
      (participant) =>
        participant.id_kelompok_saat_ini != null &&
        selectedParticipantIds.includes(String(participant.id_peserta))
    ).length;
    if (!movingCount) return assignParticipants();
    ConfirmToast(
      `${movingCount} peserta sudah punya kelompok dan akan dipindahkan ke kelompok ini (keluar dari kelompok lama). Lanjutkan?`,
      assignParticipants
    );
  };

  const assignParticipants = async () => {
    setIsAssigning(true);
    try {
      const participantIds = selectedParticipantIds.map((id) => {
        const numericId = Number(id);
        return Number.isNaN(numericId) ? id : numericId;
      });
      const response = await Api.post(
        `/kelompok/${encodeURIComponent(kelompokId)}/peserta`,
        { id_peserta: participantIds }
      );
      const movedRows = response.data?.data?.moved_rows ?? 0;
      toast.success(
        `${participantIds.length} peserta berhasil ditambahkan ke kelompok${
          movedRows ? ` (${movedRows} dipindahkan dari kelompok lama)` : ""
        }.`
      );
      setSelectedParticipantIds([]);
      setShowAvailableMembers(false);
      setAvailableSearchInput("");
      setAvailableSearch("");
      setRetryKey((key) => key + 1);
      setAvailableRetryKey((key) => key + 1);
    } catch (requestError) {
      console.error("Gagal menambahkan peserta ke kelompok:", requestError);
      toast.error(
        requestError.response?.data?.message ||
          "Gagal menambahkan peserta ke kelompok. Silakan coba lagi."
      );
    } finally {
      setIsAssigning(false);
    }
  };

  const cb = "h-4 w-4 cursor-pointer accent-[#a16207] disabled:cursor-not-allowed";
  const memberKey = (member) => member.id_kelompok_peserta ?? member.id_kelompokpeserta;

  return (
    <ModalShell bare size="2xl" onClose={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="detail-kelompok-title">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-accent">
              <FiUsers size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[.1em] text-fg-subtle">Detail kelompok</p>
              <h2 id="detail-kelompok-title" className="truncate text-lg font-bold text-fg">
                {detail?.nama_kelompok || "Detail Kelompok"}
              </h2>
            </div>
          </div>
          <div className="flex shrink-0 gap-1.5">
            {!isLoading && !error && (
              <IconButton label="Hapus kelompok beserta anggota" tone="danger" onClick={handleDeleteGroup}>
                <FiTrash2 />
              </IconButton>
            )}
            <IconButton label="Tutup" onClick={onClose}>
              <FiX />
            </IconButton>
          </div>
        </div>
        <div className="p-5 sm:p-7">
          {isLoading ? (
            <div className="space-y-5" aria-label="Memuat detail kelompok">
              <div className="grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-[74px] rounded-xl" />
                ))}
              </div>
              <TableSkeleton rows={5} columns={[{ key: 1, header: "No" }, { key: 2, header: "Nama" }, { key: 3, header: "Email" }, { key: 4, header: "Kelas" }]} />
            </div>
          ) : error ? (
            <div className="flex flex-col items-start gap-3">
              <Alert tone="danger" title={error} className="w-full" />
              <Button variant="secondary" icon={<FiRefreshCw />} onClick={() => setRetryKey((key) => key + 1)}>
                Coba lagi
              </Button>
            </div>
          ) : (
            <>
              <dl className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Batch", getBatchName(detail)],
                  ["Status", status],
                  ["Jumlah anggota", detail?.jumlah_anggota ?? detail?.total_anggota ?? detail?.jumlah_member ?? members.length],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-line bg-surface/60 px-4 py-3">
                    <dt className="text-[11px] font-bold uppercase tracking-[.08em] text-fg-subtle">{label}</dt>
                    <dd className="mt-1 break-words font-semibold text-fg">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-7">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-fg">
                    Daftar anggota <span className="font-mono text-fg-subtle">{members.length}</span>
                  </h3>
                  <Button
                    variant={showAvailableMembers ? "secondary" : "primary"}
                    icon={showAvailableMembers ? <FiX /> : <FiUserPlus />}
                    onClick={() => {
                      setShowAvailableMembers((show) => !show);
                      setAvailableError("");
                    }}
                  >
                    {showAvailableMembers ? "Tutup pilihan peserta" : "Tambah peserta"}
                  </Button>
                </div>

                {selectedMemberIds.length > 0 && (
                  <div className="notify-pop mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink px-4 py-2.5 text-white">
                    <span className="text-sm">
                      <span className="font-mono font-bold text-accent">{selectedMemberIds.length}</span> anggota dipilih
                    </span>
                    <Button size="sm" variant="danger" icon={<FiUserMinus />} onClick={handleRemoveSelectedMembers} loading={isBulkRemovingMembers}>
                      {isBulkRemovingMembers ? "Mengeluarkan…" : "Keluarkan yang dipilih"}
                    </Button>
                  </div>
                )}

                {showAvailableMembers && (
                  <div className="notify-pop mb-5 rounded-2xl border border-line bg-surface/70 p-4 sm:p-5">
                    <SearchInput
                      value={availableSearchInput}
                      onChange={(event) => setAvailableSearchInput(event.target.value)}
                      onClear={() => setAvailableSearchInput("")}
                      placeholder="Cari nama, email, atau kelas..."
                      aria-label="Cari peserta berdasarkan nama, email, atau kelas"
                      className="mb-3"
                    />
                    {availableLoading ? (
                      <div className="space-y-3 rounded-xl border border-line bg-white p-4">
                        {[0, 1, 2].map((i) => (
                          <div key={i} className="flex items-center gap-3">
                            <Skeleton className="h-4 w-4 rounded" />
                            <Skeleton className={`h-3.5 ${skeletonWidth(i)}`} />
                          </div>
                        ))}
                      </div>
                    ) : availableError ? (
                      <div className="flex flex-col items-start gap-2">
                        <Alert tone="danger" title={availableError} className="w-full" />
                        <Button size="sm" variant="secondary" onClick={() => setAvailableRetryKey((key) => key + 1)}>
                          Coba lagi
                        </Button>
                      </div>
                    ) : (
                      <>
                        {availableMembers.length > 0 && (
                          <label className="mb-2 flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-fg">
                            <input ref={selectAllRef} type="checkbox" className={cb} checked={areAllAvailableSelected} onChange={toggleAllAvailableParticipants} />
                            Pilih semua peserta ({availableMembers.length})
                          </label>
                        )}
                        <div className="max-h-56 overflow-auto rounded-xl border border-line bg-white">
                          {availableMembers.length ? (
                            <ul className="divide-y divide-[#f1eeeb]">
                              {availableMembers.map((participant) => {
                                const id = String(participant.id_peserta);
                                const checked = selectedParticipantIds.includes(id);
                                return (
                                  <li key={id}>
                                    <label className={`flex cursor-pointer items-start gap-3 px-3 py-2.5 transition-colors ${checked ? "bg-accent-50" : "hover:bg-surface"}`}>
                                      <input type="checkbox" className={`${cb} mt-0.5`} checked={checked} onChange={() => toggleParticipantSelection(participant.id_peserta)} />
                                      <span className="flex min-w-0 flex-1 flex-col gap-1 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                                        <span className="min-w-0">
                                          <span className="block font-semibold capitalize text-fg">{participant.nama || "-"}</span>
                                          <span className="block break-all text-[13px] text-fg-subtle">{participant.email || "-"}</span>
                                        </span>
                                        <span className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                                          <span className="text-xs text-fg-muted">{participant.nama_kelas || "-"}</span>
                                          {participant.nama_kelompok_saat_ini ? (
                                            <Badge tone="warning">Kelompok saat ini: {participant.nama_kelompok_saat_ini} — akan dipindahkan</Badge>
                                          ) : (
                                            <Badge tone="success">Belum punya kelompok</Badge>
                                          )}
                                        </span>
                                      </span>
                                    </label>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <p className="px-3 py-6 text-center text-sm text-fg-subtle">
                              {availableSearch ? "Peserta tidak ditemukan di batch kelompok ini." : "Ketik nama, email, atau kelas untuk mencari peserta."}
                            </p>
                          )}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-[13px] text-fg-muted">
                            Dipilih: <span className="font-mono font-bold text-fg">{selectedParticipantIds.length}</span>
                          </span>
                          <Button icon={<FiUserPlus />} onClick={handleAssignParticipants} loading={isAssigning} disabled={!selectedParticipantIds.length}>
                            {isAssigning ? "Menambahkan…" : "Tambahkan ke kelompok"}
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="overflow-hidden rounded-xl border border-line">
                  <Table maxHeight="45vh" style={{ minWidth: 760 }}>
                    <thead>
                      <tr>
                        <Th align="center" className="w-10">
                          <input
                            ref={selectAllMembersRef}
                            type="checkbox"
                            className={cb}
                            checked={areAllRemovableMembersSelected}
                            onChange={toggleAllMembersSelection}
                            disabled={!removableMemberIds.length || isBulkRemovingMembers}
                            aria-label="Pilih semua anggota untuk dikeluarkan"
                          />
                        </Th>
                        <Th>No</Th>
                        <Th>ID Peserta</Th>
                        <Th>Nama</Th>
                        <Th>Email</Th>
                        <Th>Nomor HP</Th>
                        <Th>Kelas</Th>
                        <Th align="right">Aksi</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((member, index) => {
                        const key = memberKey(member);
                        const checked = selectedMemberIds.includes(String(key ?? ""));
                        return (
                          <Tr key={member.id_peserta ?? member.id_user ?? `${member.email || member.nama || "anggota"}-${index}`} className={checked ? "bg-accent-50" : undefined}>
                            <Td className="text-center">
                              <input
                                type="checkbox"
                                className={cb}
                                checked={checked}
                                onChange={() => toggleMemberSelection(key)}
                                disabled={!key || deletingMemberId != null || isBulkRemovingMembers}
                                aria-label={`Pilih ${member.nama || "peserta"} untuk dikeluarkan`}
                              />
                            </Td>
                            <Td muted className="tabular-nums">{index + 1}</Td>
                            <Td muted className="font-mono text-xs">{member.id_peserta ?? member.id_user ?? "-"}</Td>
                            <Td className="font-semibold capitalize">{member.nama || "-"}</Td>
                            <Td muted>{member.email || "-"}</Td>
                            <Td className="whitespace-nowrap tabular-nums">{member.no_hp ?? member.nomor_hp ?? "-"}</Td>
                            <Td>{getMemberClass(member)}</Td>
                            <Td className="text-right">
                              <IconButton
                                label={String(deletingMemberId) === String(key) ? "Memproses..." : `Keluarkan ${member.nama || "peserta"} dari kelompok`}
                                tone="danger"
                                onClick={() => handleRemoveMember(member)}
                                disabled={!key || deletingMemberId != null}
                              >
                                <FiUserMinus />
                              </IconButton>
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                  {members.length === 0 && <EmptyState title="Belum ada anggota" description="Belum ada anggota dalam kelompok ini." />}
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </ModalShell>
  );
};

export default DetailKelompokModal;
