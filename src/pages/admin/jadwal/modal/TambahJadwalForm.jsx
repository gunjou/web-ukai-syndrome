import React, { useEffect, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { FiDownload, FiFileText, FiX } from "react-icons/fi";
import {
  Modal, Button, IconButton, Field, Input, Textarea, Select, SegmentedControl, Badge, Alert, StatCard,
  Table, Th, Td, Tr, Skeleton, SkeletonText, toast,
} from "../../../../components/ui";
import BoosterTargetFields, { useBoosterMentorOptions } from "../BoosterTargetFields.jsx";
import { JadwalTicket } from "./GroupJadwalInfo.jsx";
import Api from "../../../../utils/Api";

// ========================================================================
// TARGET JADWAL (manual)
// ONLINE  -> Kelas / Kelas Private
// OFFLINE -> Kelompok / Kelas Private
// ========================================================================

const TARGET_LABEL = {
  KELAS: "Kelas",
  KELOMPOK: "Kelompok",
  PRIVATE: "Kelas Private",
  BOOSTER: "Booster",
  BOOSTER_KELOMPOK: "Kelompok Booster",
};

const TARGET_FIELD = {
  KELAS: "id_paketkelas",
  KELOMPOK: "id_kelompok",
  PRIVATE: "id_mentorship",
  BOOSTER: "id_booster",
  BOOSTER_KELOMPOK: "id_booster_kelompok",
};

const isBoosterKind = (kind) => kind === "BOOSTER" || kind === "BOOSTER_KELOMPOK";

// Kelompok booster hanya OFFLINE; booster (seluruh peserta) ONLINE maupun OFFLINE
const getTargetKinds = (type) =>
  type === "OFFLINE"
    ? ["KELOMPOK", "PRIVATE", "BOOSTER", "BOOSTER_KELOMPOK"]
    : ["KELAS", "PRIVATE", "BOOSTER"];

// ========================================================================
// COMPONENT
// ========================================================================

const TambahJadwalForm = ({
  setShowModal,
  fetchJadwal,
  currentPage,
  searchTerm,
  filterKelas,
  limit,
}) => {
  // ========================================================================
  // MODE
  // ========================================================================

  const [mode, setMode] = useState("manual");

  // ========================================================================
  // MANUAL FORM - STATE
  // ========================================================================

  const [kelasOptions, setKelasOptions] = useState([]);
  const [kelompokOptions, setKelompokOptions] = useState([]);
  const [mentorOptions, setMentorOptions] = useState([]);
  const [privateOptions, setPrivateOptions] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    id_paketkelas: "",
    id_kelompok: "",
    id_mentorship: "",
    id_booster: "",
    id_booster_kelompok: "",
    target_kind: "KELAS",
    id_mentor: "",
    tanggal: "",
    waktu_mulai: "",
    waktu_selesai: "",
    type_pertemuan: "ONLINE",
    topik: "",
    catatan: "",
  });

  const [errors, setErrors] = useState({});
  const [boosterLabel, setBoosterLabel] = useState("");

  // Target booster: pilihan mentor dibatasi ke mentor booster tsb
  const boosterMentorOptions = useBoosterMentorOptions(
    isBoosterKind(formData.target_kind) ? formData.id_booster : "",
  );
  const visibleMentorOptions =
    isBoosterKind(formData.target_kind) ? boosterMentorOptions || [] : mentorOptions;

  useEffect(() => {
    if (!boosterMentorOptions || !formData.id_mentor) return;
    if (!boosterMentorOptions.some((m) => String(m.id_user) === String(formData.id_mentor))) {
      setFormData((prev) => ({ ...prev, id_mentor: "" }));
    }
  }, [boosterMentorOptions, formData.id_mentor]);

  const handleBoosterChange = (changes) => {
    setFormData((prev) => ({ ...prev, ...changes }));
    setErrors((prev) => ({ ...prev, id_booster: "", id_booster_kelompok: "" }));
  };

  // ========================================================================
  // BULK IMPORT - STATE
  // ========================================================================

  const [bulkFile, setBulkFile] = useState(null);
  const [bulkImportId, setBulkImportId] = useState(null);
  const [bulkStatus, setBulkStatus] = useState(null);

  const [bulkSummary, setBulkSummary] = useState({
    total_rows: 0,
    valid_rows: 0,
    invalid_rows: 0,
  });

  const [bulkErrors, setBulkErrors] = useState([]);
  const [bulkPreview, setBulkPreview] = useState([]);

  const [isBulkValidating, setIsBulkValidating] = useState(false);
  const [isBulkCommitting, setIsBulkCommitting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);

  // ========================================================================
  // FETCH OPTIONS - MANUAL
  // ========================================================================

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [kelasRes, kelompokRes, mentorRes] = await Promise.all([
          Api.get("/paket-kelas?limit=999"),
          Api.get("/kelompok/all"),
          Api.get("/jadwal/mentor-dropdown"),
        ]);

        setKelasOptions(kelasRes.data?.data || []);
        const kelompokPayload = kelompokRes.data;
        const kelompokRows = Array.isArray(kelompokPayload)
          ? kelompokPayload
          : Array.isArray(kelompokPayload?.data)
          ? kelompokPayload.data
          : Array.isArray(kelompokPayload?.data?.data)
          ? kelompokPayload.data.data
          : [];
        setKelompokOptions(kelompokRows);
        setMentorOptions(mentorRes.data?.data || []);

        // Dropdown kelas private (v2) - gagal tidak menghalangi form
        try {
          const privateRes = await Api.get("/jadwal/v2/private-dropdown");
          setPrivateOptions(privateRes.data?.data || []);
        } catch (privateError) {
          console.error("Gagal mengambil kelas private:", privateError);
          setPrivateOptions([]);
        }
      } catch (error) {
        console.error("Gagal mengambil data dropdown:", error);
        toast.error("Gagal memuat data kelas, kelompok, atau mentor");
      } finally {
        setIsLoading(false);
      }
    };

    fetchOptions();
  }, []);

  // ========================================================================
  // MANUAL FORM - HANDLER
  // ========================================================================

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const next = { ...prev, [name]: value };

      // Ganti tipe: target menyesuaikan, kelas private tetap dipertahankan
      if (name === "type_pertemuan") {
        const kinds = getTargetKinds(value);
        if (!kinds.includes(prev.target_kind)) {
          next.target_kind = kinds[0];
        }
        next.id_paketkelas = next.target_kind === "KELAS" ? prev.id_paketkelas : "";
        next.id_kelompok = next.target_kind === "KELOMPOK" ? prev.id_kelompok : "";
      }

      // Kelas private: mentor otomatis mengikuti mentor kelas private
      if (name === "id_mentorship") {
        const selected = privateOptions.find(
          (item) => String(item.id_mentorship) === String(value),
        );
        if (selected?.id_mentor) next.id_mentor = String(selected.id_mentor);
      }

      return next;
    });

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
    if (name === "type_pertemuan" || name === "id_mentorship") {
      setErrors((prev) => ({
        ...prev,
        id_paketkelas: "",
        id_kelompok: "",
        id_mentorship: "",
        id_mentor: "",
      }));
    }
  };

  const handleTargetKindChange = (kind) => {
    setFormData((prev) => ({
      ...prev,
      target_kind: kind,
      id_paketkelas: "",
      id_kelompok: "",
      id_mentorship: "",
      // booster tetap dipertahankan saat pindah Booster <-> Kelompok Booster
      id_booster: isBoosterKind(kind) ? prev.id_booster : "",
      id_booster_kelompok: "",
    }));
    setErrors((prev) => ({
      ...prev,
      id_paketkelas: "",
      id_kelompok: "",
      id_mentorship: "",
    }));
  };

  // ========================================================================
  // MANUAL FORM - VALIDATION
  // ========================================================================

  const validateForm = () => {
    const newErrors = {};

    const targetField = TARGET_FIELD[formData.target_kind];

    if (formData.target_kind === "BOOSTER_KELOMPOK" && !formData.id_booster) {
      newErrors.id_booster = "Booster harus dipilih";
    } else if (!formData[targetField]) {
      newErrors[targetField] = `${TARGET_LABEL[formData.target_kind]} harus dipilih`;
    }

    if (!formData.id_mentor) {
      newErrors.id_mentor = "Mentor harus dipilih";
    }

    if (!formData.tanggal) {
      newErrors.tanggal = "Tanggal harus diisi";
    }

    if (!formData.waktu_mulai) {
      newErrors.waktu_mulai = "Waktu mulai harus diisi";
    }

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

  // ========================================================================
  // MANUAL FORM - SUBMIT
  // ========================================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const targetField = TARGET_FIELD[formData.target_kind];

      const payload = {
        id_paketkelas: null,
        id_kelompok: null,
        id_mentorship: null,
        id_booster: null,
        id_booster_kelompok: null,
        [targetField]: parseInt(formData[targetField], 10),
        id_mentor: parseInt(formData.id_mentor, 10),
        tanggal: formData.tanggal,
        waktu_mulai: formData.waktu_mulai,
        waktu_selesai: formData.waktu_selesai,
        type_pertemuan: formData.type_pertemuan,
        topik: formData.topik.trim() || null,
        catatan: formData.catatan.trim() || null,
      };

      // v2: mendukung kelas / kelompok / kelas private
      await Api.post("/jadwal/v2", payload);

      toast.success("Jadwal berhasil ditambahkan");

      setShowModal(false);

      fetchJadwal(currentPage, searchTerm, filterKelas, limit);
    } catch (error) {
      console.error("Gagal menambah jadwal:", error);

      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Gagal menambah jadwal";

      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ========================================================================
  // BULK IMPORT - RESET
  // ========================================================================

  const resetBulkState = () => {
    setBulkFile(null);
    setBulkImportId(null);
    setBulkStatus(null);

    setBulkSummary({
      total_rows: 0,
      valid_rows: 0,
      invalid_rows: 0,
    });

    setBulkErrors([]);
    setBulkPreview([]);
  };

  // ========================================================================
  // BULK IMPORT - FILE SELECT
  // ========================================================================

  const handleBulkFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      resetBulkState();
      return;
    }

    const fileName = file.name.toLowerCase();

    const isValidExtension =
      fileName.endsWith(".xlsx") || fileName.endsWith(".csv");

    if (!isValidExtension) {
      toast.error("File harus berformat CSV atau XLSX");

      e.target.value = "";
      resetBulkState();

      return;
    }

    setBulkFile(file);

    setBulkImportId(null);
    setBulkStatus(null);

    setBulkSummary({
      total_rows: 0,
      valid_rows: 0,
      invalid_rows: 0,
    });

    setBulkErrors([]);
    setBulkPreview([]);
  };

  // ========================================================================
  // BULK IMPORT - VALIDATE
  // ========================================================================

  const handleBulkValidate = async () => {
    if (!bulkFile) {
      toast.error("Silakan pilih file terlebih dahulu");
      return;
    }

    setIsBulkValidating(true);

    setBulkImportId(null);
    setBulkStatus(null);
    setBulkErrors([]);
    setBulkPreview([]);

    setBulkSummary({
      total_rows: 0,
      valid_rows: 0,
      invalid_rows: 0,
    });

    try {
      const formDataUpload = new FormData();

      formDataUpload.append("file", bulkFile);

      const response = await Api.post("/jadwal/bulk/validate", formDataUpload);

      const result = response.data;
      const data = result?.data || {};

      setBulkImportId(data.import_id || null);
      setBulkStatus("VALID");

      setBulkSummary({
        total_rows: data.total_rows || 0,
        valid_rows: data.valid_rows || 0,
        invalid_rows: data.invalid_rows || 0,
      });

      setBulkErrors(data.errors || []);
      setBulkPreview(data.preview || []);

      toast.success(result?.message || "File valid dan siap di-import");
    } catch (error) {
      console.error("Gagal melakukan validasi bulk jadwal:", error);

      const responseData = error.response?.data;
      const data = responseData?.data || {};
      const errorsFromBackend = data.errors || [];

      setBulkImportId(data.import_id || null);

      setBulkSummary({
        total_rows: data.total_rows || 0,
        valid_rows: data.valid_rows || 0,
        invalid_rows: data.invalid_rows || 0,
      });

      setBulkErrors(errorsFromBackend);
      setBulkStatus("INVALID");

      if (errorsFromBackend.length > 0) {
        setBulkPreview([]);
      }

      const errorMessage =
        responseData?.message || "File memiliki data yang tidak valid";

      toast.error(errorMessage);
    } finally {
      setIsBulkValidating(false);
    }
  };

  // ========================================================================
  // BULK IMPORT - COMMIT
  // ========================================================================

  const handleBulkCommit = async () => {
    if (!bulkImportId) {
      toast.error("Import belum tervalidasi");
      return;
    }

    if (bulkStatus !== "VALID") {
      toast.error("File belum valid dan tidak dapat di-import");
      return;
    }

    setIsBulkCommitting(true);

    try {
      const response = await Api.post(`/jadwal/bulk/${bulkImportId}/commit`);

      const result = response.data;

      toast.success(result?.message || "Bulk jadwal berhasil di-import");

      setShowModal(false);

      fetchJadwal(currentPage, searchTerm, filterKelas, limit);
    } catch (error) {
      console.error("Gagal melakukan commit bulk jadwal:", error);

      const responseData = error.response?.data;

      const errorMessage =
        responseData?.message || "Gagal melakukan import jadwal";

      toast.error(errorMessage);
    } finally {
      setIsBulkCommitting(false);
    }
  };

  // ========================================================================
  // BULK IMPORT - DOWNLOAD TEMPLATE
  // ========================================================================

  const handleDownloadTemplate = async () => {
    setIsDownloadingTemplate(true);

    try {
      const response = await Api.get("/jadwal/bulk/template", {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "template_import_jadwal.xlsx";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Gagal download template:", error);

      toast.error("Gagal mengunduh template jadwal");
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  // ========================================================================
  // BULK IMPORT - ERROR FORMAT
  // ========================================================================

  const getErrorCount = () => {
    return bulkErrors.reduce(
      (total, rowError) => total + (rowError.errors?.length || 0),
      0
    );
  };

  // ========================================================================
  // MODAL
  // ========================================================================

  // Nama target untuk pratinjau (booster: dari BoosterTargetFields lewat onLabel).
  const previewTarget = {
    KELAS: kelasOptions.find((k) => String(k.id_paketkelas) === String(formData.id_paketkelas))?.nama_kelas,
    KELOMPOK: kelompokOptions.find((k) => String(k.id_kelompok) === String(formData.id_kelompok))?.nama_kelompok,
    PRIVATE: privateOptions.find((k) => String(k.id_mentorship) === String(formData.id_mentorship))?.nama_mentorship,
    BOOSTER: boosterLabel,
    BOOSTER_KELOMPOK: boosterLabel,
  }[formData.target_kind];
  const busy = isSubmitting || isBulkValidating || isBulkCommitting;
  const canCommit = bulkImportId && bulkStatus === "VALID" && bulkErrors.length === 0 && !isBulkValidating && !isBulkCommitting;
  const sel = (name) => ({ name, value: String(formData[name] ?? ""), onChange: handleInputChange, invalid: !!errors[name], searchable: true });

  return (
    <Modal icon={<FiPlus />} eyebrow="Jadwal"
      open
      onClose={() => setShowModal(false)}
      dismissible={!busy}
      size={mode === "bulk" ? "xl" : "lg"}
      title="Tambah Jadwal"
      description="Pilih cara menambahkan jadwal"
      footer={
        <>
          <Button variant="secondary" onClick={() => setShowModal(false)} disabled={busy}>Batal</Button>
          {mode === "manual" ? (
            <Button type="submit" form="form-tambah-jadwal" loading={isSubmitting} disabled={isSubmitting || isLoading}>
              {isSubmitting ? "Menyimpan…" : "Simpan"}
            </Button>
          ) : (
            <Button onClick={handleBulkCommit} loading={isBulkCommitting} disabled={!canCommit}>
              {isBulkCommitting ? "Meng-import…" : "Import Jadwal"}
            </Button>
          )}
        </>
      }
    >
      {isLoading ? (
        <div className="space-y-4" aria-busy="true" aria-label="Memuat data">
          <Skeleton className="h-10 w-full rounded-full" />
          <Skeleton className="h-10 w-48 rounded-full" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <SkeletonText lines={3} />
        </div>
      ) : (
        <div className="space-y-5">
          <SegmentedControl
            label="Cara menambahkan"
            value={mode}
            onChange={setMode}
            className="w-full [&>button]:flex-1"
            options={[
              { value: "manual", label: "Tambah manual" },
              { value: "bulk", label: "Import bulk" },
            ]}
          />

          {mode === "manual" && (
            <form id="form-tambah-jadwal" onSubmit={handleSubmit} className="space-y-4">
              <JadwalTicket
            preview
                tanggal={formData.tanggal}
                mulai={formData.waktu_mulai}
                selesai={formData.waktu_selesai}
                mentor={visibleMentorOptions.find((m) => String(m.id_user) === String(formData.id_mentor))?.nama}
                targetLabel={TARGET_LABEL[formData.target_kind]}
                names={[previewTarget].filter(Boolean)}
                tipe={formData.type_pertemuan}
              />
              <Field label="Tipe pertemuan" required>
                <SegmentedControl
                  label="Tipe pertemuan"
                  value={formData.type_pertemuan}
                  onChange={(value) => handleInputChange({ target: { name: "type_pertemuan", value } })}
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
                  options={getTargetKinds(formData.type_pertemuan).map((kind) => ({ value: kind, label: TARGET_LABEL[kind] }))}
                />
              </Field>

              {formData.target_kind === "KELOMPOK" && (
                <Field label="Kelompok" required error={errors.id_kelompok}>
                  <Select {...sel("id_kelompok")} aria-label="Kelompok">
                    <option value="">Pilih kelompok</option>
                    {kelompokOptions.map((k) => (
                      <option key={k.id_kelompok} value={k.id_kelompok}>
                        {`${k.nama_kelompok}${k.nama_batch ? ` (${k.nama_batch})` : ""}`}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              {formData.target_kind === "KELAS" && (
                <Field label="Kelas" required error={errors.id_paketkelas}>
                  <Select {...sel("id_paketkelas")} aria-label="Kelas">
                    <option value="">Pilih kelas</option>
                    {kelasOptions.map((k) => (
                      <option key={k.id_paketkelas} value={k.id_paketkelas}>{k.nama_kelas}</option>
                    ))}
                  </Select>
                </Field>
              )}

              {formData.target_kind === "PRIVATE" && (
                <Field
                  label="Kelas private"
                  required
                  error={errors.id_mentorship}
                  hint="Mentor otomatis mengikuti mentor kelas private, masih bisa diubah."
                >
                  <Select {...sel("id_mentorship")} aria-label="Kelas private">
                    <option value="">{privateOptions.length ? "Pilih kelas private" : "Belum ada kelas private"}</option>
                    {privateOptions.map((item) => (
                      <option key={item.id_mentorship} value={item.id_mentorship}>
                        {`${item.nama_mentorship || "Kelas Private"} - ${item.nama_peserta || "-"} (Mentor: ${item.nickname_mentor || item.nama_mentor || "-"})`}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              {isBoosterKind(formData.target_kind) && (
                <BoosterTargetFields
                  kind={formData.target_kind}
                  idBooster={formData.id_booster}
                  idBoosterKelompok={formData.id_booster_kelompok}
                  onChange={handleBoosterChange}
                  onLabel={setBoosterLabel}
                  errors={errors}
                />
              )}

              <Field label="Mentor" required error={errors.id_mentor}>
                <Select {...sel("id_mentor")} aria-label="Mentor">
                  <option value="">Pilih mentor</option>
                  {visibleMentorOptions.map((m) => (
                    <option key={m.id_user} value={m.id_user}>{`${m.nama} (${m.nickname})`}</option>
                  ))}
                </Select>
              </Field>

              <Field label="Tanggal" required error={errors.tanggal} htmlFor="tj-tanggal">
                <Input id="tj-tanggal" type="date" name="tanggal" value={formData.tanggal} onChange={handleInputChange} invalid={!!errors.tanggal} />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Waktu mulai" required error={errors.waktu_mulai} htmlFor="tj-mulai">
                  <Input id="tj-mulai" type="time" name="waktu_mulai" value={formData.waktu_mulai} onChange={handleInputChange} invalid={!!errors.waktu_mulai} />
                </Field>
                <Field label="Waktu selesai" required error={errors.waktu_selesai} htmlFor="tj-selesai">
                  <Input id="tj-selesai" type="time" name="waktu_selesai" value={formData.waktu_selesai} onChange={handleInputChange} invalid={!!errors.waktu_selesai} />
                </Field>
              </div>

              <Field label="Topik" htmlFor="tj-topik">
                <Input id="tj-topik" name="topik" value={formData.topik} onChange={handleInputChange} placeholder="Masukkan topik jadwal" />
              </Field>

              <Field label="Catatan" htmlFor="tj-catatan">
                <Textarea id="tj-catatan" name="catatan" rows={3} value={formData.catatan} onChange={handleInputChange} placeholder="Masukkan catatan jadwal" />
              </Field>
            </form>
          )}

          {mode === "bulk" && (
            <div className="space-y-4">
              <Alert tone="info" title="Import jadwal bulk">
                Upload file CSV atau XLSX sesuai template. Seluruh data divalidasi dulu; jika ada satu data salah, tidak ada jadwal yang dimasukkan.
                Jadwal booster: isi kolom nama_booster (seluruh peserta booster) atau nama_booster + nama_kelompok_booster (khusus OFFLINE). Mentor harus terdaftar di booster.
              </Alert>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-fg">Belum memiliki template?</p>
                  <p className="text-xs text-fg-muted">Download template Excel untuk format import.</p>
                </div>
                <Button size="sm" variant="secondary" onClick={handleDownloadTemplate} loading={isDownloadingTemplate} disabled={isDownloadingTemplate}>
                  <FiDownload /> {isDownloadingTemplate ? "Mengunduh…" : "Download template"}
                </Button>
              </div>

              <Field label="File jadwal" required>
                <input id="bulk-jadwal-file" type="file" accept=".csv,.xlsx" onChange={handleBulkFileChange} className="sr-only" />
                {bulkFile ? (
                  <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
                    <FiFileText className="shrink-0 text-fg-muted" size={20} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-fg">{bulkFile.name}</p>
                      <p className="text-xs text-fg-subtle">{(bulkFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <IconButton label="Hapus file" onClick={resetBulkState} disabled={busy}><FiX /></IconButton>
                  </div>
                ) : (
                  <label
                    htmlFor="bulk-jadwal-file"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line px-4 py-6 text-center transition hover:border-accent hover:bg-accent-50"
                  >
                    <FiFileText className="mb-2 text-fg-subtle" size={26} />
                    <p className="text-sm font-semibold text-fg">Pilih file CSV atau XLSX</p>
                    <p className="mt-0.5 text-xs text-fg-muted">Klik untuk memilih file</p>
                  </label>
                )}
              </Field>

              <Button variant="secondary" className="w-full" onClick={handleBulkValidate} loading={isBulkValidating} disabled={!bulkFile || isBulkValidating || isBulkCommitting}>
                {isBulkValidating ? "Memvalidasi file…" : "Validasi file"}
              </Button>

              {(bulkStatus || bulkSummary.total_rows > 0) && (
                <div className="grid grid-cols-3 gap-3">
                  <StatCard label="Total" value={bulkSummary.total_rows} />
                  <StatCard label="Valid" value={bulkSummary.valid_rows} />
                  <StatCard label="Invalid" value={bulkSummary.invalid_rows} />
                </div>
              )}

              {bulkErrors.length > 0 && (
                <div className="space-y-2">
                  <Alert tone="danger" title={`Data tidak valid: ${getErrorCount()} error pada ${bulkErrors.length} row`}>
                    Perbaiki semua error pada file lalu upload ulang. Tidak ada data yang masuk sebelum seluruh row valid.
                  </Alert>
                  <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
                    {bulkErrors.map((rowError, index) => (
                      <li key={`${rowError.row}-${index}`} className="flex items-start gap-3 px-4 py-3">
                        <Badge tone="danger">Row {rowError.row}</Badge>
                        <div className="min-w-0 space-y-1 text-xs text-fg">
                          {rowError.errors?.map((item, i) => (
                            <p key={i}>
                              {item.field && <span className="font-semibold">{item.field}: </span>}
                              {item.message}
                              {item.value !== undefined && item.value !== null && item.value !== "" && (
                                <span className="text-fg-subtle"> ({String(item.value)})</span>
                              )}
                            </p>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {bulkStatus === "VALID" && bulkImportId && bulkErrors.length === 0 && (
                <div className="space-y-2">
                  <Alert tone="success" title="File siap di-import">
                    Seluruh {bulkSummary.valid_rows} row telah lolos validasi.
                  </Alert>
                  {bulkPreview.length > 0 && (
                    <div className="rounded-xl border border-line">
                      <Table maxHeight="18rem" style={{ minWidth: 600 }}>
                        <thead>
                          <tr>
                            <Th>Row</Th><Th>Kelas</Th><Th>Mentor</Th><Th>Tanggal</Th><Th>Waktu</Th><Th>Tipe</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {bulkPreview.map((item, index) => (
                            <Tr key={`${item.row}-${index}`}>
                              <Td muted>{item.row}</Td>
                              <Td className="whitespace-nowrap">{item.nama_kelas || item.nama_kelompok || item.nama_booster || "-"}</Td>
                              <Td className="whitespace-nowrap">{item.mentor}</Td>
                              <Td className="whitespace-nowrap">{item.tanggal}</Td>
                              <Td className="whitespace-nowrap tabular-nums">{item.waktu_mulai} – {item.waktu_selesai}</Td>
                              <Td>{item.type_pertemuan}</Td>
                            </Tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  )}
                  {bulkSummary.total_rows > bulkPreview.length && (
                    <p className="text-xs text-fg-subtle">
                      Menampilkan maksimal {bulkPreview.length} row sebagai preview. Seluruh {bulkSummary.total_rows} row tetap telah divalidasi server.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default TambahJadwalForm;
