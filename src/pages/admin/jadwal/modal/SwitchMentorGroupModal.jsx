import React, { useEffect, useState } from "react";
import { FiRepeat } from "react-icons/fi";
import { Modal, Button, Field, SearchInput, Alert, SkeletonText, toast } from "../../../../components/ui";

import Api from "../../../../utils/Api";
import GroupJadwalInfo, {
  JadwalOption,
  formatJamGroup,
  formatTanggalGroup,
  getGroupTargetLabel,
  getGroupTargetNames,
} from "./GroupJadwalInfo.jsx";

// ========================================================================
// MODAL - SWITCH MENTOR GROUP (v2)
// Mentor ditukar untuk SEMUA jadwal di kedua group
// ========================================================================

const SwitchMentorGroupModal = ({
  setShowModal,
  fetchJadwal,
  group,
  startDate,
  endDate,
}) => {
  const [searchJadwal, setSearchJadwal] = useState("");
  const [options, setOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [targetGroup, setTargetGroup] = useState(null);

  // ========================================================================
  // CARI GROUP TUJUAN (min. 3 karakter)
  // ========================================================================

  useEffect(() => {
    const keyword = searchJadwal.trim();

    if (keyword.length < 3) {
      setOptions([]);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);

        const params = { search: keyword, page: 1, per_page: 50 };
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;

        const response = await Api.get("/jadwal/v2/group", { params });
        const data = Array.isArray(response?.data?.data)
          ? response.data.data
          : [];

        setOptions(
          data.filter(
            (item) =>
              Number(item.id_jadwal) !== Number(group?.id_jadwal) &&
              Number(item.id_mentor) !== Number(group?.id_mentor),
          ),
        );
      } catch (error) {
        console.error("Gagal mencari jadwal:", error);
        setOptions([]);
        toast.error(error?.response?.data?.message || "Gagal mencari jadwal.");
      } finally {
        setIsLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchJadwal, group?.id_jadwal, group?.id_mentor, startDate, endDate]);

  // ========================================================================
  // SUBMIT
  // ========================================================================

  const handleSubmit = async () => {
    if (!targetGroup) {
      toast.warning("Pilih jadwal tujuan terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);

    try {
      await Api.patch("/jadwal/v2/group/switch-mentor", {
        id_jadwal_1: Number(group.id_jadwal),
        id_jadwal_2: Number(targetGroup.id_jadwal),
      });

      toast.success("Mentor berhasil ditukar.");

      setShowModal(false);
      fetchJadwal();
    } catch (error) {
      console.error("Gagal menukar mentor:", error);
      toast.error(error?.response?.data?.message || "Gagal menukar mentor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderOptionLabel = (item) => {
    const names = getGroupTargetNames(item);

    return (
      <>
        <p className="truncate font-semibold text-fg">{item.nama_mentor || "-"}</p>
        <p className="text-xs tabular-nums text-fg-muted">
          {names.length === 1 ? names[0] : `${names.length} ${getGroupTargetLabel(item)}`} ·{" "}
          {formatTanggalGroup(item.tanggal_efektif || item.tanggal)} ·{" "}
          {formatJamGroup(item.waktu_mulai_efektif || item.waktu_mulai)} –{" "}
          {formatJamGroup(item.waktu_selesai_efektif || item.waktu_selesai)} · {item.type_pertemuan}
        </p>
      </>
    );
  };

  return (
    <Modal icon={<FiRepeat />} eyebrow="Group jadwal"
      open
      onClose={() => setShowModal(false)}
      size="lg"
      title="Switch Mentor"
      description="Tukar mentor untuk semua jadwal di kedua group"
      footer={
        <>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Batal</Button>
          <Button onClick={handleSubmit} loading={isSubmitting} disabled={!targetGroup || isSubmitting}>
            {isSubmitting ? "Menyimpan…" : "Tukar Mentor"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Jadwal asal">
          <GroupJadwalInfo group={group} />
        </Field>

        <Field label="Jadwal tujuan" required hint={!targetGroup && searchJadwal.trim().length < 3 ? "Ketik minimal 3 huruf untuk mencari." : undefined}>
          {targetGroup ? (
            <div className="space-y-2">
              <GroupJadwalInfo group={targetGroup} tone="accent" />
              <Button size="sm" variant="ghost" onClick={() => setTargetGroup(null)}>
                Ganti jadwal tujuan
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <SearchInput
                value={searchJadwal}
                onChange={(event) => setSearchJadwal(event.target.value)}
                onClear={() => setSearchJadwal("")}
                placeholder="Cari mentor, kelas, kelompok, topik…"
                aria-label="Cari jadwal tujuan"
                className="w-full"
              />
              {searchJadwal.trim().length >= 3 && (
                <div className="max-h-60 overflow-y-auto rounded-xl border border-line">
                  {isLoading ? (
                    <div className="p-3"><SkeletonText lines={3} /></div>
                  ) : options.length === 0 ? (
                    <p className="px-3 py-4 text-center text-sm text-fg-muted">Jadwal tidak ditemukan. Coba kata kunci lain.</p>
                  ) : (
                    options.map((item) => (
                      <JadwalOption key={item.id_jadwal} tanggal={item.tanggal_efektif || item.tanggal} onClick={() => setTargetGroup(item)}>
                        {renderOptionLabel(item)}
                      </JadwalOption>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </Field>

        <Alert tone="warning">Semua jadwal di group asal akan diajar mentor group tujuan, dan sebaliknya.</Alert>
      </div>
    </Modal>
  );
};

export default SwitchMentorGroupModal;
