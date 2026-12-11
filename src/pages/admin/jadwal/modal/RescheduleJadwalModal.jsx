import React, { useState } from "react";
import { FiCalendar } from "react-icons/fi";
import { Modal, Button, Field, Input, Alert, toast } from "../../../../components/ui";
import { JadwalTicket } from "./GroupJadwalInfo.jsx";

import Api from "../../../../utils/Api";

// Field tanggal + jam reschedule; dipakai juga oleh RescheduleGroupJadwalModal.
export const RescheduleFields = ({ formData, errors, onChange }) => (
  <>
    <Field label="Tanggal reschedule" required error={errors.tanggal_reschedule} htmlFor="tanggal_reschedule">
      <Input
        id="tanggal_reschedule"
        type="date"
        name="tanggal_reschedule"
        value={formData.tanggal_reschedule}
        onChange={onChange}
        invalid={!!errors.tanggal_reschedule}
      />
    </Field>
    <div className="grid grid-cols-2 gap-3">
      <Field label="Waktu mulai" required error={errors.waktu_mulai_reschedule} htmlFor="waktu_mulai_reschedule">
        <Input
          id="waktu_mulai_reschedule"
          type="time"
          name="waktu_mulai_reschedule"
          value={formData.waktu_mulai_reschedule}
          onChange={onChange}
          invalid={!!errors.waktu_mulai_reschedule}
        />
      </Field>
      <Field label="Waktu selesai" required error={errors.waktu_selesai_reschedule} htmlFor="waktu_selesai_reschedule">
        <Input
          id="waktu_selesai_reschedule"
          type="time"
          name="waktu_selesai_reschedule"
          value={formData.waktu_selesai_reschedule}
          onChange={onChange}
          invalid={!!errors.waktu_selesai_reschedule}
        />
      </Field>
    </div>
  </>
);

export const RescheduleFooter = ({ onCancel, isSubmitting, formId }) => (
  <>
    <Button variant="secondary" onClick={onCancel}>Batal</Button>
    <Button type="submit" form={formId} loading={isSubmitting} disabled={isSubmitting}>
      {isSubmitting ? "Menyimpan…" : "Simpan Reschedule"}
    </Button>
  </>
);

// ========================================================================
// COMPONENT
// ========================================================================

const RescheduleJadwalModal = ({
  setShowModal,
  fetchJadwal,
  selectedId,
  initialData,
  currentPage,
  searchTerm,
  filterKelas,
  limit,
}) => {
  // ========================================================================
  // STATE - FORM
  // ========================================================================

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    tanggal_reschedule: initialData?.tanggal_reschedule || "",
    waktu_mulai_reschedule: initialData?.waktu_mulai_reschedule || "",
    waktu_selesai_reschedule: initialData?.waktu_selesai_reschedule || "",
  });

  const [errors, setErrors] = useState({});

  // ========================================================================
  // FORM - INPUT HANDLER
  // ========================================================================

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  // ========================================================================
  // FORM - VALIDATION
  // ========================================================================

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

  // ========================================================================
  // FORM - SUBMIT
  // ========================================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        tanggal_reschedule: formData.tanggal_reschedule,
        waktu_mulai_reschedule: formData.waktu_mulai_reschedule,
        waktu_selesai_reschedule: formData.waktu_selesai_reschedule,
      };

      await Api.patch(`/jadwal/${selectedId}`, payload);

      toast.success("Jadwal berhasil dijadwalkan ulang");

      setShowModal(false);

      fetchJadwal(currentPage, searchTerm, filterKelas, limit);
    } catch (error) {
      console.error("Gagal reschedule jadwal:", error);

      const errorMessage =
        error.response?.data?.message || "Gagal reschedule jadwal";

      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <Modal icon={<FiCalendar />} eyebrow="Jadwal"
      open
      onClose={() => setShowModal(false)}
      title="Reschedule Jadwal"
      description="Atur ulang tanggal dan waktu pertemuan"
      footer={<RescheduleFooter formId="form-reschedule" onCancel={() => setShowModal(false)} isSubmitting={isSubmitting} />}
    >
      <form id="form-reschedule" onSubmit={handleSubmit} className="space-y-4">
        <JadwalTicket
          tanggal={initialData?.tanggal}
          mulai={initialData?.waktu_mulai?.substring(0, 5)}
          selesai={initialData?.waktu_selesai?.substring(0, 5)}
          mentor={initialData?.nama_mentor}
          names={initialData?.nama_kelas ? [initialData.nama_kelas] : []}
          tipe={initialData?.type_pertemuan}
        />
        <RescheduleFields formData={formData} errors={errors} onChange={handleInputChange} />
        <Alert tone="warning">Tanggal dan waktu baru akan menjadi jadwal efektif untuk pertemuan ini.</Alert>
      </form>
    </Modal>
  );
};

export default RescheduleJadwalModal;
