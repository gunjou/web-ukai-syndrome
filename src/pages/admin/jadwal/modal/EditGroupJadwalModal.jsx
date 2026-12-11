import React, { useEffect, useState } from "react";
import { FiEdit2 } from "react-icons/fi";
import { Modal, Button, Field, Input, Textarea, Select, Alert, toast } from "../../../../components/ui";

import Api from "../../../../utils/Api";
import GroupJadwalInfo from "./GroupJadwalInfo.jsx";

// ========================================================================
// MODAL - EDIT GROUP (v2)
// Mentor, tanggal, jam, topik & catatan diterapkan ke SEMUA jadwal dalam
// group. Kelas/kelompok & tipe pertemuan tiap jadwal tidak diubah.
// ========================================================================

const toTime = (value) => (value ? String(value).substring(0, 5) : "");

const EditGroupJadwalModal = ({ setShowModal, fetchJadwal, group }) => {
  const [mentorOptions, setMentorOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    id_mentor: group?.id_mentor || "",
    tanggal: group?.tanggal || "",
    waktu_mulai: toTime(group?.waktu_mulai),
    waktu_selesai: toTime(group?.waktu_selesai),
    topik: group?.topik || "",
    catatan: group?.catatan || "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchMentor = async () => {
      try {
        const response = await Api.get("/jadwal/mentor-dropdown");
        setMentorOptions(response.data?.data || []);
      } catch (error) {
        console.error("Gagal mengambil data mentor:", error);
        toast.error("Gagal memuat data mentor");
      } finally {
        setIsLoading(false);
      }
    };

    fetchMentor();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.id_mentor) newErrors.id_mentor = "Mentor harus dipilih";
    if (!formData.tanggal) newErrors.tanggal = "Tanggal harus diisi";
    if (!formData.waktu_mulai) newErrors.waktu_mulai = "Waktu mulai harus diisi";
    if (!formData.waktu_selesai) {
      newErrors.waktu_selesai = "Waktu selesai harus diisi";
    }

    if (
      formData.waktu_mulai &&
      formData.waktu_selesai &&
      formData.waktu_mulai >= formData.waktu_selesai
    ) {
      newErrors.waktu_selesai =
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
      const response = await Api.put(`/jadwal/v2/group/${group.id_jadwal}`, {
        ...formData,
        id_mentor: parseInt(formData.id_mentor, 10),
      });

      toast.success(response?.data?.message || "Jadwal berhasil diperbarui");

      setShowModal(false);
      fetchJadwal();
    } catch (error) {
      console.error("Gagal mengubah group jadwal:", error);
      toast.error(error.response?.data?.message || "Gagal mengubah jadwal");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal icon={<FiEdit2 />} eyebrow="Group jadwal"
      open
      onClose={() => setShowModal(false)}
      size="lg"
      title="Edit Jadwal"
      description="Perubahan diterapkan ke semua jadwal di group ini"
      footer={
        <>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Batal</Button>
          <Button type="submit" form="form-edit-group" loading={isSubmitting} disabled={isSubmitting || isLoading}>
            {isSubmitting ? "Menyimpan…" : "Simpan Perubahan"}
          </Button>
        </>
      }
    >
      <form id="form-edit-group" onSubmit={handleSubmit} className="space-y-4">
        <GroupJadwalInfo group={group} />

        <Field label="Mentor" required error={errors.id_mentor}>
          <Select
            name="id_mentor"
            value={String(formData.id_mentor ?? "")}
            onChange={handleInputChange}
            disabled={isLoading}
            searchable
            invalid={!!errors.id_mentor}
            aria-label="Mentor"
          >
            <option value="">{isLoading ? "Memuat mentor…" : "Pilih mentor"}</option>
            {mentorOptions.map((mentor) => (
              <option key={mentor.id_user} value={mentor.id_user}>
                {`${mentor.nama}${mentor.nickname ? ` (${mentor.nickname})` : ""}`}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Tanggal" required error={errors.tanggal} htmlFor="eg-tanggal">
          <Input id="eg-tanggal" type="date" name="tanggal" value={formData.tanggal} onChange={handleInputChange} invalid={!!errors.tanggal} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Waktu mulai" required error={errors.waktu_mulai} htmlFor="eg-mulai">
            <Input id="eg-mulai" type="time" name="waktu_mulai" value={formData.waktu_mulai} onChange={handleInputChange} invalid={!!errors.waktu_mulai} />
          </Field>
          <Field label="Waktu selesai" required error={errors.waktu_selesai} htmlFor="eg-selesai">
            <Input id="eg-selesai" type="time" name="waktu_selesai" value={formData.waktu_selesai} onChange={handleInputChange} invalid={!!errors.waktu_selesai} />
          </Field>
        </div>

        <Field label="Topik" htmlFor="eg-topik">
          <Input id="eg-topik" type="text" name="topik" value={formData.topik} onChange={handleInputChange} placeholder="Topik pertemuan" />
        </Field>

        <Field label="Catatan" htmlFor="eg-catatan">
          <Textarea id="eg-catatan" name="catatan" rows={3} value={formData.catatan} onChange={handleInputChange} placeholder="Catatan pertemuan" />
        </Field>

        <Alert tone="warning">
          Perubahan akan diterapkan ke <b>{group?.count ?? group?.classes?.length ?? 0} jadwal</b> sekaligus. Untuk mengubah 1
          kelas/kelompok saja, gunakan aksi di daftar kelas.
        </Alert>
      </form>
    </Modal>
  );
};

export default EditGroupJadwalModal;
