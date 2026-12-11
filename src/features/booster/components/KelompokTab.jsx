import React, { useCallback, useEffect, useState } from "react";
import { FiUsers, FiPlus, FiEdit2, FiTrash2, FiArrowLeft } from "react-icons/fi";
import {
  Button, IconButton, Field, Input, FormHeader, Table, Th, Td, Tr, TableSkeleton, EmptyState, ModalShell
} from "../../../components/ui";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import AnggotaPanel from "./AnggotaPanel.jsx";
import { getErrorMessage } from "../boosterShared";

const KelompokTab = ({ idBooster, onChanged }) => {
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  // null = tertutup, {} = tambah, {id_booster_kelompok,...} = edit
  const [form, setForm] = useState(null);
  const [namaInput, setNamaInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [anggotaKelompok, setAnggotaKelompok] = useState(null);
  const [anggota, setAnggota] = useState([]);

  const refresh = () => {
    setRefreshKey((key) => key + 1);
    onChanged?.();
  };

  useEffect(() => {
    let isCurrentRequest = true;
    setIsLoading(true);
    Api.get(`/booster/${idBooster}/kelompok`)
      .then((response) => isCurrentRequest && setRows(response.data?.data || []))
      .catch((requestError) => {
        console.error("Gagal memuat kelompok booster:", requestError);
        toast.error(getErrorMessage(requestError, "Gagal memuat kelompok booster."));
      })
      .finally(() => isCurrentRequest && setIsLoading(false));
    return () => {
      isCurrentRequest = false;
    };
  }, [idBooster, refreshKey]);

  const loadAnggota = useCallback(async (idKelompok) => {
    try {
      const response = await Api.get(`/booster/kelompok/${idKelompok}`);
      setAnggota(response.data?.data?.anggota || []);
    } catch (requestError) {
      console.error("Gagal memuat anggota kelompok:", requestError);
      toast.error(getErrorMessage(requestError, "Gagal memuat anggota kelompok."));
    }
  }, []);

  useEffect(() => {
    if (anggotaKelompok) loadAnggota(anggotaKelompok.id_booster_kelompok);
  }, [anggotaKelompok, loadAnggota]);

  const openForm = (kelompok) => {
    setForm(kelompok);
    setNamaInput(kelompok.nama_kelompok || "");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!namaInput.trim()) {
      toast.error("Nama kelompok wajib diisi.");
      return;
    }
    setIsSaving(true);
    try {
      const payload = { nama_kelompok: namaInput.trim() };
      if (form.id_booster_kelompok) await Api.put(`/booster/kelompok/${form.id_booster_kelompok}`, payload);
      else await Api.post(`/booster/${idBooster}/kelompok`, payload);
      toast.success("Kelompok booster berhasil disimpan.");
      setForm(null);
      refresh();
    } catch (requestError) {
      console.error("Gagal menyimpan kelompok booster:", requestError);
      toast.error(getErrorMessage(requestError, "Gagal menyimpan kelompok booster."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (kelompok) => {
    ConfirmToast(`Hapus kelompok "${kelompok.nama_kelompok}" beserta anggotanya?`, async () => {
      try {
        await Api.delete(`/booster/kelompok/${kelompok.id_booster_kelompok}`);
        toast.success("Kelompok booster berhasil dihapus.");
        refresh();
      } catch (requestError) {
        console.error("Gagal menghapus kelompok booster:", requestError);
        toast.error(getErrorMessage(requestError, "Gagal menghapus kelompok booster."));
      }
    });
  };

  if (anggotaKelompok) {
    const idKelompok = anggotaKelompok.id_booster_kelompok;
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            setAnggotaKelompok(null);
            setAnggota([]);
            refresh();
          }}
          className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-fg-muted hover:text-fg"
        >
          <FiArrowLeft size={14} /> Kembali ke daftar kelompok
        </button>
        <h3 className="mb-1 text-base font-bold text-fg">Anggota {anggotaKelompok.nama_kelompok}</h3>
        <p className="mb-3 text-xs text-fg-subtle">
          Hanya peserta booster ini yang bisa ditambahkan. Kelompok booster dipakai untuk jadwal OFFLINE.
        </p>
        <AnggotaPanel
          label={`kelompok ${anggotaKelompok.nama_kelompok}`}
          rows={anggota}
          rowIdKey="id_booster_kelompok_peserta"
          tersediaUrl={`/booster/kelompok/${idKelompok}/peserta-tersedia`}
          assignUrl={`/booster/kelompok/${idKelompok}/peserta`}
          deleteUrl={(row) => `/booster/kelompok/peserta/${row.id_booster_kelompok_peserta}`}
          pindahKey="nama_kelompok_saat_ini"
          pindahLabel="Kelompok saat ini"
          onChanged={() => loadAnggota(idKelompok)}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-fg-muted">Kelompok kecil di dalam booster, dipakai untuk jadwal OFFLINE per kelompok.</p>
        <Button icon={<FiPlus />} onClick={() => openForm({})}>
          Tambah Kelompok
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-line">
        {isLoading ? (
          <TableSkeleton rows={4} columns={[{ key: "no", header: "No" }, { key: 1, header: "Nama Kelompok" }, { key: 2, header: "Anggota" }, { key: "aksi", header: "Aksi" }]} />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th align="center" className="w-12">No</Th>
                  <Th>Nama Kelompok</Th>
                  <Th>Anggota</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((kelompok, index) => (
                  <Tr key={kelompok.id_booster_kelompok}>
                    <Td muted className="text-center tabular-nums">{index + 1}</Td>
                    <Td className="font-semibold">{kelompok.nama_kelompok}</Td>
                    <Td>
                      <button
                        type="button"
                        onClick={() => setAnggotaKelompok(kelompok)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-fg transition-colors hover:border-accent hover:bg-accent-50"
                      >
                        <FiUsers size={13} className="text-fg-subtle" />
                        <span className="tabular-nums">{kelompok.jumlah_anggota ?? 0}</span> anggota
                      </button>
                    </Td>
                    <Td className="text-right">
                      <div className="inline-flex gap-1.5">
                        <IconButton label="Kelola anggota" onClick={() => setAnggotaKelompok(kelompok)}>
                          <FiUsers />
                        </IconButton>
                        <IconButton label="Ubah nama kelompok" onClick={() => openForm(kelompok)}>
                          <FiEdit2 />
                        </IconButton>
                        <IconButton label="Hapus kelompok" tone="danger" onClick={() => handleDelete(kelompok)}>
                          <FiTrash2 />
                        </IconButton>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            {rows.length === 0 && <EmptyState title="Belum ada kelompok" description="Belum ada kelompok pada booster ini." />}
          </>
        )}
      </div>

      {form && (
        <ModalShell onClose={() => !isSaving && setForm(null)}>
          <form onSubmit={handleSave} role="dialog" aria-modal="true">
            <FormHeader
              icon={<FiUsers size={22} />}
              eyebrow="Kelompok booster"
              title={form.id_booster_kelompok ? "Ubah Nama Kelompok" : "Tambah Kelompok Booster"}
            />
            <Field label="Nama kelompok" required>
              <Input value={namaInput} onChange={(event) => setNamaInput(event.target.value)} placeholder="Nama kelompok" aria-label="Nama kelompok" autoFocus />
            </Field>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setForm(null)} disabled={isSaving}>
                Batal
              </Button>
              <Button type="submit" loading={isSaving}>
                {isSaving ? "Menyimpan…" : "Simpan"}
              </Button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

export default KelompokTab;
