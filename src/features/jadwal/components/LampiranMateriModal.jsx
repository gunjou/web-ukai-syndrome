import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FiPaperclip } from "react-icons/fi";
import Select from "react-select";
import debounce from "lodash/debounce";
import {
  LuExternalLink,
  LuFileText,
  LuPaperclip,
  LuTrash2,
  LuUnlink,
  LuVideo,
} from "react-icons/lu";
import {
  Modal, Button, IconButton, Field, Input, Checkbox, SegmentedControl, Badge, Skeleton, EmptyState, reactSelectStyles, toast,
} from "../../../components/ui";

import Api from "../../../services/Api.jsx";
import { isR2, openVideoTab } from "../../../services/videoR2.js";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import { VideoSourceInput } from "../../konten/components/VideoR2Panel.jsx";
import GroupJadwalInfo from "./GroupJadwalInfo.jsx";

// ========================================================================
// MODAL - LAMPIRAN MATERI PADA 1 GROUP JADWAL
// Lampirkan / lepas / buat berlaku untuk SEMUA jadwal (kelas/kelompok) di group.
// Materi dibatasi ke modul "Materi Offline" (tidak terhubung ke kelas -> tidak tampil di modul peserta).
// ========================================================================

// shortcut: id modul "Materi Offline" di-hardcode; pindah ke config/env bila ada DB lain (staging)
const MATERI_OFFLINE_MODUL_ID = 200;

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// Format sama seperti generate_judul backend: "dd Mon yy_nickname_topik"
export const buildJudulOtomatis = (group) => {
  const raw = String(group?.tanggal_efektif || group?.tanggal || "").slice(0, 10);
  const [y, m, d] = raw.split("-");
  const tanggal = y && m && d ? `${d} ${BULAN[Number(m) - 1]} ${y.slice(2)}` : "";
  const mentor = group?.nickname_mentor || group?.nama_mentor || "";
  const topik = group?.topik || "Materi Offline";
  return [tanggal, mentor, topik].filter(Boolean).join("_");
};

const FORM_AWAL = {
  modeJudul: "otomatis",
  judul: "",
  tipe_materi: "document",
  url_file: "",
  is_downloadable: 0,
};

// Dipakai VideoSourceInput (komponen lama) agar inputnya setara Input admin.
const inputClass = "block h-10 w-full rounded-xl border border-line bg-white px-3 text-sm text-fg focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20";

// Menu react-select di atas Modal (z-60).
const selectStyles = { ...reactSelectStyles, menuPortal: (b) => ({ ...b, zIndex: 80 }) };

