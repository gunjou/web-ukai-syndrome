import { useState } from "react";
import { FiLogOut, FiInfo } from "react-icons/fi";
import { TimePicker, FormHeader, Field, Alert, Button, FormFooter } from "../../../components/ui";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api";
import { getTargetLabel, getTargetName } from "../jadwalTarget.js";

// "2026-10-01 19:05:00" / ISO -> "19:05" (jam lokal)
const getJamDariDatetime = (datetime) => {
  if (!datetime) return "";

  const date = new Date(datetime.replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return datetime.slice(11, 16);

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


const CheckoutMentorForm = ({ absensi, onClose, onSuccess }) => {
  const jamCheckIn = getJamDariDatetime(absensi.check_in_at);

  const [waktuCheckOut, setWaktuCheckOut] = useState(
    absensi.waktu_selesai ? absensi.waktu_selesai.slice(0, 5) : "",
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

    if (jamCheckIn && waktuCheckOut <= jamCheckIn) {
      setErrorMsg(`Jam check-out harus setelah jam check-in (${jamCheckIn}).`);
      return;
    }

    setIsSubmitting(true);
    try {
      await Api.patch(
        `/absensi/mentor/${absensi.id_absensi_mentor}/check-out`,
        { waktu_check_out: waktuCheckOut },
      );

      toast.success("Check-out mentor berhasil disimpan.");
      onSuccess?.();
      onClose();
    } catch (error) {
      const msg =
        error.response?.data?.message || "Gagal menyimpan check-out mentor.";
      setErrorMsg(msg);
      toast.error(msg);
      console.error("Admin check-out error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormHeader
        icon={<FiLogOut />}
        eyebrow="Absensi mentor"
        title="Check-out mentor"
        description="Isi jam check-out untuk mentor yang lupa melakukan check-out."
      />

      <dl className="mb-5 divide-y divide-line rounded-xl border border-line bg-surface/60 px-4 py-1 text-[13px]">
        <Baris label={getTargetLabel([absensi])}>{getTargetName(absensi)}</Baris>
        <Baris label="Mentor">{absensi.nickname_mentor || absensi.nama_mentor || "-"}</Baris>
        <Baris label="Tanggal">{formatTanggal(absensi.tanggal)}</Baris>
        <Baris label="Jadwal" className="font-mono tabular-nums text-fg">
          {formatTime(absensi.waktu_mulai)}–{formatTime(absensi.waktu_selesai)}
        </Baris>
        <Baris label="Check-in" className="font-mono tabular-nums text-success">{jamCheckIn || "-"}</Baris>
      </dl>

      <Field label="Jam check-out" htmlFor="jam-checkout" required>
        <TimePicker id="jam-checkout" value={waktuCheckOut} onChange={(e) => setWaktuCheckOut(e.target.value)} disabled={isSubmitting} step={1} label="Jam check-out" />
      </Field>
      <p className="mt-2 flex items-start gap-1.5 text-xs text-fg-subtle">
        <FiInfo className="mt-0.5 shrink-0" />
        Tanggal check-out mengikuti tanggal check-in. Durasi yang dibayar maksimal sesuai durasi jadwal.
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
        <Button type="submit" icon={<FiLogOut />} loading={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan check-out"}
        </Button>
      </FormFooter>
    </form>
  );
};

export default CheckoutMentorForm;
