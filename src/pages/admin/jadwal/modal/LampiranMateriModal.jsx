import React, { useCallback, useEffect, useMemo, useState } from "react";
import Select from "react-select";
import debounce from "lodash/debounce";
import { AiOutlineClose } from "react-icons/ai";
import {
  LuCalendar,
  LuClock,
  LuExternalLink,
  LuFileText,
  LuPaperclip,
  LuPlus,
  LuSearch,
  LuTrash2,
  LuUnlink,
  LuUser,
  LuUsers,
  LuVideo,
} from "react-icons/lu";
import { toast } from "react-toastify";

import Api from "../../../../utils/Api.jsx";
import { isR2, openVideoTab } from "../../../../utils/videoR2.js";
import { ConfirmToast } from "../../modal/ConfirmToast.jsx";
import { VideoSourceInput } from "../../components/VideoR2Panel.jsx";
import {
  formatJamGroup,
  formatTanggalGroup,
  getGroupTargetNames,
} from "./GroupJadwalInfo.jsx";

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

const inputClass =
  "mt-1.5 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-300";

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
  const targetNames = getGroupTargetNames(group);
  const tanggal = group.tanggal_efektif || group.tanggal;
  const jamMulai = group.waktu_mulai_efektif || group.waktu_mulai;
  const jamSelesai = group.waktu_selesai_efektif || group.waktu_selesai;

  const tabClass = (aktif) =>
    `flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
      aktif ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lampiran-materi-title"
        className="max-h-[90vh] w-full max-w-2xl animate-fade-in-down overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* ================= HEADER ================= */}
        <div className="sticky top-0 z-10 border-b border-gray-100 bg-white px-6 pb-4 pt-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <LuPaperclip className="h-5 w-5" />
              </span>
              <div>
                <h2 id="lampiran-materi-title" className="text-lg font-bold leading-tight text-gray-800">
                  Lampiran Materi
                </h2>
                <p className="text-xs text-gray-500">
                  Berlaku untuk {idJadwal.length} jadwal di group ini
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors duration-200 hover:bg-yellow-500 hover:text-white"
              aria-label="Tutup modal"
            >
              <AiOutlineClose size={18} />
            </button>
          </div>

          {/* ringkasan jadwal */}
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-gray-700">
              <LuCalendar className="h-3.5 w-3.5" />
              {formatTanggalGroup(tanggal)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-gray-700">
              <LuClock className="h-3.5 w-3.5" />
              {formatJamGroup(jamMulai)} – {formatJamGroup(jamSelesai)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-gray-700">
              <LuUser className="h-3.5 w-3.5" />
              {group.nickname_mentor || group.nama_mentor || "-"}
            </span>
            {group.type_pertemuan && (
              <span className="rounded-full bg-purple-100 px-2.5 py-1 font-semibold uppercase text-purple-700">
                {group.type_pertemuan}
              </span>
            )}
          </div>
          {targetNames.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-gray-500">
              <LuUsers className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="line-clamp-2">{targetNames.join(", ")}</span>
            </p>
          )}
        </div>

        {/* ================= DAFTAR LAMPIRAN (scroll) ================= */}
        <div className="px-6 py-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">Materi terlampir</h3>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
              {lampiran.length}
            </span>
          </div>

          {loading ? (
            <div className="space-y-2" aria-busy="true">
              {[0, 1].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />
              ))}
            </div>
          ) : lampiran.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-gray-200 px-4 py-8 text-center">
              <LuPaperclip className="h-6 w-6 text-gray-300" />
              <p className="mt-2 text-sm font-medium text-gray-600">Belum ada materi terlampir</p>
              <p className="text-xs text-gray-400">Pilih materi yang ada atau buat materi baru di bawah.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {lampiran.map((item) => {
                const video = item.tipe_materi === "video";
                const bisaDibuka = isR2(item.url_file) || /^https?:\/\//.test(item.url_file || "");
                const materiOffline = item.id_modul === MATERI_OFFLINE_MODUL_ID;
                return (
                  <li
                    key={item.id_materi}
                    className="group flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition-colors hover:border-gray-300 hover:bg-gray-50"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        video ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"
                      }`}
                      aria-hidden="true"
                    >
                      {video ? <LuVideo className="h-5 w-5" /> : <LuFileText className="h-5 w-5" />}
                    </span>

                    <div className="min-w-0 flex-1">
                      {bisaDibuka ? (
                        <button
                          type="button"
                          onClick={() => bukaMateri(item)}
                          className="inline-flex max-w-full items-center gap-1 text-left text-sm font-semibold text-gray-800 hover:text-blue-600"
                          title="Buka materi"
                        >
                          <span className="truncate">{item.judul}</span>
                          <LuExternalLink className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      ) : (
                        <p className="truncate text-sm font-semibold text-gray-800">{item.judul}</p>
                      )}
                      <p className="mt-0.5 truncate text-xs text-gray-500">
                        {video ? "Video" : "Dokumen"} · {item.judul_modul || "-"}
                        {item.jumlah_jadwal < idJadwal.length && (
                          <span className="ml-1 rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700">
                            {item.jumlah_jadwal}/{idJadwal.length} jadwal
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleLepas(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-yellow-100 hover:text-yellow-700"
                        aria-label={`Lepas ${item.judul} dari jadwal`}
                        title="Lepas dari jadwal"
                      >
                        <LuUnlink className="h-4 w-4" />
                      </button>
                      {materiOffline && (
                        <button
                          type="button"
                          onClick={() => handleNonaktifkan(item)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-red-100 hover:text-red-600"
                          aria-label={`Nonaktifkan materi ${item.judul}`}
                          title="Nonaktifkan materi"
                        >
                          <LuTrash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* ================= TAMBAH MATERI (footer) ================= */}
        <div className="border-t border-gray-100 bg-gray-50 px-6 py-4">
          <div className="mb-3 flex gap-1 rounded-lg bg-gray-200/70 p-1" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "pilih"} className={tabClass(tab === "pilih")} onClick={() => setTab("pilih")}>
              <LuSearch className="h-4 w-4" /> Pilih materi
            </button>
            <button type="button" role="tab" aria-selected={tab === "buat"} className={tabClass(tab === "buat")} onClick={() => setTab("buat")}>
              <LuPlus className="h-4 w-4" /> Buat baru
            </button>
          </div>

          {tab === "pilih" ? (
            <div>
              <label htmlFor="pilih-materi" className="sr-only">
                Pilih materi dari modul Materi Offline
              </label>
              <div className="flex gap-2">
                <div className="min-w-0 flex-1">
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
                    menuPlacement="top"
                    placeholder="Cari materi di modul Materi Offline..."
                    noOptionsMessage={() => "Materi tidak ditemukan"}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleLampirkan}
                  disabled={saving || selected.length === 0}
                  className="shrink-0 rounded-lg bg-yellow-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-yellow-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Lampirkan"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBuat} className="space-y-3">
              {/* JUDUL */}
              <fieldset>
                <div className="flex items-center justify-between">
                  <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500">Judul</legend>
                  <div className="flex gap-1 rounded-md bg-gray-200/70 p-0.5 text-xs">
                    {[
                      ["otomatis", "Otomatis"],
                      ["manual", "Manual"],
                    ].map(([val, label]) => (
                      <label
                        key={val}
                        className={`cursor-pointer rounded px-2 py-0.5 font-medium ${
                          form.modeJudul === val ? "bg-white text-gray-800 shadow-sm" : "text-gray-500"
                        }`}
                      >
                        <input
                          type="radio"
                          name="modeJudul"
                          className="sr-only"
                          checked={form.modeJudul === val}
                          onChange={() => setField("modeJudul", val)}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
                {form.modeJudul === "otomatis" ? (
                  <p className="mt-1.5 break-all rounded-lg border border-dashed border-gray-300 bg-white px-3 py-2 text-sm text-gray-700">
                    {judulOtomatis || "-"}
                  </p>
                ) : (
                  <input
                    type="text"
                    aria-label="Judul materi"
                    value={form.judul}
                    onChange={(e) => setField("judul", e.target.value)}
                    placeholder="Judul materi"
                    className={inputClass}
                  />
                )}
              </fieldset>

              {/* TIPE */}
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Tipe</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipe materi">
                  {[
                    ["document", "Dokumen", LuFileText],
                    ["video", "Video", LuVideo],
                  ].map(([val, label, Icon]) => (
                    <label
                      key={val}
                      className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                        form.tipe_materi === val
                          ? "border-yellow-500 bg-yellow-50 text-yellow-800"
                          : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="tipe_materi"
                        className="sr-only"
                        checked={form.tipe_materi === val}
                        onChange={() => setForm((prev) => ({ ...prev, tipe_materi: val, url_file: "" }))}
                      />
                      <Icon className="h-4 w-4" /> {label}
                    </label>
                  ))}
                </div>
              </div>

              {/* SUMBER */}
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {form.tipe_materi === "video" ? "Sumber video" : "Link dokumen"}
                </span>
                {form.tipe_materi === "video" ? (
                  <div className="mt-1.5">
                    <VideoSourceInput
                      urlFile={form.url_file}
                      onChange={(val) => setField("url_file", val)}
                      inputClassName={inputClass}
                    />
                  </div>
                ) : (
                  <input
                    type="url"
                    aria-label="Link dokumen"
                    value={form.url_file}
                    onChange={(e) => setField("url_file", e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                    className={inputClass}
                  />
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300"
                    checked={Number(form.is_downloadable) === 1}
                    onChange={(e) => setField("is_downloadable", e.target.checked ? 1 : 0)}
                  />
                  Boleh diunduh peserta
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-yellow-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan & Lampirkan"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default LampiranMateriModal;
