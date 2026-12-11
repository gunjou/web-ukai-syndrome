import React, { useEffect, useMemo, useState } from "react";
import { FiClock } from "react-icons/fi";
import { FiArrowLeft, FiRotateCcw } from "react-icons/fi";
import {
  Modal, Button, Field, Input, Badge, Alert, EmptyState, StatCard, Table, Th, Td, Tr, Skeleton, SkeletonText, toast,
} from "../../../../components/ui";

import Api from "../../../../utils/Api";

// ========================================================================
// COMPONENT
// ========================================================================

const ImportHistoryModal = ({
  setShowModal,
  fetchJadwal,
  currentPage,
  searchTerm,
  filterKelas,
  limit,
}) => {
  // ========================================================================
  // STATE - HISTORY & DETAIL
  // ========================================================================

  const [history, setHistory] = useState([]);
  const [selectedImport, setSelectedImport] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState([]);

  // ========================================================================
  // STATE - LOADING
  // ========================================================================

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isRollbackLoading, setIsRollbackLoading] = useState(false);

  // ========================================================================
  // STATE - ROLLBACK CONFIRMATION
  // ========================================================================

  const [showRollbackConfirm, setShowRollbackConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const ROLLBACK_CONFIRM_TEXT = "ROLLBACK IMPORT";

  // ========================================================================
  // FETCH HISTORY
  // ========================================================================

  const fetchHistory = async () => {
    setIsLoading(true);

    try {
      const response = await Api.get("/jadwal/bulk/history?status=COMMITTED");

      const result = response.data;

      setHistory(result?.data || []);
    } catch (error) {
      console.error("Gagal mengambil history import:", error);

      toast.error(
        error?.response?.data?.message || "Gagal mengambil history import.",
      );

      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // ========================================================================
  // FETCH DETAIL IMPORT
  // ========================================================================

  const fetchImportDetail = async (importId) => {
    if (!importId) {
      toast.error("Import ID tidak ditemukan.");
      return;
    }

    try {
      setIsLoadingDetail(true);

      const response = await Api.get(`/jadwal/bulk/${importId}`);

      const result = response.data;

      if (result?.status !== "success") {
        throw new Error(result?.message || "Gagal mengambil detail import");
      }

      const importData = result?.data?.import || null;

      const details = Array.isArray(result?.data?.details)
        ? result.data.details
        : [];

      setSelectedImport(importData);
      setSelectedDetail(details);
    } catch (error) {
      console.error("Gagal mengambil detail import:", error);

      setSelectedImport(null);
      setSelectedDetail([]);

      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Gagal mengambil detail import",
      );
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // ========================================================================
  // VIEW DETAIL
  // ========================================================================

  const handleViewDetail = (item) => {
    const importId = item?.id_import;

    if (!importId) {
      toast.error("Import ID tidak ditemukan.");
      return;
    }

    setSelectedImport(item);
    setSelectedDetail([]);

    fetchImportDetail(importId);
  };

  // ========================================================================
  // ROLLBACK
  // ========================================================================

  const handleRollback = async () => {
    if (confirmText !== ROLLBACK_CONFIRM_TEXT) {
      toast.error(`Ketik "${ROLLBACK_CONFIRM_TEXT}" untuk melanjutkan.`);
      return;
    }

    if (!selectedImport?.id_import) {
      toast.error("Import ID tidak ditemukan.");
      return;
    }

    setIsRollbackLoading(true);

    try {
      const response = await Api.delete(
        `/jadwal/bulk/${selectedImport.id_import}/rollback`,
      );

      const result = response.data;

      toast.success(result?.message || "Import jadwal berhasil di-rollback.");

      setShowRollbackConfirm(false);
      setConfirmText("");

      setHistory((prev) =>
        prev.filter((item) => item.id_import !== selectedImport.id_import),
      );

      setSelectedImport(null);
      setSelectedDetail([]);

      // Refresh daftar jadwal setelah rollback berhasil.
      if (fetchJadwal) {
        fetchJadwal(currentPage, searchTerm, filterKelas, limit);
      }
    } catch (error) {
      console.error("Gagal melakukan rollback:", error);

      toast.error(
        error?.response?.data?.message || "Gagal melakukan rollback import.",
      );
    } finally {
      setIsRollbackLoading(false);
    }
  };

  // ========================================================================
  // FORMAT DATE TIME
  // ========================================================================

  const formatDateTime = (value) => {
    if (!value) return "-";

    try {
      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return value;
      }

      return date.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return value;
    }
  };

  // ========================================================================
  // FORMAT DATE
  // ========================================================================

  const formatDate = (value) => {
    if (!value) return "-";

    try {
      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return value;
      }

      return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return value;
    }
  };

  // ========================================================================
  // FORMAT TIME
  // ========================================================================

  const formatTime = (value) => {
    if (!value) return "-";

    return String(value).substring(0, 5);
  };

  // ========================================================================
  // NORMALIZE DATE
  // ========================================================================

  const normalizeDate = (value) => {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  };

  // ========================================================================
  // GET TODAY
  // ========================================================================

  const getToday = () => {
    const now = new Date();

    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  };

  // ========================================================================
  // ROLLBACK RESTRICTION
  // ========================================================================

  const rollbackRestriction = useMemo(() => {
    if (!selectedDetail || selectedDetail.length === 0) {
      return {
        disabled: false,
        reason: "",
        restrictedDetail: null,
      };
    }

    const today = getToday();

    const restrictedDetail = selectedDetail.find((detail) => {
      const detailDate = normalizeDate(
        detail?.tanggal || detail?.tanggal_efektif || detail?.tanggal_jadwal,
      );

      if (!detailDate) {
        return false;
      }

      return detailDate <= today;
    });

    if (restrictedDetail) {
      return {
        disabled: true,
        reason:
          "Rollback tidak dapat dilakukan karena terdapat jadwal yang tanggalnya sudah hari ini atau sudah lewat.",
        restrictedDetail,
      };
    }

    return {
      disabled: false,
      reason: "",
      restrictedDetail: null,
    };
  }, [selectedDetail]);

  const isRollbackDisabled = rollbackRestriction.disabled;

  // ========================================================================
  // RESET CONFIRMATION
  // ========================================================================

  const closeRollbackConfirm = () => {
    if (isRollbackLoading) return;

    setShowRollbackConfirm(false);
    setConfirmText("");
  };

  // ========================================================================
  // SUMMARY
  // ========================================================================

  const selectedSummary = useMemo(() => {
    if (!selectedImport) {
      return null;
    }

    return {
      total: selectedImport.total_rows ?? selectedDetail.length ?? 0,

      valid:
        selectedImport.valid_rows ??
        selectedDetail.filter((item) => item.status === "VALID").length,

      invalid:
        selectedImport.invalid_rows ??
        selectedDetail.filter((item) => item.status === "INVALID").length,
    };
  }, [selectedImport, selectedDetail]);

  // ========================================================================
  // MODAL
  // ========================================================================

  const backToHistory = () => {
    setSelectedImport(null);
    setSelectedDetail([]);
    setConfirmText("");
    setShowRollbackConfirm(false);
  };

  return (
    <>
      <Modal icon={<FiClock />} eyebrow="Import jadwal"
        open
        onClose={() => setShowModal(false)}
        size="2xl"
        title={selectedImport ? "Detail Import" : "History Import Jadwal"}
        description={
          selectedImport
            ? selectedImport.file_name || "-"
            : "Pilih import yang sudah di-commit untuk melihat data dan melakukan rollback."
        }
        footer={<Button variant="secondary" onClick={() => setShowModal(false)}>Tutup</Button>}
      >
        {!selectedImport ? (
          isLoading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Memuat history import">
              {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : history.length === 0 ? (
            <EmptyState title="Belum ada history import" description="Belum terdapat jadwal yang di-import menggunakan fitur bulk import." />
          ) : (
            <div className="rounded-xl border border-line">
              <Table maxHeight="60vh" style={{ minWidth: 720 }}>
                <thead>
                  <tr>
                    <Th align="center">No</Th>
                    <Th>File</Th>
                    <Th align="center">Total</Th>
                    <Th align="center">Valid</Th>
                    <Th align="center">Tanggal import</Th>
                    <Th align="center">Status</Th>
                    <Th align="center">Aksi</Th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item, index) => (
                    <Tr key={item.id_import}>
                      <Td muted className="text-center">{index + 1}</Td>
                      <Td>
                        <div className="font-semibold">{item.file_name || "-"}</div>
                        <div className="mt-0.5 text-[11px] text-fg-subtle">ID: {item.id_import}</div>
                      </Td>
                      <Td className="text-center tabular-nums">{item.total_rows ?? 0}</Td>
                      <Td className="text-center font-semibold tabular-nums text-success">{item.valid_rows ?? 0}</Td>
                      <Td className="whitespace-nowrap text-center">{formatDateTime(item.created_at)}</Td>
                      <Td className="text-center"><Badge tone="success">COMMITTED</Badge></Td>
                      <Td className="text-center">
                        <Button size="sm" variant="secondary" onClick={() => handleViewDetail(item)}>Lihat detail</Button>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <Button size="sm" variant="ghost" onClick={backToHistory}>
                <FiArrowLeft /> Kembali ke history
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => !isRollbackDisabled && setShowRollbackConfirm(true)}
                disabled={isRollbackDisabled || isLoadingDetail}
              >
                <FiRotateCcw /> {isRollbackDisabled ? "Rollback tidak tersedia" : "Rollback import"}
              </Button>
            </div>

            {isRollbackDisabled && <Alert tone="warning" title={rollbackRestriction.reason} />}

            {selectedSummary && (
              <div className="grid grid-cols-3 gap-3">
                <StatCard label="Total row" value={selectedSummary.total} />
                <StatCard label="Valid" value={selectedSummary.valid} />
                <StatCard label="Invalid" value={selectedSummary.invalid} />
              </div>
            )}

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
              <dt className="text-fg-muted">File</dt>
              <dd className="break-all font-semibold text-fg">{selectedImport.file_name || "-"}</dd>
              <dt className="text-fg-muted">Waktu import</dt>
              <dd className="font-semibold text-fg">{formatDateTime(selectedImport.created_at)}</dd>
            </dl>

            {isLoadingDetail ? (
              <div aria-busy="true" aria-label="Memuat detail import"><SkeletonText lines={5} /></div>
            ) : selectedDetail.length === 0 ? (
              <EmptyState title="Tidak ada detail import" />
            ) : (
              <div className="rounded-xl border border-line">
                <Table maxHeight="45vh" style={{ minWidth: 820 }}>
                  <thead>
                    <tr>
                      <Th align="center">Row</Th>
                      <Th>Kelas</Th>
                      <Th>Mentor</Th>
                      <Th align="center">Tanggal</Th>
                      <Th align="center">Jam</Th>
                      <Th>Topik</Th>
                      <Th align="center">Tipe</Th>
                      <Th align="center">Status</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDetail.map((detail, index) => {
                      const tipe = detail.type_pertemuan || detail.type_pertemuan_raw;
                      return (
                        <Tr key={detail.id_detail || index}>
                          <Td muted className="text-center text-xs">{detail.row_number ?? index + 1}</Td>
                          <Td className="font-semibold">{detail.nama_kelas_raw || detail.nama_kelas || "-"}</Td>
                          <Td>{detail.mentor_raw || detail.nama_mentor || "-"}</Td>
                          <Td className="whitespace-nowrap text-center">
                            {formatDate(detail.tanggal || detail.tanggal_efektif || detail.tanggal_jadwal)}
                          </Td>
                          <Td className="whitespace-nowrap text-center tabular-nums">
                            {formatTime(detail.waktu_mulai)} – {formatTime(detail.waktu_selesai)}
                          </Td>
                          <Td>{detail.topik_raw || detail.topik || "-"}</Td>
                          <Td className="text-center">{tipe ? <Badge tone={tipe === "ONLINE" ? "info" : "neutral"}>{tipe}</Badge> : "-"}</Td>
                          <Td className="text-center"><Badge tone="success">{detail.status || "-"}</Badge></Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
            )}
          </div>
        )}
      </Modal>

      {showRollbackConfirm && selectedImport && (
        <Modal icon={<FiRotateCcw />} eyebrow="Rollback import"
          open
          nested
          size="sm"
          onClose={closeRollbackConfirm}
          dismissible={!isRollbackLoading}
          title="Konfirmasi rollback"
          description="Seluruh jadwal dari import ini akan dihapus."
          footer={
            <>
              <Button variant="secondary" onClick={closeRollbackConfirm} disabled={isRollbackLoading}>Batal</Button>
              <Button
                variant="danger"
                onClick={handleRollback}
                loading={isRollbackLoading}
                disabled={isRollbackLoading || confirmText !== ROLLBACK_CONFIRM_TEXT}
              >
                {isRollbackLoading ? "Memproses…" : "Ya, rollback"}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Alert tone="danger" title={selectedImport.file_name || "-"}>
              Import ID <strong>{selectedImport.id_import}</strong> · {selectedImport.total_rows ?? 0} jadwal
            </Alert>
            <Field
              label={<>Ketik <span className="font-bold text-danger">{ROLLBACK_CONFIRM_TEXT}</span> untuk melanjutkan</>}
              htmlFor="rb-confirm"
              error={confirmText.length > 0 && confirmText !== ROLLBACK_CONFIRM_TEXT ? "Teks konfirmasi belum sesuai." : undefined}
            >
              <Input
                id="rb-confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                disabled={isRollbackLoading}
                placeholder={ROLLBACK_CONFIRM_TEXT}
                autoFocus
                autoComplete="off"
              />
            </Field>
          </div>
        </Modal>
      )}
    </>
  );
};

export default ImportHistoryModal;
