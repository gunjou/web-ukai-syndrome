import React, { useEffect, useState } from "react";
import Api from "../../../services/Api.jsx";
import { Field, Select } from "../../../components/ui";

// Pilihan target booster untuk form jadwal (tambah & edit).
// kind: "BOOSTER" | "BOOSTER_KELOMPOK"; idBooster dipakai juga untuk memilih kelompok booster.
// onLabel(nama) opsional: nama target terpilih (kelompok booster / booster) untuk pratinjau.
const BoosterTargetFields = ({ kind, idBooster, idBoosterKelompok, onChange, onLabel, errors = {} }) => {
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

  const booster = boosterOptions.find((b) => String(b.id_booster) === String(idBooster));
  const kelompok = kelompokOptions.find((k) => String(k.id_booster_kelompok) === String(idBoosterKelompok));
  const label = kind === "BOOSTER_KELOMPOK"
    ? kelompok && `${kelompok.nama_kelompok}${booster ? ` · ${booster.nama_booster}` : ""}`
    : booster?.nama_booster;
  useEffect(() => {
    onLabel?.(label || "");
  }, [label, onLabel]);

  return (
    <>
      <Field label="Booster" required error={errors.id_booster} hint="Pilihan mentor hanya berisi mentor yang terdaftar di booster ini.">
        <Select
          value={String(idBooster || "")}
          onChange={(event) => onChange({ id_booster: event.target.value, id_booster_kelompok: "" })}
          searchable
          invalid={!!errors.id_booster}
          aria-label="Booster"
        >
          <option value="">{boosterOptions.length ? "Pilih booster" : "Belum ada booster"}</option>
          {boosterOptions.map((item) => (
            <option key={item.id_booster} value={item.id_booster}>
              {`${item.nama_booster}${item.nama_batch ? ` (${item.nama_batch})` : ""}`}
            </option>
          ))}
        </Select>
      </Field>

      {kind === "BOOSTER_KELOMPOK" && (
        <Field label="Kelompok booster" required error={errors.id_booster_kelompok}>
          <Select
            value={String(idBoosterKelompok || "")}
            onChange={(event) => onChange({ id_booster_kelompok: event.target.value })}
            disabled={!idBooster}
            invalid={!!errors.id_booster_kelompok}
            aria-label="Kelompok booster"
          >
            <option value="">
              {!idBooster
                ? "Pilih booster terlebih dahulu"
                : kelompokOptions.length
                ? "Pilih kelompok booster"
                : "Booster ini belum punya kelompok"}
            </option>
            {kelompokOptions.map((item) => (
              <option key={item.id_booster_kelompok} value={item.id_booster_kelompok}>
                {item.nama_kelompok}
              </option>
            ))}
          </Select>
        </Field>
      )}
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
