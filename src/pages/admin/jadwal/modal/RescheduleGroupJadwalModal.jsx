import React, { useState } from "react";
import { FiCalendar } from "react-icons/fi";
import { Modal, Alert, toast } from "../../../../components/ui";

import Api from "../../../../utils/Api";
import GroupJadwalInfo from "./GroupJadwalInfo.jsx";
import { RescheduleFields, RescheduleFooter } from "./RescheduleJadwalModal.jsx";

// ========================================================================
// MODAL - RESCHEDULE GROUP (v2)
// Diterapkan ke SEMUA jadwal kelas/kelompok dalam group yang sama
// ========================================================================

const toTime = (value) => (value ? String(value).substring(0, 5) : "");

const RescheduleGroupJadwalModal = ({ setShowModal, fetchJadwal, group }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    tanggal_reschedule: group?.tanggal_reschedule || "",
    waktu_mulai_reschedule: toTime(group?.waktu_mulai_reschedule),
    waktu_selesai_reschedule: toTime(group?.waktu_selesai_reschedule),
  });

  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.tanggal_reschedule) {
      newErrors.tanggal_reschedule = "Tanggal reschedule harus diisi";
    }

    if (!formData.waktu_mulai_reschedule) {
      newErrors.waktu_mulai_reschedule = "Waktu mulai reschedule harus diisi";
    }

    if (!formData.waktu_selesai_reschedule) {
      newErrors.waktu_selesai_reschedule =
        "Waktu selesai reschedule harus diisi";
    }

    if (
      formData.waktu_mulai_reschedule &&
      formData.waktu_selesai_reschedule &&
      formData.waktu_mulai_reschedule >= formData.waktu_selesai_reschedule
    ) {
      newErrors.waktu_selesai_reschedule =
        "Waktu selesai harus lebih besar dari waktu mulai";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const response = await Api.patch(
        `/jadwal/v2/group/${group.id_jadwal}/reschedule`,
        formData,
      );

      toast.success(
        response?.data?.message || "Jadwal berhasil dijadwalkan ulang",
      );

      setShowModal(false);
      fetchJadwal();
    } catch (error) {
      console.error("Gagal reschedule group jadwal:", error);
      toast.error(error.response?.data?.message || "Gagal reschedule jadwal");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal icon={<FiCalendar />} eyebrow="Group jadwal"
      open
      onClose={() => setShowModal(false)}
      title="Reschedule Jadwal"
      description="Atur ulang tanggal dan waktu untuk semua jadwal di group ini"
      footer={<RescheduleFooter formId="form-reschedule-group" onCancel={() => setShowModal(false)} isSubmitting={isSubmitting} />}
    >
      <form id="form-reschedule-group" onSubmit={handleSubmit} className="space-y-4">
        <GroupJadwalInfo group={group} />
        <RescheduleFields formData={formData} errors={errors} onChange={handleInputChange} />
        <Alert tone="warning">
          Reschedule akan diterapkan ke <b>{group?.count ?? group?.classes?.length ?? 0} jadwal</b> dalam group ini sekaligus.
        </Alert>
      </form>
    </Modal>
  );
};

export default RescheduleGroupJadwalModal;
