import React, { useEffect, useState } from "react";
import Api from "../../../utils/Api.jsx";

// Pilihan target booster untuk form jadwal (tambah & edit).
// kind: "BOOSTER" | "BOOSTER_KELOMPOK"; idBooster dipakai juga untuk memilih kelompok booster.
const BoosterTargetFields = ({ kind, idBooster, idBoosterKelompok, onChange, errors = {} }) => {
  const [boosterOptions, setBoosterOptions] = useState([]);
  const [kelompokOptions, setKelompokOptions] = useState([]);

  useEffect(() => {
    Api.get("/booster/all")
      .then((response) => setBoosterOptions(response.data?.data || []))
      .catch((error) => console.error("Gagal mengambil daftar booster:", error));
  }, []);

  useEffect(() => {
    if (kind !== "BOOSTER_KELOMPOK" || !idBooster) {
      setKelompokOptions([]);
      return;
    }
    Api.get(`/booster/${idBooster}/kelompok`)
      .then((response) => setKelompokOptions(response.data?.data || []))
      .catch((error) => console.error("Gagal mengambil kelompok booster:", error));
  }, [kind, idBooster]);

  const selectClass = (hasError) =>
    `w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-red-500 ${
      hasError ? "border-red-500" : "border-gray-300"
    }`;

  return (
    <>
      <div>
        <label className="mb-2 block text-sm font-semibold text-gray-700">
          Booster <span className="text-red-500">*</span>
        </label>
        <select
          value={idBooster || ""}
          onChange={(event) => onChange({ id_booster: event.target.value, id_booster_kelompok: "" })}
          className={selectClass(errors.id_booster)}
        >
          <option value="">{boosterOptions.length ? "-- Pilih Booster --" : "Belum ada booster"}</option>
          {boosterOptions.map((item) => (
            <option key={item.id_booster} value={item.id_booster}>
              {item.nama_booster}
              {item.nama_batch ? ` (${item.nama_batch})` : ""}
            </option>
          ))}
        </select>
        {errors.id_booster && <p className="mt-1 text-xs text-red-500">{errors.id_booster}</p>}
      </div>

      {kind === "BOOSTER_KELOMPOK" && (
        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-700">
            Kelompok Booster <span className="text-red-500">*</span>
          </label>
          <select
            value={idBoosterKelompok || ""}
            onChange={(event) => onChange({ id_booster_kelompok: event.target.value })}
            disabled={!idBooster}
            className={selectClass(errors.id_booster_kelompok)}
          >
            <option value="">
              {!idBooster
                ? "Pilih booster terlebih dahulu"
                : kelompokOptions.length
                ? "-- Pilih Kelompok Booster --"
                : "Booster ini belum punya kelompok"}
            </option>
            {kelompokOptions.map((item) => (
              <option key={item.id_booster_kelompok} value={item.id_booster_kelompok}>
                {item.nama_kelompok}
              </option>
            ))}
          </select>
          {errors.id_booster_kelompok && (
            <p className="mt-1 text-xs text-red-500">{errors.id_booster_kelompok}</p>
          )}
        </div>
      )}
      <p className="-mt-2 text-[11px] text-gray-500">
        Pilihan mentor hanya berisi mentor yang terdaftar di booster ini.
      </p>
    </>
  );
};

// Mentor booster dalam format dropdown mentor jadwal ({id_user, nama, nickname}); null jika bukan target booster.
export const useBoosterMentorOptions = (idBooster) => {
  const [options, setOptions] = useState(null);

  useEffect(() => {
    if (!idBooster) {
      setOptions(null);
      return;
    }
    let isCurrent = true;
    Api.get(`/booster/${idBooster}/mentor`)
      .then((response) => {
        if (!isCurrent) return;
        setOptions(
          (response.data?.data || []).map((item) => ({
            id_user: item.id_mentor,
            nama: item.nama,
            nickname: item.nickname,
          })),
        );
      })
      .catch((error) => {
        console.error("Gagal mengambil mentor booster:", error);
        if (isCurrent) setOptions([]);
      });
    return () => {
      isCurrent = false;
    };
  }, [idBooster]);

  return options;
};

export default BoosterTargetFields;
