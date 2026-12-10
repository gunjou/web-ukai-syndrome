import React, { useState } from "react";
import { toast } from "react-toastify";
import Api from "../../../utils/Api.jsx";
import { getErrorMessage } from "./boosterShared";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booster-form-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="booster-form-title" className="mb-4 text-lg font-bold">
          {isEdit ? "Edit Booster" : "Tambah Booster"}
        </h2>
        <label className="mb-3 block text-sm font-semibold">
          Batch
          <select
            value={idBatch}
            onChange={(event) => setIdBatch(event.target.value)}
            className="mt-1 w-full rounded-lg border bg-white px-3 py-2 font-normal"
          >
            <option value="">Pilih batch</option>
            {batchData.map((batch) => (
              <option key={batch.id_batch} value={batch.id_batch}>
                {batch.nama_batch}
              </option>
            ))}
          </select>
          {isEdit && (
            <span className="mt-1 block text-xs font-normal text-gray-500">
              Batch hanya bisa diganti selama booster belum memiliki peserta.
            </span>
          )}
        </label>
        <label className="mb-3 block text-sm font-semibold">
          Nama Booster
          <input
            value={nama}
            onChange={(event) => setNama(event.target.value)}
            maxLength={150}
            className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
            placeholder="Contoh: Booster Farmakologi"
          />
        </label>
        <label className="mb-3 block text-sm font-semibold">
          Deskripsi (opsional)
          <textarea
            value={deskripsi}
            onChange={(event) => setDeskripsi(event.target.value)}
            rows={3}
            className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
          />
        </label>
        {error && (
          <p className="mb-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-gray-100"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
          >
            {isSaving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BoosterFormModal;
