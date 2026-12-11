// ========================================================================
// HELPER TARGET JADWAL: kelas / kelompok / kelas private (mentorship) / booster / kelompok booster
// Dipakai halaman jadwal & absensi (v2) supaya penamaan konsisten.
// ========================================================================

export const getTargetKind = (item) => {
  if (item?.id_mentorship) return "PRIVATE";
  if (item?.id_booster_kelompok) return "BOOSTER_KELOMPOK";
  if (item?.id_booster) return "BOOSTER";
  if (item?.id_kelompok) return "KELOMPOK";
  return "KELAS";
};

export const getTargetName = (item) => {
  const kind = getTargetKind(item);

  if (kind === "PRIVATE") {
    return item?.nama_mentorship ? `${item.nama_mentorship} (Private)` : "Kelas Private";
  }

  if (kind === "KELOMPOK") return item?.nama_kelompok || "-";

  if (kind === "BOOSTER") return item?.nama_booster ? `${item.nama_booster} (Booster)` : "Booster";

  if (kind === "BOOSTER_KELOMPOK") {
    return item?.nama_booster_kelompok
      ? `${item.nama_booster_kelompok} (Kelompok Booster)`
      : "Kelompok Booster";
  }

  return item?.nama_kelas || "-";
};

// Label jumlah target di 1 group: "Kelas", "Kelompok", "Kelas/Kelompok", "Booster", dst.
// Kelas private dihitung sebagai "Kelas" (perilaku lama).
const LABEL_ORDER = [
  ["KELAS", "Kelas"],
  ["KELOMPOK", "Kelompok"],
  ["BOOSTER", "Booster"],
  ["BOOSTER_KELOMPOK", "Kelompok Booster"],
];

export const getTargetLabel = (classes) => {
  const list = Array.isArray(classes) ? classes : [];
  const kinds = new Set(
    list.map((item) => {
      const kind = getTargetKind(item);
      return kind === "PRIVATE" ? "KELAS" : kind;
    }),
  );

  const labels = LABEL_ORDER.filter(([kind]) => kinds.has(kind)).map(([, label]) => label);
  return labels.length ? labels.join("/") : "Kelas";
};
