import React, { useEffect, useMemo, useState } from "react";
import { FiEdit2 } from "react-icons/fi";
import {
  Modal, Button, Field, Input, Textarea, Select, SegmentedControl, Skeleton, SkeletonText, toast,
} from "../../../../components/ui";

import Api from "../../../../utils/Api";
import BoosterTargetFields, { useBoosterMentorOptions } from "../BoosterTargetFields.jsx";
import { JadwalTicket } from "./GroupJadwalInfo.jsx";

// ========================================================================
// MODAL - EDIT 1 JADWAL (v2)
// Bisa ganti tipe pertemuan & target:
// - ONLINE  -> Kelas, Kelas Private, atau Booster
// - OFFLINE -> Kelompok, Kelas Private, Booster, atau Kelompok Booster
//   (Kelas tetap muncul untuk jadwal OFFLINE lama yang memakai kelas)
// Endpoint: GET/PUT /jadwal/v2/:id
// ========================================================================

const TARGET_LABEL = {
  KELAS: "Kelas",
  KELOMPOK: "Kelompok",
  PRIVATE: "Kelas Private",
  BOOSTER: "Booster",
  BOOSTER_KELOMPOK: "Kelompok Booster",
};

const isBoosterKind = (kind) => kind === "BOOSTER" || kind === "BOOSTER_KELOMPOK";

const toTime = (value) => (value ? String(value).substring(0, 5) : "");

const extractRows = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
};

const getTargetKindFromData = (data) => {
  if (data?.id_mentorship) return "PRIVATE";
  if (data?.id_booster_kelompok) return "BOOSTER_KELOMPOK";
  if (data?.id_booster) return "BOOSTER";
  if (data?.id_kelompok) return "KELOMPOK";
  return "KELAS";
};

