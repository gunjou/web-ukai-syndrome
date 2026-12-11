import { useEffect, useState } from "react";
import { FiDownload, FiFileText } from "react-icons/fi";
import {
  Modal,
  Button,
  Input,
  Badge,
  Alert,
  StatCard,
  EmptyState,
  Skeleton,
  SkeletonText,
  Table,
  Th,
  Td,
  Tr,
  toast,
} from "../../../components/ui";
import Api from "../../../utils/Api.jsx";
import {
  formatRupiah,
  formatWaktu,
  formatJam,
  getStatusSesi,
  downloadBlobResponse,
  getPesanErrorBlob,
  STATUS_SESI,
} from "../../../utils/formatPayroll.js";

const DetailPayrollModal = ({ open, onClose, idMentor, namaMentor, bulanAwal }) => {
  const [bulan, setBulan] = useState(bulanAwal || "");
  const [detail, setDetail] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState("");

  const bulanAktif = bulan || meta?.bulan || "";

  const fetchDetail = async () => {
    if (!idMentor) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();

      if (bulan) {
        params.append("bulan", bulan);
      }

      const res = await Api.get(
        `/payroll/mentor/${idMentor}?${params.toString()}`,
      );

      setDetail(res.data.data || null);
      setMeta(res.data.meta || null);
    } catch (err) {
      console.error("Gagal fetch detail payroll:", err);
      setError(err.response?.data?.message || "Gagal memuat detail payroll.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    fetchDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, idMentor, bulan]);

  const handleDownloadSlip = async () => {
    setIsDownloading(true);
    try {
      const params = new URLSearchParams();
      params.append("preview", "false");

      if (bulanAktif) {
        params.append("bulan", bulanAktif);
      }

      const response = await Api.get(
        `/payroll/mentor/${idMentor}/slip?${params.toString()}`,
        { responseType: "blob" },
      );

      downloadBlobResponse(
        response,
        `slip_payroll_mentor_${idMentor}_${bulanAktif}.pdf`,
      );

      toast.success("Slip payroll berhasil diunduh.");
    } catch (err) {
      const msg = await getPesanErrorBlob(err, "Gagal mengunduh slip payroll.");
      toast.error(msg);
      console.error("Download slip error:", err);
    } finally {
      setIsDownloading(false);
    }
  };

  const mentor = detail?.mentor;
  const ringkasan = detail?.ringkasan;
  const rincian = detail?.rincian || [];

  const targetBadge = (type) =>
    type === "KELOMPOK"
      ? ["warning", "KELOMPOK"]
      : type?.startsWith("BOOSTER")
        ? ["accent", type === "BOOSTER_KELOMPOK" ? "KEL. BOOSTER" : type]
        : ["info", type];

  const renderKelas = (sesi) => (
    <div className="flex flex-col gap-2">
      {sesi.kelas.map((kelas) => {
        const [tone, label] = targetBadge(kelas.target_type);
        return (
          <div key={kelas.id_jadwal} className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={tone} className="!px-2 !text-[10px]">{label}</Badge>
              <span className="font-semibold text-fg">
                {kelas.nama_kelas ?? kelas.nama_kelompok ?? kelas.nama_booster_kelompok ?? kelas.nama_booster}
              </span>
              {!kelas.check_in_at && sesi.check_in_at && (
                <span className="text-[11px] text-fg-subtle">(tidak absen)</span>
              )}
            </div>
            {kelas.topik && <p className="mt-0.5 text-xs text-fg-muted">{kelas.topik}</p>}
          </div>
        );
      })}
    </div>
  );

  const dateParts = (tanggal) => {
    if (!tanggal) return ["-", ""];
    const [y, m, d] = tanggal.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return [
      dt.toLocaleDateString("id-ID", { weekday: "short" }),
      d,
      dt.toLocaleDateString("id-ID", { month: "short" }),
    ];
  };

  const loadingBody = (
    <div className="space-y-4" role="status" aria-label="Memuat rincian">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-line p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-3 h-6 w-24" />
          </div>
        ))}
      </div>
      <SkeletonText lines={6} />
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="2xl"
      icon={<FiFileText />}
      eyebrow={meta?.nama_bulan ? `Payroll mentor · ${meta.nama_bulan}` : "Payroll mentor"}
      title={mentor?.nama_mentor || namaMentor || "Rincian Payroll"}
      description={mentor?.email || "Rincian sesi, jam, dan honor mentor."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Tutup</Button>
          <Button
            icon={<FiDownload />}
            onClick={handleDownloadSlip}
            loading={isDownloading}
            disabled={loading || !ringkasan?.jumlah_sesi}
          >
            {isDownloading ? "Mengunduh…" : "Download Slip"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2">
            <span className="text-[13px] font-semibold text-fg-muted">Periode</span>
            <Input type="month" value={bulanAktif} onChange={(e) => setBulan(e.target.value)} className="!w-auto" />
          </label>
          {ringkasan && !loading && (
            <div className="flex flex-wrap gap-1.5">
              {STATUS_SESI.map((status) => (
                <Badge key={status.key} tone={ringkasan[status.field] > 0 ? status.tone : "neutral"}>
                  {status.label} <span className="tabular-nums">{ringkasan[status.field]}</span>
                </Badge>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          loadingBody
        ) : error ? (
          <Alert tone="danger" title={error} />
        ) : (
          <>
            {ringkasan && (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-[1fr_1fr_1fr_1.3fr]">
                <StatCard label="Sesi" value={ringkasan.jumlah_sesi} hint={`${ringkasan.jumlah_kelas} kelas`} />
                <StatCard label="Jam jadwal" value={ringkasan.total_jam_jadwal_label} />
                <StatCard label="Jam dibayar" value={ringkasan.total_jam_dibayar_label} />
                <div className="rounded-2xl border border-[#fde68a] bg-accent-50 p-4">
                  <p className="text-[12.5px] font-semibold text-accent-dark">Honor</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-fg">{formatRupiah(ringkasan.honor)}</p>
                </div>
              </div>
            )}

            {ringkasan?.sesi_belum_check_out > 0 && (
              <Alert tone="warning" title={`${ringkasan.sesi_belum_check_out} sesi belum check-out`}>
                Honornya belum dihitung. Lengkapi data absensinya agar masuk ke payroll.
              </Alert>
            )}

            {rincian.length === 0 ? (
              <EmptyState title="Belum ada sesi" description="Mentor ini belum memiliki sesi pada bulan ini. Coba pilih periode lain." />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-line">
                <Table maxHeight="46vh" style={{ minWidth: 820 }}>
                  <thead>
                    <tr>
                      <Th className="w-12">No</Th>
                      <Th>Jadwal</Th>
                      <Th>Kelas / Kelompok</Th>
                      <Th>Absensi</Th>
                      <Th align="right">Durasi Dibayar</Th>
                      <Th align="right">Honor</Th>
                      <Th>Status</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rincian.map((sesi, index) => {
                      const status = getStatusSesi(sesi.status_sesi);
                      const [hari, tanggal, bulanPendek] = dateParts(sesi.tanggal);
                      return (
                        <Tr key={sesi.id_sesi} className="align-top">
                          <Td muted className="align-top tabular-nums">{index + 1}</Td>
                          <Td className="align-top">
                            <div className="flex items-center gap-3">
                              <span className="grid w-11 shrink-0 place-items-center rounded-xl border border-line bg-surface py-1 leading-none">
                                <span className="text-[10px] font-bold uppercase text-accent-dark">{hari}</span>
                                <span className="text-base font-extrabold text-fg">{tanggal}</span>
                                <span className="text-[10px] text-fg-subtle">{bulanPendek}</span>
                              </span>
                              <span className="whitespace-nowrap">
                                <span className="block font-semibold tabular-nums">
                                  {formatWaktu(sesi.waktu_mulai)}–{formatWaktu(sesi.waktu_selesai)}
                                </span>
                                <span className="block text-[11px] font-semibold uppercase text-fg-subtle">
                                  {sesi.type_pertemuan.split(",").join(" / ")}
                                </span>
                              </span>
                            </div>
                          </Td>
                          <Td className="align-top">{renderKelas(sesi)}</Td>
                          <Td className="align-top whitespace-nowrap tabular-nums">
                            <span className="block"><span className="text-[11px] text-fg-subtle">In </span>{formatJam(sesi.check_in_at)}</span>
                            <span className="block"><span className="text-[11px] text-fg-subtle">Out </span>{formatJam(sesi.check_out_at)}</span>
                          </Td>
                          <Td numeric className="align-top whitespace-nowrap">
                            <span className="block font-semibold">{sesi.durasi_dibayar_label}</span>
                            <span className="block text-[11px] text-fg-subtle">
                              Jadwal {sesi.durasi_jadwal_menit} mnt
                              {sesi.durasi_aktual_menit !== null && ` · Aktual ${sesi.durasi_aktual_menit} mnt`}
                            </span>
                          </Td>
                          <Td numeric className="align-top whitespace-nowrap font-bold">{formatRupiah(sesi.honor)}</Td>
                          <Td className="align-top"><Badge tone={status.tone}>{status.label}</Badge></Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
            )}

            {rincian.length > 0 && (
              <p className="text-xs text-fg-subtle">
                Honor per sesi bisa selisih beberapa rupiah dari total karena total dihitung dari akumulasi menit. Angka resmi adalah honor di ringkasan.
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

export default DetailPayrollModal;