const LampiranMateriModal = ({ group, onClose }) => {
  const idJadwal = useMemo(
    () =>
      (Array.isArray(group?.classes) ? group.classes : [])
        .map((c) => c.id_jadwal)
        .filter(Boolean),
    [group],
  );
  const judulOtomatis = useMemo(() => buildJudulOtomatis(group), [group]);

  const [tab, setTab] = useState("pilih"); // "pilih" | "buat"
  const [lampiran, setLampiran] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [options, setOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [selected, setSelected] = useState([]);
  const [form, setForm] = useState(FORM_AWAL);

  const fetchLampiran = useCallback(async () => {
    if (idJadwal.length === 0) return setLoading(false);
    setLoading(true);
    try {
      const params = new URLSearchParams();
      idJadwal.forEach((id) => params.append("id_jadwal", id));
      const res = await Api.get(`/jadwal-materi/group?${params.toString()}`);
      setLampiran(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Gagal mengambil lampiran materi");
    } finally {
      setLoading(false);
    }
  }, [idJadwal]);

  const fetchOptions = useMemo(
    () =>
      debounce(async (search) => {
        setOptionsLoading(true);
        try {
          const params = new URLSearchParams({ limit: 50, id_modul: MATERI_OFFLINE_MODUL_ID });
          if (search) params.append("search", search);
          const res = await Api.get(`/jadwal-materi/materi-options?${params.toString()}`);
          setOptions(
            (res.data.data || []).map((m) => ({ value: m.id_materi, label: m.judul })),
          );
        } catch (err) {
          toast.error("Gagal mengambil daftar materi");
        } finally {
          setOptionsLoading(false);
        }
      }, 400),
    [],
  );

  useEffect(() => {
    fetchLampiran();
    fetchOptions("");
    return () => fetchOptions.cancel();
  }, [fetchLampiran, fetchOptions]);

  const refresh = () => {
    fetchLampiran();
    fetchOptions("");
  };

  const lampirkan = (idMateri) =>
    Api.post("/jadwal-materi/group", { id_jadwal: idJadwal, id_materi: idMateri });

  // ===================== PILIH MATERI YANG ADA =====================
  const handleLampirkan = async () => {
    if (selected.length === 0) return;
    setSaving(true);
    try {
      const res = await lampirkan(selected.map((s) => s.value));
      toast.success(res.data.message || "Materi dilampirkan");
      setSelected([]);
      refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Gagal melampirkan materi");
    } finally {
      setSaving(false);
    }
  };

  // ===================== BUAT MATERI BARU =====================
  const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const judulFinal = (form.modeJudul === "otomatis" ? judulOtomatis : form.judul).trim();

  const handleBuat = async (e) => {
    e.preventDefault();
    if (!judulFinal) return toast.error("Judul materi wajib diisi");
    if (!form.url_file.trim()) {
      return toast.error(
        form.tipe_materi === "video"
          ? "Upload video atau isi link Google Drive terlebih dahulu"
          : "Link dokumen wajib diisi",
      );
    }

    setSaving(true);
    let created;
    try {
      const res = await Api.post("/materi", {
        id_modul: MATERI_OFFLINE_MODUL_ID,
        tipe_materi: form.tipe_materi,
        judul: judulFinal,
        url_file: form.url_file.trim(),
        visibility: "hold",
        is_downloadable: Number(form.is_downloadable),
      });
      created = res.data.data;
    } catch (err) {
      setSaving(false);
      return toast.error(err.response?.data?.message || "Gagal membuat materi");
    }

    try {
      await lampirkan([created.id_materi]);
      toast.success(`Materi "${created.judul}" dibuat dan dilampirkan`);
      setForm(FORM_AWAL);
      setTab("pilih");
      refresh();
    } catch (err) {
      // materi sudah tersimpan; admin cukup lampirkan ulang dari tab "Pilih materi"
      toast.error(
        `Materi "${created.judul}" tersimpan, tapi gagal dilampirkan. Lampirkan lewat tab Pilih materi.`,
      );
      refresh();
    } finally {
      setSaving(false);
    }
  };

  // ===================== LEPAS / NONAKTIFKAN =====================
  const handleLepas = (item) =>
    ConfirmToast(`Lepas "${item.judul}" dari jadwal ini? Materinya tetap ada.`, async () => {
      try {
        const res = await Api.delete("/jadwal-materi/group", {
          data: { id_jadwal: idJadwal, id_materi: [item.id_materi] },
        });
        toast.success(res.data.message || "Lampiran dilepas");
        refresh();
      } catch (err) {
        toast.error(err.response?.data?.message || "Gagal melepas lampiran");
      }
    });

  const handleNonaktifkan = (item) =>
    ConfirmToast(
      `Nonaktifkan materi "${item.judul}"? Materi hilang dari SEMUA jadwal yang melampirkannya.`,
      async () => {
        try {
          await Api.delete(`/materi/${item.id_materi}`);
          toast.success(`Materi "${item.judul}" dinonaktifkan`);
          refresh();
        } catch (err) {
          toast.error(err.response?.data?.message || "Gagal menonaktifkan materi");
        }
      },
    );

  const bukaMateri = (item) => openVideoTab("materi", item.id_materi, item.url_file);

  if (!group) return null;

  const terlampir = new Set(lampiran.map((l) => l.id_materi));

  return (
    <Modal icon={<FiPaperclip />} eyebrow="Materi jadwal"
      open
      onClose={onClose}
      size="lg"
      title="Lampiran Materi"
      description={`Berlaku untuk ${idJadwal.length} jadwal di group ini`}
      footer={<Button variant="secondary" onClick={onClose}>Tutup</Button>}
    >
      <div className="space-y-5">
        <GroupJadwalInfo group={group} />

        {/* daftar lampiran */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-fg">Materi terlampir</h3>
            <Badge>{lampiran.length}</Badge>
          </div>

          {loading ? (
            <div className="space-y-2" aria-busy="true">
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
            </div>
          ) : lampiran.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line">
              <EmptyState title="Belum ada materi terlampir" description="Pilih materi yang ada atau buat materi baru di bawah." />
            </div>
          ) : (
            <ul className="space-y-2">
              {lampiran.map((item) => {
                const video = item.tipe_materi === "video";
                const bisaDibuka = isR2(item.url_file) || /^https?:\/\//.test(item.url_file || "");
                const materiOffline = item.id_modul === MATERI_OFFLINE_MODUL_ID;
                return (
                  <li key={item.id_materi} className="group flex items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:bg-[#fdf9ef]">
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${video ? "bg-brand-50 text-brand" : "bg-info-50 text-info"}`}
                      aria-hidden="true"
                    >
                      {video ? <LuVideo className="h-5 w-5" /> : <LuFileText className="h-5 w-5" />}
                    </span>

                    <div className="min-w-0 flex-1">
                      {bisaDibuka ? (
                        <button
                          type="button"
                          onClick={() => bukaMateri(item)}
                          className="inline-flex max-w-full items-center gap-1 text-left text-sm font-semibold text-fg hover:underline"
                          title="Buka materi"
                        >
                          <span className="truncate">{item.judul}</span>
                          <LuExternalLink className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      ) : (
                        <p className="truncate text-sm font-semibold text-fg">{item.judul}</p>
                      )}
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-fg-muted">
                        {video ? "Video" : "Dokumen"} · {item.judul_modul || "-"}
                        {item.jumlah_jadwal < idJadwal.length && (
                          <Badge tone="warning" className="px-1.5 py-0 text-[11px]">
                            {item.jumlah_jadwal}/{idJadwal.length} jadwal
                          </Badge>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <IconButton label={`Lepas ${item.judul} dari jadwal`} onClick={() => handleLepas(item)}>
                        <LuUnlink />
                      </IconButton>
                      {materiOffline && (
                        <IconButton label={`Nonaktifkan materi ${item.judul}`} tone="danger" onClick={() => handleNonaktifkan(item)}>
                          <LuTrash2 />
                        </IconButton>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* tambah materi */}
        <section className="rounded-xl border border-line bg-surface/60 p-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-fg">
              <LuPaperclip className="h-4 w-4" /> Tambah materi
            </h3>
            <SegmentedControl
              label="Cara"
              value={tab}
              onChange={setTab}
              options={[
                { value: "pilih", label: "Pilih" },
                { value: "buat", label: "Buat baru" },
              ]}
            />
          </div>

          {tab === "pilih" ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="min-w-0 flex-1">
                <label htmlFor="pilih-materi" className="sr-only">
                  Pilih materi dari modul Materi Offline
                </label>
                <Select
                  inputId="pilih-materi"
                  isMulti
                  isSearchable
                  isLoading={optionsLoading}
                  options={options.filter((o) => !terlampir.has(o.value))}
                  value={selected}
                  onChange={(val) => setSelected(val || [])}
                  onInputChange={(val, meta) => {
                    if (meta.action === "input-change") fetchOptions(val);
                  }}
                  filterOption={null}
                  menuPlacement="auto"
                  menuPortalTarget={document.body}
                  styles={selectStyles}
                  placeholder="Cari materi offline…"
                  noOptionsMessage={() => "Materi tidak ditemukan"}
                />
              </div>
              <Button onClick={handleLampirkan} loading={saving} disabled={saving || selected.length === 0}>
                {saving ? "Menyimpan…" : "Lampirkan"}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleBuat} className="space-y-3">
              <Field label="Judul">
                <div className="space-y-2">
                  <SegmentedControl
                    label="Judul"
                    value={form.modeJudul}
                    onChange={(val) => setField("modeJudul", val)}
                    options={[
                      { value: "otomatis", label: "Otomatis" },
                      { value: "manual", label: "Manual" },
                    ]}
                  />
                  {form.modeJudul === "otomatis" ? (
                    <p className="break-all rounded-xl border border-dashed border-line bg-white px-3 py-2 text-sm text-fg">{judulOtomatis || "-"}</p>
                  ) : (
                    <Input type="text" aria-label="Judul materi" value={form.judul} onChange={(e) => setField("judul", e.target.value)} placeholder="Judul materi" />
                  )}
                </div>
              </Field>

              <Field label="Tipe">
                <SegmentedControl
                  label="Tipe materi"
                  value={form.tipe_materi}
                  onChange={(val) => setForm((prev) => ({ ...prev, tipe_materi: val, url_file: "" }))}
                  options={[
                    { value: "document", label: "Dokumen" },
                    { value: "video", label: "Video" },
                  ]}
                />
              </Field>

              <Field label={form.tipe_materi === "video" ? "Sumber video" : "Link dokumen"}>
                {form.tipe_materi === "video" ? (
                  <VideoSourceInput urlFile={form.url_file} onChange={(val) => setField("url_file", val)} inputClassName={inputClass} />
                ) : (
                  <Input
                    type="url"
                    aria-label="Link dokumen"
                    value={form.url_file}
                    onChange={(e) => setField("url_file", e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                  />
                )}
              </Field>

              <div className="flex items-center justify-between gap-3 pt-1">
                <Checkbox
                  label="Boleh diunduh peserta"
                  checked={Number(form.is_downloadable) === 1}
                  onChange={(e) => setField("is_downloadable", e.target.checked ? 1 : 0)}
                />
                <Button type="submit" loading={saving} disabled={saving}>
                  {saving ? "Menyimpan…" : "Simpan & Lampirkan"}
                </Button>
              </div>
            </form>
          )}
        </section>
      </div>
    </Modal>
  );
};

export default LampiranMateriModal;
