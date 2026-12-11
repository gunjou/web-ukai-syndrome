import React, { useEffect, useState } from "react";
import Api from "../../../services/Api.jsx";
import { Field, Select } from "../../../components/ui";

// Pilihan target booster untuk form jadwal (tambah & edit). Booster bisa ONLINE maupun OFFLINE.
// onLabel(nama) opsional: nama booster terpilih untuk pratinjau.
const BoosterTargetFields = ({ idBooster, onChange, onLabel, errors = {} }) => {
  const [boosterOptions, setBoosterOptions] = useState([]);

  useEffect(() => {
    Api.get("/booster/all")
      .then((response) => setBoosterOptions(response.data?.data || []))
      .catch((error) => console.error("Gagal mengambil daftar booster:", error));
  }, []);

  const label = boosterOptions.find((b) => String(b.id_booster) === String(idBooster))?.nama_booster;
  useEffect(() => {
    onLabel?.(label || "");
  }, [label, onLabel]);

  return (
    <Field label="Booster" required error={errors.id_booster}>
      <Select
        value={String(idBooster || "")}
        onChange={(event) => onChange({ id_booster: event.target.value })}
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
  );
};

export default BoosterTargetFields;
