import React, { useMemo, useState } from "react";
import { FiUploadCloud, FiFileText, FiDownload } from "react-icons/fi";
import { Field, Select, FormHeader, FormSection, FormFooter, Button, Alert, Table, Th, Td, Tr, ModalShell } from "../../../components/ui";
import Api from "../../../services/Api.jsx";

const getPayloadLayers = (payload) => {
  const layers = [payload];
  if (payload?.data && !Array.isArray(payload.data)) {
    layers.push(payload.data);
  }
  if (payload?.result && typeof payload.result === "object") {
    layers.push(payload.result);
  }
  return layers;
};

const getFirstArray = (layers, keys) => {
  for (const layer of layers) {
    for (const key of keys) {
      if (Array.isArray(layer?.[key])) return layer[key];
    }
  }
  return [];
};

const getMessage = (payload, fallback) => {
  const layers = getPayloadLayers(payload);
  for (const layer of layers) {
    if (typeof layer?.message === "string" && layer.message.trim()) {
      return layer.message;
    }
  }
  return fallback;
};

const formatValue = (value) => {
  if (value == null || value === "") return "-";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

// resource/title/columnHint opsional: default = perilaku import kelompok (tidak berubah)
const ImportKelompokModal = ({
  batchData,
  onClose,
  onSuccess,
  resource = "kelompok",
  title = "Import Anggota Kelompok",
  columnHint = "Kolom wajib: nama_kelompok. Isi email dan/atau nama peserta.",
}) => {
  const [file, setFile] = useState(null);
  const [batchId, setBatchId] = useState("");
  const [validationResult, setValidationResult] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState("");
  const [formError, setFormError] = useState("");
  const [templateError, setTemplateError] = useState("");

  const resultPayload = importResult || validationResult;
  const payloadLayers = useMemo(
    () => getPayloadLayers(resultPayload),
    [resultPayload]
  );
  const previewRows = useMemo(
    () => getFirstArray(payloadLayers, ["preview", "rows", "valid_rows"]),
    [payloadLayers]
  );
  const errorRows = useMemo(
    () =>
      getFirstArray(payloadLayers, [
        "errors",
        "row_errors",
        "validation_errors",
        "invalid_rows",
      ]),
    [payloadLayers]
  );
  const previewColumns = useMemo(
    () =>
      previewRows.length > 0 && typeof previewRows[0] === "object"
        ? Object.keys(previewRows[0])
        : [],
    [previewRows]
  );
  const hasValidationErrors =
    errorRows.length > 0 ||
    payloadLayers.some(
      (layer) =>
        layer?.status === "error" ||
        layer?.status === false ||
        layer?.success === false
    );
  const canImport =
    Boolean(validationResult) &&
    !hasValidationErrors &&
    !isValidating &&
    !isImporting &&
    !downloadingFormat;

  const resetResults = () => {
    setValidationResult(null);
    setImportResult(null);
    setFormError("");
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    resetResults();
  };

  const handleBatchChange = (event) => {
    setBatchId(event.target.value);
    resetResults();
  };

  const handleDownloadTemplate = async (format) => {
    setDownloadingFormat(format);
    setTemplateError("");

    try {
      const params = new URLSearchParams();
      if (batchId) params.set("id_batch", batchId);
      params.set("format", format);
      const query = params.toString();
      const response = await Api.get(
        `/${resource}/bulk/template${query ? `?${query}` : ""}`,
        { responseType: "blob" }
      );
      const extension = format === "xlsx" ? "xlsx" : "csv";
      const contentType =
        format === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "text/csv;charset=utf-8";
      const blob = new Blob([response.data], { type: contentType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `template_import_${resource}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (requestError) {
      console.error("Gagal mengunduh template kelompok:", requestError);
      let message =
        requestError.response?.data?.message ||
        "Gagal mengunduh template. Silakan coba lagi.";

      if (requestError.response?.data instanceof Blob) {
        try {
          const responseText = await requestError.response.data.text();
          const errorPayload = JSON.parse(responseText);
          message = errorPayload.message || errorPayload.error || message;
        } catch (parseError) {
          console.error("Gagal membaca respons error template:", parseError);
        }
      }

      setTemplateError(message);
    } finally {
      setDownloadingFormat("");
    }
  };

  const submitImport = async (dryRun) => {
    if (!file || !batchId) {
      setFormError("Pilih file dan batch terlebih dahulu.");
      return null;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("id_batch", batchId);
    formData.append("dry_run", String(dryRun));

    const response = await Api.post(`/${resource}/bulk/import`, formData);
    return response.data;
  };

  const handleValidate = async (event) => {
    event.preventDefault();
    resetResults();
    setIsValidating(true);

    try {
      const result = await submitImport(true);
      setValidationResult(result);
      if (
        !getFirstArray(getPayloadLayers(result), [
          "errors",
          "row_errors",
          "validation_errors",
          "invalid_rows",
        ]).length &&
        !getPayloadLayers(result).some(
          (layer) =>
            layer?.status === "error" ||
            layer?.status === false ||
            layer?.success === false
        )
      ) {
        setFormError("");
      }
    } catch (requestError) {
      console.error("Gagal memvalidasi import kelompok:", requestError);
      const responsePayload = requestError.response?.data;
      if (responsePayload) {
        setValidationResult(responsePayload);
      } else {
        setFormError(
          "Validasi gagal karena masalah jaringan. Periksa koneksi lalu coba lagi."
        );
      }
    } finally {
      setIsValidating(false);
    }
  };

  const handleImport = async () => {
    if (!canImport) return;
    setFormError("");
    setIsImporting(true);

    try {
      const result = await submitImport(false);
      setImportResult(result);
      const resultLayers = getPayloadLayers(result);
      const resultErrors = getFirstArray(resultLayers, [
        "errors",
        "row_errors",
        "validation_errors",
        "invalid_rows",
      ]);
      const failed = resultErrors.length > 0 || resultLayers.some(
        (layer) =>
          layer?.status === "error" ||
          layer?.status === false ||
          layer?.success === false
      );

      if (!failed) onSuccess();
    } catch (requestError) {
      console.error("Gagal mengimpor anggota kelompok:", requestError);
      if (requestError.response?.data) {
        setImportResult(requestError.response.data);
      } else {
        setFormError(
          "Import gagal karena masalah jaringan. Periksa koneksi lalu coba lagi."
        );
      }
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <ModalShell size="xl" onClose={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="import-kelompok-title">
        <span id="import-kelompok-title" className="sr-only">{title}</span>
        <FormHeader icon={<FiUploadCloud size={22} />} eyebrow="Import massal" title={title} description={columnHint} />

        <form onSubmit={handleValidate} className="space-y-6">
          <FormSection step="01" title="Batch & file">
            <Field label="Batch" required>
              <Select required value={batchId} onChange={handleBatchChange} placeholder="Pilih batch">
                <option value="">Pilih batch</option>
                {batchData.map((batch) => (
                  <option key={batch.id_batch} value={batch.id_batch}>
                    {batch.nama_batch}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="File CSV atau XLSX" required hint={file ? `File dipilih: ${file.name}` : undefined}>
              <input
                required
                type="file"
                accept=".csv,.xlsx"
                onChange={handleFileChange}
                className="block w-full rounded-xl border border-line bg-white p-1.5 text-sm text-fg-muted file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:font-semibold file:text-fg hover:file:bg-accent-50"
              />
            </Field>
          </FormSection>

          <FormSection step="02" title="Template">
            <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface/60 p-4 sm:col-span-2 sm:flex-row sm:items-center">
              <FiFileText size={22} className="shrink-0 text-fg-subtle" />
              <p className="min-w-0 flex-1 text-xs text-fg-muted">
                Batch yang dipilih dipakai untuk mengisi daftar anggota dan dropdown nama kelompok pada template Excel. Jika batch belum dipilih,
                template dibuat tanpa filter batch.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={<FiDownload />} onClick={() => handleDownloadTemplate("xlsx")} disabled={Boolean(downloadingFormat)}>
                  {downloadingFormat === "xlsx" ? "Mengunduh…" : "Excel"}
                </Button>
                <Button size="sm" variant="secondary" icon={<FiDownload />} onClick={() => handleDownloadTemplate("csv")} disabled={Boolean(downloadingFormat)}>
                  {downloadingFormat === "csv" ? "Mengunduh…" : "CSV"}
                </Button>
              </div>
            </div>
            {templateError && <Alert tone="danger" title={templateError} className="sm:col-span-2" />}
          </FormSection>

          {formError && <Alert tone="danger" title={formError} />}

          {resultPayload && (
            <FormSection step="03" title="Hasil">
              <div className="space-y-3 sm:col-span-2" role="status">
                <Alert
                  tone={hasValidationErrors ? "danger" : "success"}
                  title={getMessage(
                    resultPayload,
                    hasValidationErrors
                      ? "Validasi menemukan error. Data belum diimpor."
                      : importResult
                        ? "Import selesai."
                        : "Validasi berhasil. Periksa preview sebelum import."
                  )}
                >
                  {canImport && "Tidak ada error validasi. Tekan Import Data untuk menyimpan seluruh anggota."}
                </Alert>
                {errorRows.length > 0 && (
                  <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-danger/20 bg-white p-3 text-[13px] text-danger">
                    {errorRows.map((error, index) => (
                      <li key={index} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                        <span>
                          {typeof error === "string"
                            ? error
                            : [error.row != null ? `Baris ${error.row}` : null, error.message || error.error || error.reason, error.email, error.nama]
                                .filter(Boolean)
                                .join(": ") || JSON.stringify(error)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {previewRows.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-line">
                    <p className="border-b border-line bg-surface px-3 py-2 text-[13px] font-semibold text-fg">
                      Preview <span className="font-normal text-fg-muted">({previewRows.length} baris ditampilkan)</span>
                    </p>
                    <Table maxHeight="40vh">
                      <thead>
                        <tr>
                          {previewColumns.map((column) => (
                            <Th key={column}>{column}</Th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {previewRows.map((row, index) => (
                          <Tr key={index}>
                            {previewColumns.map((column) => (
                              <Td key={column}>{formatValue(row?.[column])}</Td>
                            ))}
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </div>
            </FormSection>
          )}

          <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
            <Button variant="ghost" onClick={onClose}>
              Tutup
            </Button>
            <Button type="submit" variant="secondary" loading={isValidating} disabled={isImporting || Boolean(downloadingFormat) || !file || !batchId}>
              {isValidating ? "Memvalidasi…" : "Validasi & Preview"}
            </Button>
            <Button onClick={handleImport} loading={isImporting} disabled={!canImport}>
              {isImporting ? "Mengimpor…" : "Import Data"}
            </Button>
          </FormFooter>
        </form>
      </section>
    </ModalShell>
  );
};

export default ImportKelompokModal;
