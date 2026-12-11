import { useState } from "react";
import { FiLogOut, FiInfo } from "react-icons/fi";
import { TimePicker, FormHeader, Field, Alert, Button, FormFooter } from "../../../components/ui";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api";
import { getTargetLabel, getTargetName } from "../jadwalTarget.js";

// ========================================================================
// FORM - CHECK-OUT MANUAL OLEH ADMIN UNTUK 1 GROUP (v2)
// Berlaku untuk semua kelas/kelompok di group yang sudah check-in
// tapi belum check-out. Tampilan mengikuti CheckoutMentorForm.
// ========================================================================

// "2026-10-01 19:05:00" / ISO -> "19:05" (jam lokal)
const getJamDariDatetime = (datetime) => {
  if (!datetime) return "";

  const date = new Date(String(datetime).replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return String(datetime).slice(11, 16);

  const jam = String(date.getHours()).padStart(2, "0");
  const menit = String(date.getMinutes()).padStart(2, "0");

  return `${jam}:${menit}`;
};

const formatTanggal = (tanggal) => {
  if (!tanggal) return "-";

  return new Date(tanggal).toLocaleDateString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const formatTime = (time) => (time ? time.slice(0, 5) : "-");

const Baris = ({ label, children, className = "text-fg" }) => (
  <div className="flex justify-between gap-4 py-1.5">
    <dt className="text-fg-muted">{label}</dt>
    <dd className={`text-right font-semibold ${className}`}>{children}</dd>
  </div>
);


export const getPendingCheckoutClasses = (group) =>
  (Array.isArray(group?.classes) ? group.classes : []).filter(
    (item) => item.id_absensi_mentor && item.check_in_at && !item.check_out_at,
  );

const CheckoutGroupMentorForm = ({ group, onClose, onSuccess }) => {
  const pending = getPendingCheckoutClasses(group);
  const label = getTargetLabel(group.classes);

  // Jam check-out harus setelah check-in paling akhir di antara yang pending
  const jamCheckInTerakhir = pending
    .map((item) => getJamDariDatetime(item.check_in_at))
    .filter(Boolean)
    .sort()
    .pop();

  const [waktuCheckOut, setWaktuCheckOut] = useState(
    group.waktu_selesai ? group.waktu_selesai.slice(0, 5) : "",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!waktuCheckOut) {
      setErrorMsg("Jam check-out wajib diisi.");
      return;
    }

    if (jamCheckInTerakhir && waktuCheckOut <= jamCheckInTerakhir) {
      setErrorMsg(
        `Jam check-out harus setelah jam check-in (${jamCheckInTerakhir}).`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await Api.patch(
        `/absensi/v2/mentor/${group.id_jadwal}/check-out`,
        { waktu_check_out: waktuCheckOut },
      );

      toast.success(
        response?.data?.message || "Check-out mentor berhasil disimpan.",
      );
      onSuccess?.();
      onClose();
    } catch (error) {
      const msg =
        error.response?.data?.message || "Gagal menyimpan check-out mentor.";
      setErrorMsg(msg);
      toast.error(msg);
      console.error("Admin group check-out error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader
        icon={<FiLogOut />}
        eyebrow="Absensi mentor"
        title="Check-out sekaligus"
        description={`Untuk ${pending.length} ${label.toLowerCase()} yang belum check-out.`}
      />

      <dl className="mb-4 divide-y divide-line rounded-xl border border-line bg-surface/60 px-4 py-1 text-[13px]">
        <Baris label="Mentor">{group.nickname_mentor || group.nama_mentor || "-"}</Baris>
        <Baris label="Tanggal">{formatTanggal(group.tanggal)}</Baris>
        <Baris label="Jadwal" className="font-mono tabular-nums text-fg">
          {formatTime(group.waktu_mulai)}–{formatTime(group.waktu_selesai)}
        </Baris>
      </dl>

      <div className="mb-5 overflow-hidden rounded-xl border border-line text-[13px]">
        <div className="flex justify-between gap-4 border-b border-line bg-surface px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
          <span>{label}</span>
          <span>Check-in</span>
        </div>
        <ul className="max-h-40 divide-y divide-line overflow-y-auto">
          {pending.map((item) => (
            <li key={item.id_jadwal} className="flex justify-between gap-4 px-4 py-2">
              <span className="font-semibold text-fg">{getTargetName(item)}</span>
              <span className="font-mono font-semibold tabular-nums text-success">{getJamDariDatetime(item.check_in_at) || "-"}</span>
            </li>
          ))}
        </ul>
      </div>

      <Field label="Jam check-out" htmlFor="jam-checkout-group" required>
        <TimePicker id="jam-checkout-group" value={waktuCheckOut} onChange={(e) => setWaktuCheckOut(e.target.value)} disabled={isSubmitting} step={1} label="Jam check-out" />
      </Field>
      <p className="mt-2 flex items-start gap-1.5 text-xs text-fg-subtle">
        <FiInfo className="mt-0.5 shrink-0" />
        Jam yang sama diterapkan ke semua {label.toLowerCase()} di atas. Tanggal check-out mengikuti tanggal check-in. Durasi yang dibayar maksimal sesuai durasi jadwal.
      </p>

      {errorMsg && (
        <div className="mt-4">
          <Alert tone="danger" title={errorMsg} />
        </div>
      )}

      <FormFooter>
        <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" icon={<FiLogOut />} loading={isSubmitting} disabled={isSubmitting || pending.length === 0}>
          {isSubmitting ? "Menyimpan…" : `Simpan check-out (${pending.length})`}
        </Button>
      </FormFooter>
    </form>
  );
};

export default CheckoutGroupMentorForm;