const EditJadwalV2Form = ({
  setShowModal,
  fetchJadwal,
  selectedId,
  initialData,
}) => {
  // ========================================================================
  // STATE
  // ========================================================================

  const [kelasOptions, setKelasOptions] = useState([]);
  const [kelompokOptions, setKelompokOptions] = useState([]);
  const [privateOptions, setPrivateOptions] = useState([]);
  const [mentorOptions, setMentorOptions] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isMentorLoading, setIsMentorLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Target awal, dipakai agar opsi "Kelas" tetap ada untuk OFFLINE lama
  const [originalKind, setOriginalKind] = useState(
    getTargetKindFromData(initialData),
  );

  const [formData, setFormData] = useState({
    type_pertemuan: initialData?.type_pertemuan || "ONLINE",
    target_kind: getTargetKindFromData(initialData),
    target_id: "",
    // booster terpilih (untuk BOOSTER = target_id; untuk BOOSTER_KELOMPOK = induk kelompok)
    id_booster: "",
    id_mentor: initialData?.id_mentor || "",
    tanggal: initialData?.tanggal || "",
    waktu_mulai: toTime(initialData?.waktu_mulai),
    waktu_selesai: toTime(initialData?.waktu_selesai),
    topik: initialData?.topik || "",
    catatan: initialData?.catatan || "",
  });

  const [errors, setErrors] = useState({});
  const [boosterLabel, setBoosterLabel] = useState("");

  // ========================================================================
  // FETCH OPTIONS & DETAIL JADWAL
  // ========================================================================

  useEffect(() => {
    const fetchAll = async () => {
      const [kelasRes, kelompokRes, privateRes, jadwalRes] =
        await Promise.allSettled([
          Api.get("/paket-kelas?limit=999"),
          Api.get("/kelompok/all"),
          Api.get("/jadwal/v2/private-dropdown"),
          Api.get(`/jadwal/v2/${selectedId}`),
        ]);

      if (kelasRes.status === "fulfilled") {
        setKelasOptions(extractRows(kelasRes.value?.data));
      }

      if (kelompokRes.status === "fulfilled") {
        setKelompokOptions(extractRows(kelompokRes.value?.data));
      }

      if (privateRes.status === "fulfilled") {
        setPrivateOptions(extractRows(privateRes.value?.data));
      }

      const data =
        jadwalRes.status === "fulfilled"
          ? jadwalRes.value?.data?.data || initialData
          : initialData;

      if (jadwalRes.status === "rejected") {
        toast.error("Gagal memuat detail jadwal terbaru.");
      }

      if (data) {
        const kind = getTargetKindFromData(data);

        // Kelompok booster: ambil booster induknya untuk mengisi pilihan booster
        let idBoosterInduk = data.id_booster || "";
        if (kind === "BOOSTER_KELOMPOK") {
          try {
            const kelompokRes = await Api.get(`/booster/kelompok/${data.id_booster_kelompok}`);
            idBoosterInduk = kelompokRes.data?.data?.id_booster || "";
          } catch (error) {
            console.error("Gagal memuat kelompok booster:", error);
          }
        }

        setOriginalKind(kind);
        setFormData({
          type_pertemuan: data.type_pertemuan || "ONLINE",
          target_kind: kind,
          target_id: String(
            (kind === "PRIVATE"
              ? data.id_mentorship
              : kind === "KELOMPOK"
                ? data.id_kelompok
                : kind === "BOOSTER"
                  ? data.id_booster
                  : kind === "BOOSTER_KELOMPOK"
                    ? data.id_booster_kelompok
                    : data.id_paketkelas) || "",
          ),
          id_booster: String(idBoosterInduk || ""),
          id_mentor: data.id_mentor || "",
          tanggal: data.tanggal || "",
          waktu_mulai: toTime(data.waktu_mulai),
          waktu_selesai: toTime(data.waktu_selesai),
          topik: data.topik || "",
          catatan: data.catatan || "",
        });
      }

      setIsLoading(false);
    };

    fetchAll();
  }, [initialData, selectedId]);

  // ========================================================================
  // OPSI TARGET SESUAI TIPE PERTEMUAN
  // ========================================================================

  const targetKinds = useMemo(() => {
    if (formData.type_pertemuan === "ONLINE") return ["KELAS", "PRIVATE", "BOOSTER"];

    const kinds = ["KELOMPOK", "PRIVATE", "BOOSTER", "BOOSTER_KELOMPOK"];
    if (originalKind === "KELAS") kinds.splice(1, 0, "KELAS");
    return kinds;
  }, [formData.type_pertemuan, originalKind]);

  const targetOptions = useMemo(() => {
    if (formData.target_kind === "KELOMPOK") {
      return kelompokOptions.map((item) => ({
        value: String(item.id_kelompok),
        label: `${item.nama_kelompok}${item.nama_batch ? ` (${item.nama_batch})` : ""}`,
      }));
    }

    if (formData.target_kind === "PRIVATE") {
      return privateOptions.map((item) => ({
        value: String(item.id_mentorship),
        label: `${item.nama_mentorship || "Kelas Private"} - ${item.nama_peserta || "-"} (Mentor: ${item.nickname_mentor || item.nama_mentor || "-"})`,
        id_mentor: item.id_mentor,
      }));
    }

    return kelasOptions.map((item) => ({
      value: String(item.id_paketkelas),
      label: item.nama_kelas,
    }));
  }, [formData.target_kind, kelasOptions, kelompokOptions, privateOptions]);

  // ========================================================================
  // MENTOR: untuk Kelas hanya mentor yang terdaftar di kelas tsb
  // ========================================================================

  const mentorKelasId =
    formData.target_kind === "KELAS" ? formData.target_id : "";

  useEffect(() => {
    const fetchMentor = async () => {
      setIsMentorLoading(true);

      try {
        const response = await Api.get("/jadwal/mentor-dropdown", {
          params: mentorKelasId ? { id_paketkelas: mentorKelasId } : {},
        });
        setMentorOptions(response.data?.data || []);
      } catch (error) {
        console.error("Gagal mengambil data mentor:", error);
        setMentorOptions([]);
      } finally {
        setIsMentorLoading(false);
      }
    };

    fetchMentor();
  }, [mentorKelasId]);

  // Target booster: mentor dibatasi ke mentor booster tsb
  const boosterMentorOptions = useBoosterMentorOptions(
    isBoosterKind(formData.target_kind) ? formData.id_booster : "",
  );
  const visibleMentorOptions = isBoosterKind(formData.target_kind)
    ? boosterMentorOptions || []
    : mentorOptions;

  // ========================================================================
  // HANDLER
  // ========================================================================

  const clearError = (...fields) => {
    setErrors((prev) => {
      const next = { ...prev };
      fields.forEach((field) => delete next[field]);
      return next;
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleTypeChange = (e) => {
    const type = e.target.value;

    setFormData((prev) => {
      const allowed =
        type === "ONLINE"
          ? ["KELAS", "PRIVATE", "BOOSTER"]
          : originalKind === "KELAS"
            ? ["KELOMPOK", "KELAS", "PRIVATE", "BOOSTER", "BOOSTER_KELOMPOK"]
            : ["KELOMPOK", "PRIVATE", "BOOSTER", "BOOSTER_KELOMPOK"];
      const keepTarget = allowed.includes(prev.target_kind);

      return {
        ...prev,
        type_pertemuan: type,
        target_kind: keepTarget ? prev.target_kind : allowed[0],
        target_id: keepTarget ? prev.target_id : "",
      };
    });
    clearError("type_pertemuan", "target_id");
  };

  const handleTargetKindChange = (kind) => {
    setFormData((prev) =>
      prev.target_kind === kind
        ? prev
        : {
            ...prev,
            target_kind: kind,
            // Booster -> Kelompok Booster: booster terpilih dipertahankan
            target_id: kind === "BOOSTER" && isBoosterKind(prev.target_kind) ? prev.id_booster : "",
            id_booster: isBoosterKind(kind) ? prev.id_booster : "",
          },
    );
    clearError("target_id");
  };

  const handleBoosterChange = (changes) => {
    setFormData((prev) => {
      const idBooster = changes.id_booster ?? prev.id_booster;
      return {
        ...prev,
        id_booster: idBooster,
        target_id:
          prev.target_kind === "BOOSTER"
            ? idBooster
            : changes.id_booster_kelompok ?? (changes.id_booster !== undefined ? "" : prev.target_id),
      };
    });
    clearError("target_id", "id_mentor");
  };

  const handleTargetChange = (e) => {
    const value = e.target.value;
    const option = targetOptions.find((item) => item.value === value);

    setFormData((prev) => ({
      ...prev,
      target_id: value,
      // Kelas private: mentor otomatis mengikuti mentor kelas private
      id_mentor:
        prev.target_kind === "PRIVATE" && option?.id_mentor
          ? option.id_mentor
          : prev.id_mentor,
    }));
    clearError("target_id", "id_mentor");
  };

  // ========================================================================
  // VALIDATION & SUBMIT
  // ========================================================================

  const validateForm = () => {
    const newErrors = {};

    if (!formData.target_id) {
      newErrors.target_id = `${TARGET_LABEL[formData.target_kind]} harus dipilih`;
    }
    if (
      isBoosterKind(formData.target_kind) &&
      boosterMentorOptions &&
      !boosterMentorOptions.some((m) => String(m.id_user) === String(formData.id_mentor))
    ) {
      newErrors.id_mentor = "Mentor harus terdaftar di booster ini";
    }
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

    const targetId = parseInt(formData.target_id, 10);

    try {
      await Api.put(`/jadwal/v2/${selectedId}`, {
        id_paketkelas: formData.target_kind === "KELAS" ? targetId : null,
        id_kelompok: formData.target_kind === "KELOMPOK" ? targetId : null,
        id_mentorship: formData.target_kind === "PRIVATE" ? targetId : null,
        id_booster: formData.target_kind === "BOOSTER" ? targetId : null,
        id_booster_kelompok: formData.target_kind === "BOOSTER_KELOMPOK" ? targetId : null,
        id_mentor: parseInt(formData.id_mentor, 10),
        type_pertemuan: formData.type_pertemuan,
        tanggal: formData.tanggal,
        waktu_mulai: formData.waktu_mulai,
        waktu_selesai: formData.waktu_selesai,
        topik: formData.topik,
        catatan: formData.catatan,
      });

      toast.success("Jadwal berhasil diperbarui");

      setShowModal(false);
      fetchJadwal();
    } catch (error) {
      console.error("Gagal mengubah jadwal:", error);
      toast.error(error.response?.data?.message || "Gagal mengubah jadwal");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ========================================================================
  // RENDER
  // ========================================================================

  return (
    <Modal icon={<FiEdit2 />} eyebrow="Jadwal"
      open
      onClose={() => setShowModal(false)}
      dismissible={!isSubmitting}
      size="lg"
      title="Edit Jadwal"
      description="Perbarui informasi jadwal yang dipilih"
      footer={
        <>
          <Button variant="secondary" onClick={() => setShowModal(false)} disabled={isSubmitting}>Batal</Button>
          <Button type="submit" form="form-edit-jadwal" loading={isSubmitting} disabled={isSubmitting || isLoading}>
            {isSubmitting ? "Menyimpan…" : "Simpan Perubahan"}
          </Button>
        </>
      }
    >
      {isLoading ? (
        <div className="space-y-4" aria-busy="true" aria-label="Memuat data jadwal">
          <Skeleton className="h-10 w-48 rounded-full" />
          <Skeleton className="h-10 w-full rounded-full" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <SkeletonText lines={3} />
        </div>
      ) : (
        <form id="form-edit-jadwal" onSubmit={handleSubmit} className="space-y-4">
          <JadwalTicket
            preview
            tanggal={formData.tanggal}
            mulai={formData.waktu_mulai}
            selesai={formData.waktu_selesai}
            mentor={visibleMentorOptions.find((m) => String(m.id_user) === String(formData.id_mentor))?.nama}
            targetLabel={TARGET_LABEL[formData.target_kind]}
            names={[isBoosterKind(formData.target_kind) ? boosterLabel : targetOptions.find((o) => o.value === String(formData.target_id))?.label].filter(Boolean)}
            tipe={formData.type_pertemuan}
          />
          <Field label="Tipe pertemuan" required>
            <SegmentedControl
              label="Tipe pertemuan"
              value={formData.type_pertemuan}
              onChange={(value) => handleTypeChange({ target: { value } })}
              options={[
                { value: "ONLINE", label: "Online" },
                { value: "OFFLINE", label: "Offline" },
              ]}
            />
          </Field>

          <Field label="Jadwal untuk" required>
            <SegmentedControl
              label="Jadwal untuk"
              value={formData.target_kind}
              onChange={handleTargetKindChange}
              options={targetKinds.map((kind) => ({ value: kind, label: TARGET_LABEL[kind] }))}
            />
          </Field>

          {isBoosterKind(formData.target_kind) ? (
            <BoosterTargetFields
              kind={formData.target_kind}
              idBooster={formData.id_booster}
              idBoosterKelompok={formData.target_kind === "BOOSTER_KELOMPOK" ? formData.target_id : ""}
              onChange={handleBoosterChange}
              onLabel={setBoosterLabel}
              errors={
                formData.target_kind === "BOOSTER"
                  ? { id_booster: errors.target_id }
                  : { id_booster_kelompok: errors.target_id }
              }
            />
          ) : (
            <Field label={TARGET_LABEL[formData.target_kind]} required error={errors.target_id}>
              <Select
                value={formData.target_id}
                onChange={handleTargetChange}
                searchable
                invalid={!!errors.target_id}
                aria-label={TARGET_LABEL[formData.target_kind]}
              >
                <option value="">
                  {targetOptions.length
                    ? `Pilih ${TARGET_LABEL[formData.target_kind].toLowerCase()}`
                    : `Belum ada data ${TARGET_LABEL[formData.target_kind].toLowerCase()}`}
                </option>
                {targetOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field
            label="Mentor"
            required
            error={errors.id_mentor}
            hint={formData.target_kind === "KELAS" ? "Hanya mentor yang terdaftar di kelas ini." : undefined}
          >
            <Select
              name="id_mentor"
              value={String(formData.id_mentor ?? "")}
              onChange={handleInputChange}
              disabled={isMentorLoading}
              searchable
              invalid={!!errors.id_mentor}
              aria-label="Mentor"
            >
              <option value="">{isMentorLoading ? "Memuat mentor…" : "Pilih mentor"}</option>
              {visibleMentorOptions.map((mentor) => (
                <option key={mentor.id_user} value={mentor.id_user}>
                  {`${mentor.nama}${mentor.nickname ? ` (${mentor.nickname})` : ""}`}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Tanggal" required error={errors.tanggal} htmlFor="ej-tanggal">
            <Input id="ej-tanggal" type="date" name="tanggal" value={formData.tanggal} onChange={handleInputChange} invalid={!!errors.tanggal} />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Waktu mulai" required error={errors.waktu_mulai} htmlFor="ej-mulai">
              <Input id="ej-mulai" type="time" name="waktu_mulai" value={formData.waktu_mulai} onChange={handleInputChange} invalid={!!errors.waktu_mulai} />
            </Field>
            <Field label="Waktu selesai" required error={errors.waktu_selesai} htmlFor="ej-selesai">
              <Input id="ej-selesai" type="time" name="waktu_selesai" value={formData.waktu_selesai} onChange={handleInputChange} invalid={!!errors.waktu_selesai} />
            </Field>
          </div>

          <Field label="Topik" htmlFor="ej-topik">
            <Input id="ej-topik" type="text" name="topik" value={formData.topik} onChange={handleInputChange} placeholder="Topik pertemuan" />
          </Field>

          <Field label="Catatan" htmlFor="ej-catatan">
            <Textarea id="ej-catatan" name="catatan" rows={3} value={formData.catatan} onChange={handleInputChange} placeholder="Catatan pertemuan" />
          </Field>
        </form>
      )}
    </Modal>
  );
};

export default EditJadwalV2Form;
