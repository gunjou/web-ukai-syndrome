import React, { useState } from "react";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api.jsx";
import { getErrorMessage } from "../boosterShared";
import { FiZap } from "react-icons/fi";
import { Field, Input, Textarea, Select, FormHeader, FormSection, FormFooter, Button, Alert, ModalShell } from "../../../components/ui";

// booster kosong ({}) = tambah, booster berisi id_booster = edit
const BoosterFormModal = ({ booster, batchData, onClose, onSuccess }) => {
  const isEdit = Boolean(booster?.id_booster);
  const [idBatch, setIdBatch] = useState(booster?.id_batch ? String(booster.id_batch) : "");
  const [nama, setNama] = useState(booster?.nama_booster || "");
  const [deskripsi, setDeskripsi] = useState(booster?.deskripsi || "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!idBatch || !nama.trim()) {
      setError("Batch dan nama booster wajib diisi.");
      return;
    }
    setIsSaving(true);
    setError("");
    const payload = {
      id_batch: Number(idBatch),
      nama_booster: nama.trim(),
      deskripsi: deskripsi.trim() || null,
    };
    try {
      if (isEdit) await Api.put(`/booster/${booster.id_booster}`, payload);
      else await Api.post("/booster", payload);
      toast.success(isEdit ? "Booster berhasil diperbarui." : "Booster berhasil ditambahkan.");
      onSuccess();
    } catch (requestError) {
      console.error("Gagal menyimpan booster:", requestError);
      setError(getErrorMessage(requestError, "Gagal menyimpan booster. Silakan coba lagi."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalShell onClose={isSaving ? () => {} : onClose} size="md">
      <form onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="booster-form-title">
        <span id="booster-form-title" className="sr-only">
          {isEdit ? "Edit Booster" : "Tambah Booster"}
        </span>
        <FormHeader
          icon={<FiZap size={22} />}
          eyebrow={isEdit ? "Edit booster" : "Booster baru"}
          title={nama || (isEdit ? "Edit Booster" : "Tambah Booster")}
          description="Program intensif untuk peserta dalam satu batch."
        />
        <div className="space-y-6">
          <FormSection step="01" title="Identitas">
            <Field label="Nama booster" required className="sm:col-span-2">
              <Input value={nama} onChange={(event) => setNama(event.target.value)} maxLength={150} placeholder="Contoh: Booster Farmakologi" />
            </Field>
            <Field label="Deskripsi" hint="Opsional" className="sm:col-span-2">
              <Textarea value={deskripsi} onChange={(event) => setDeskripsi(event.target.value)} rows={3} />
            </Field>
          </FormSection>
          <FormSection step="02" title="Batch">
            <Field
              label="Batch"
              required
              className="sm:col-span-2"
              hint={isEdit ? "Batch hanya bisa diganti selama booster belum memiliki peserta." : undefined}
            >
              <Select value={idBatch} onChange={(event) => setIdBatch(event.target.value)} placeholder="Pilih batch">
                <option value="">Pilih batch</option>
                {batchData.map((batch) => (
                  <option key={batch.id_batch} value={batch.id_batch}>
                    {batch.nama_batch}
                  </option>
                ))}
              </Select>
            </Field>
          </FormSection>
          {error && <Alert tone="danger" title={error} />}
        </div>
        <FormFooter note={<><span className="text-danger">*</span> wajib diisi</>}>
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" loading={isSaving}>
            {isSaving ? "Menyimpan…" : "Simpan"}
          </Button>
        </FormFooter>
      </form>
    </ModalShell>
  );
};

export default BoosterFormModal;
