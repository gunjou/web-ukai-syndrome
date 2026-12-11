import React, { useEffect, useState } from "react";
import Api from "../../../utils/Api.jsx";

// Pilihan target booster untuk form jadwal (tambah & edit). Booster bisa ONLINE maupun OFFLINE.
const BoosterTargetFields = ({ idBooster, onChange, errors = {} }) => {
  const [boosterOptions, setBoosterOptions] = useState([]);

  useEffect(() => {
    Api.get("/booster/all")
      .then((response) => setBoosterOptions(response.data?.data || []))
      .catch((error) => console.error("Gagal mengambil daftar booster:", error));
  }, []);

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-gray-700">
        Booster <span className="text-red-500">*</span>
      </label>
      <select
        value={idBooster || ""}
        onChange={(event) => onChange({ id_booster: event.target.value })}
        className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-red-500 ${
          errors.id_booster ? "border-red-500" : "border-gray-300"
        }`}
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
  );
};

export default BoosterTargetFields;
