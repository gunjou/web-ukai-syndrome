import React, { useEffect, useMemo, useState } from "react";
import { FiLayers } from "react-icons/fi";
import { FiMapPin, FiEye, FiFileText, FiLogOut, FiRefreshCw, FiX, FiImage } from "react-icons/fi";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, SegmentedControl, Input, Button, IconButton,
  DataTable, Alert, Badge, Modal, ModalShell, Skeleton, EmptyState, StatusSelect,
} from "../../../components/ui";
import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "../../../components/ui/Notify";
import CheckoutMentorForm from "../components/CheckoutMentorForm.jsx";
import CheckoutGroupMentorForm, {
  getPendingCheckoutClasses,
} from "../components/CheckoutGroupMentorForm.jsx";
import { LuChevronRight, LuLayers } from "react-icons/lu";
import { getTargetLabel, getTargetName } from "../jadwalTarget.js";

// ========================================================================
// HELPER GROUP (v2) - 1 group = mentor + tipe + tanggal + jam yang sama
// ========================================================================

const getGroupClasses = (group) =>
  Array.isArray(group?.classes) ? group.classes : [];

// Gabungkan data group + 1 kelas agar bentuknya sama seperti 1 absensi lama
const toAbsensiItem = (group, item) => {
  // eslint-disable-next-line no-unused-vars
  const { classes, count, count_check_in, count_check_out, ...rest } = group;
  return { ...rest, ...item };
};

// shortcut: embed Google Maps tanpa API key (output=embed tidak resmi), pindah ke Maps Embed API jika berhenti berfungsi
const getMapsEmbedUrl = ({ latitude, longitude }) =>
  `https://www.google.com/maps?q=${latitude},${longitude}&z=17&output=embed`;

// Status kehadiran peserta: warna = makna (hadir hijau, izin/sakit kuning, alpa merah).
const KEHADIRAN = [
  { value: "HADIR", label: "Hadir", tone: "success" },
  { value: "IZIN", label: "Izin", tone: "warning" },
  { value: "SAKIT", label: "Sakit", tone: "warning" },
  { value: "ALPA", label: "Alpa", tone: "danger" },
  { value: "BELUM ABSEN", label: "Belum absen", tone: "neutral" },
];

// 1 kelas/kelompok: aksi langsung ke jadwal tsb; >1 = group.
const rowAbsensi = (group) => {
  const classes = getGroupClasses(group);
  return classes.length <= 1 ? toAbsensiItem(group, classes[0] || {}) : group;
};

// Tidak tampil jika koordinat kosong (mis. pertemuan online)
const LokasiAbsen = ({ label, latitude, longitude, onPreview }) => {
  if (latitude == null || longitude == null) return null;
  const lokasi = {
    label,
    latitude: Number(latitude),
    longitude: Number(longitude),
  };
  return (
    <button
      type="button"
      onClick={() => onPreview(lokasi)}
      className="mt-2 inline-flex items-center gap-1 text-left font-mono text-xs font-medium text-info underline decoration-info/30 underline-offset-2 hover:decoration-info"
      title={`Lihat lokasi ${label.toLowerCase()} di peta`}
    >
      <FiMapPin size={13} className="shrink-0" />
      {lokasi.latitude}, {lokasi.longitude}
    </button>
  );
};

const DaftarAbsen = () => {
  const [absensiData, setAbsensiData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${today.getFullYear()}-${month}-${day}`;
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJadwal, setSelectedJadwal] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [previewImage, setPreviewImage] = useState(null);
  const [previewLokasi, setPreviewLokasi] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [updatingParticipantId, setUpdatingParticipantId] = useState(null);
  const [checkoutTarget, setCheckoutTarget] = useState(null);
  // id_jadwal salah satu anggota group yang modal daftar kelasnya sedang dibuka
  const [groupJadwalId, setGroupJadwalId] = useState(null);
  // Group yang akan di-check-out sekaligus oleh admin (v2)
  const [groupCheckoutTarget, setGroupCheckoutTarget] = useState(null);

  const fetchAbsensi = async () => {
    setIsLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (selectedDate) params.set("tanggal", selectedDate);
      // Data absensi sudah di-group per mentor + tipe + tanggal + jam
      const response = await Api.get(`/absensi/v2/mentor?${params.toString()}`);
      setAbsensiData(response.data?.data || []);
    } catch (requestError) {
      console.error("Gagal mengambil data absensi mentor:", requestError);
      setAbsensiData([]);
      setError("Gagal memuat data absensi mentor.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAbsensi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return absensiData.filter((absensi) => {
      const matchesSearch =
        !query ||
        [
          absensi.nama_mentor,
          absensi.nickname_mentor,
          ...getGroupClasses(absensi).flatMap((item) => [
            item.nama_kelas,
            item.nama_kelompok,
            item.nama_mentorship,
            item.nama_booster,
            item.nama_booster_kelompok,
          ]),
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      const matchesType = !filterType || absensi.type_pertemuan === filterType;

      return matchesSearch && matchesType;
    });
  }, [absensiData, filterType, searchTerm]);

  // Group yang sedang dibuka, selalu diambil dari data terbaru
  const selectedGroup = useMemo(
    () =>
      groupJadwalId
        ? absensiData.find((group) =>
            getGroupClasses(group).some(
              (item) => item.id_jadwal === groupJadwalId,
            ),
          ) || null
        : null,
    [absensiData, groupJadwalId],
  );

  const openDetail = async (absensi) => {
    setSelectedJadwal(absensi);
    setDetailData(null);
    setDetailError("");
    setIsDetailLoading(true);

    try {
      const response = await Api.get(`/absensi/v2/jadwal/${absensi.id_jadwal}`);
      setDetailData(response.data?.data || null);
    } catch (requestError) {
      console.error("Gagal mengambil detail absensi:", requestError);
      setDetailError("Gagal memuat detail absensi.");
    } finally {
      setIsDetailLoading(false);
    }
  };

  // --- CHECK-OUT OLEH ADMIN ---
  // Hanya untuk mentor yang sudah check-in tapi belum check-out
  const canAdminCheckout = (absensi) =>
    Boolean(
      absensi?.id_absensi_mentor &&
      absensi?.check_in_at &&
      !absensi?.check_out_at,
    );

  // Gabungkan data list + detail supaya check-in terbaru ikut terbawa
  const getDetailCheckoutTarget = () => {
    if (!selectedJadwal || !detailData) return null;

    return {
      ...selectedJadwal,
      id_absensi_mentor:
        selectedJadwal.id_absensi_mentor ||
        detailData.mentor?.id_absensi_mentor,
      check_in_at: detailData.mentor?.check_in_at ?? selectedJadwal.check_in_at,
      check_out_at:
        detailData.mentor?.check_out_at ?? selectedJadwal.check_out_at,
    };
  };

  const handleCheckoutSuccess = () => {
    fetchAbsensi();

    if (
      selectedJadwal &&
      checkoutTarget &&
      selectedJadwal.id_jadwal === checkoutTarget.id_jadwal
    ) {
      openDetail(selectedJadwal);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("id-ID", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "Belum ada";
    return new Date(dateString).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const formatTime = (timeString) =>
    timeString ? timeString.slice(0, 5) : "-";

  const getTypeBadge = (type) => <Badge tone={type === "ONLINE" ? "info" : "neutral"}>{type || "-"}</Badge>;

  const getCheckInStatus = (absensi) => {
    const total = absensi.count ?? 1;
    if (
      total > 1 &&
      absensi.count_check_in > 0 &&
      absensi.count_check_in < total
    ) {
      return (
        <span className="font-semibold text-warning">
          {absensi.count_check_in}/{total} check-in
        </span>
      );
    }
    if (total > 1 && !absensi.count_check_in) {
      return <span className="text-fg-subtle">Belum check-in</span>;
    }
    if (!absensi.check_in_at) {
      return <span className="text-fg-subtle">Belum check-in</span>;
    }
    return <span className="font-semibold text-success">Sudah check-in</span>;
  };

  const getCheckOutStatus = (absensi) => {
    const total = absensi.count ?? 1;
    if (total > 1 && absensi.count_check_out < total) {
      return (
        <span
          className={`${
            absensi.count_check_in
              ? "font-semibold text-warning"
              : "text-fg-subtle"
          }`}
        >
          {absensi.count_check_out
            ? `${absensi.count_check_out}/${total} check-out`
            : "Belum check-out"}
        </span>
      );
    }
    if (absensi.check_out_at) {
      return <span className="font-semibold text-success">Selesai</span>;
    }

    // Sudah check-in tapi belum check-out = perlu tindakan admin
    return (
      <span
        className={`${
          absensi.check_in_at
            ? "font-semibold text-warning"
            : "text-fg-subtle"
        }`}
      >
        Belum check-out
      </span>
    );
  };

  const updateParticipantStatus = async (participant, statusKehadiran) => {
    if (!participant.id_absensi_peserta || updatingParticipantId) return;

    setUpdatingParticipantId(participant.id_absensi_peserta);

    try {
      await Api.patch(`/absensi/peserta/${participant.id_absensi_peserta}`, {
        status_kehadiran: statusKehadiran,
      });

      setDetailData((currentDetail) => {
        if (!currentDetail) return currentDetail;

        return {
          ...currentDetail,
          peserta: (currentDetail.peserta || []).map((item) =>
            item.id_absensi_peserta === participant.id_absensi_peserta
              ? { ...item, status_kehadiran: statusKehadiran }
              : item,
          ),
        };
      });
      toast.success("Status kehadiran peserta berhasil diperbarui.");
    } catch (requestError) {
      console.error(
        "Gagal memperbarui status kehadiran peserta:",
        requestError,
      );
      toast.error(
        requestError.response?.data?.message ||
          "Gagal memperbarui status kehadiran peserta.",
      );
    } finally {
      setUpdatingParticipantId(null);
    }
  };

  const loadImage = (url) =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });

  const exportPDF = async () => {
    if (!detailData || !selectedJadwal) return;

    setIsExporting(true);

    try {
      const doc = new jsPDF({ orientation: "landscape" });
      const mentor = detailData.mentor || selectedJadwal;
      const jadwal = detailData.jadwal || selectedJadwal;
      const peserta = detailData.peserta || [];

      doc.setFontSize(16);
      doc.text("Detail Absensi Mentor", 14, 15);
      doc.setFontSize(10);
      doc.setTextColor(80);
      doc.text(
        `Kelas: ${getTargetName({ ...selectedJadwal, ...jadwal })}`,
        14,
        22,
      );
      doc.text(
        `Mentor: ${mentor.nickname_mentor || mentor.nama_mentor || "-"}`,
        14,
        28,
      );
      doc.text(
        `Tanggal: ${formatDate(jadwal.tanggal || selectedJadwal.tanggal)}`,
        14,
        34,
      );
      doc.text(
        `Jadwal: ${formatTime(jadwal.waktu_mulai)} - ${formatTime(
          jadwal.waktu_selesai,
        )} | ${jadwal.type_pertemuan || selectedJadwal.type_pertemuan || "-"}`,
        14,
        40,
      );
      doc.setTextColor(0);

      autoTable(doc, {
        startY: 46,
        head: [["No", "Nama Peserta", "Status Kehadiran", "Check-in"]],
        body: peserta.map((item, index) => [
          index + 1,
          item.nama_peserta || "-",
          item.status_kehadiran || "-",
          formatDateTime(item.check_in_at),
        ]),
        theme: "grid",
        styles: { fontSize: 9, lineWidth: 0.1 },
        headStyles: { fillColor: [161, 29, 29], textColor: 255 },
      });

      let nextY = (doc.lastAutoTable?.finalY || 46) + 8;
      doc.setFontSize(9);
      doc.text(
        `Check-in mentor: ${formatDateTime(mentor.check_in_at)}`,
        14,
        nextY,
      );
      doc.text(
        `Check-out mentor: ${formatDateTime(mentor.check_out_at)}`,
        14,
        nextY + 6,
      );
      nextY += 14;

      const evidenceItems = [
        { label: "Evidence Check-in", url: mentor.evidence_checkin_url },
        { label: "Evidence Check-out", url: mentor.evidence_checkout_url },
      ].filter((item) => item.url);

      for (const evidence of evidenceItems) {
        if (nextY > 170) {
          doc.addPage();
          nextY = 15;
        }

        try {
          const image = await loadImage(evidence.url);
          doc.text(evidence.label, 14, nextY);
          doc.addImage(image, 14, nextY + 3, 55, 40);
          nextY += 50;
        } catch {
          doc.text(`${evidence.label}: ${evidence.url}`, 14, nextY);
          nextY += 6;
        }
      }

      const safeClassName = (
        getTargetName({ ...selectedJadwal, ...jadwal }) || "absensi"
      )
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase();
      doc.save(
        `absensi-${safeClassName || "kelas"}-${jadwal.tanggal || "detail"}.pdf`,
      );
    } finally {
      setIsExporting(false);
    }
  };

  const detailCheckoutTarget = getDetailCheckoutTarget();

  const tanggalLabel = selectedDate ? formatDate(selectedDate) : "semua tanggal";

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, index) => index + 1 },
    {
      key: "kelas",
      header: "Kelas / Kelompok",
      nowrap: true,
      render: (group) => {
        const classes = getGroupClasses(group);
        if (classes.length <= 1) return <span className="font-semibold">{getTargetName(classes[0])}</span>;
        return (
          <button
            type="button"
            onClick={() => setGroupJadwalId(group.id_jadwal)}
            title={`Lihat daftar ${getTargetLabel(classes).toLowerCase()}`}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#fde68a] bg-accent-50 py-1 pl-2.5 pr-2 text-xs font-bold text-fg transition hover:border-accent hover:bg-accent/20 focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/25"
          >
            <LuLayers className="h-3.5 w-3.5 text-accent-dark" />
            {classes.length} {getTargetLabel(classes)}
            <LuChevronRight className="h-3.5 w-3.5 text-fg-subtle" />
          </button>
        );
      },
    },
    { key: "mentor", header: "Mentor", nowrap: true, render: (group) => group.nickname_mentor || group.nama_mentor || "-" },
    { key: "tanggal", header: "Tanggal", nowrap: true, className: "tabular-nums", render: (group) => formatDate(group.tanggal) },
    {
      key: "jam",
      header: "Jam",
      nowrap: true,
      render: (group) => (
        <span className="font-mono text-[13px] tabular-nums">
          {formatTime(group.waktu_mulai)}–{formatTime(group.waktu_selesai)}
        </span>
      ),
    },
    { key: "tipe", header: "Tipe", render: (group) => getTypeBadge(group.type_pertemuan) },
    { key: "checkin", header: "Check-in", nowrap: true, render: (group) => getCheckInStatus(rowAbsensi(group)) },
    { key: "checkout", header: "Check-out", nowrap: true, render: (group) => getCheckOutStatus(rowAbsensi(group)) },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (group) => {
        const isSingle = getGroupClasses(group).length <= 1;
        const absensi = rowAbsensi(group);
        const pending = isSingle ? 0 : getPendingCheckoutClasses(group).length;
        return (
          <div className="inline-flex gap-1.5">
            <IconButton
              label={isSingle ? "Lihat detail" : "Lihat daftar kelas"}
              onClick={() => (isSingle ? openDetail(absensi) : setGroupJadwalId(group.id_jadwal))}
            >
              <FiEye />
            </IconButton>
            {pending > 0 && (
              <IconButton
                label={`Check-out semua (${pending} ${group.type_pertemuan === "OFFLINE" ? "kelompok" : "kelas"})`}
                onClick={() => setGroupCheckoutTarget(group)}
                className="!border-warning/40 !text-warning hover:!bg-warning-50"
              >
                <FiLogOut />
              </IconButton>
            )}
            {isSingle && canAdminCheckout(absensi) && (
              <IconButton
                label="Check-out mentor"
                onClick={() => setCheckoutTarget(absensi)}
                className="!border-warning/40 !text-warning hover:!bg-warning-50"
              >
                <FiLogOut />
              </IconButton>
            )}
          </div>
        );
      },
    },
  ];

  const pesertaDetail = detailData?.peserta || [];
  const mentorDetail = detailData?.mentor?.nickname_mentor || detailData?.mentor?.nama_mentor || "-";

  return (
    <AdminPage>
      <Header />
      <PageHero
        loading={isLoading}
        crumb="Jadwal & Kehadiran"
        title="Absensi Mentor"
        meta={`${filteredData.length.toLocaleString("id-ID")} jadwal · ${tanggalLabel}`}
      />
      <PageSheet>
        <Card fill>
          <Toolbar
            actions={
              <IconButton size="md" label="Muat ulang" onClick={fetchAbsensi} disabled={isLoading}>
                <FiRefreshCw />
              </IconButton>
            }
          >
            <SearchInput
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              onClear={() => setSearchTerm("")}
              placeholder="Cari kelas, kelompok, atau mentor…"
              aria-label="Cari absensi"
              className="w-full sm:w-80"
            />
            <Input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              aria-label="Tanggal absensi"
              title="Pilih tanggal absensi"
              className="w-full sm:w-44"
            />
            <SegmentedControl
              label="Tipe"
              value={filterType}
              onChange={setFilterType}
              options={[
                { value: "", label: "Semua" },
                { value: "ONLINE", label: "Online" },
                { value: "OFFLINE", label: "Offline" },
              ]}
            />
          </Toolbar>

          {error && !isLoading ? (
            <div className="p-4">
              <Alert tone="danger" title={error} />
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={filteredData}
              rowKey={(group) => `${group.id_mentor}-${group.type_pertemuan}-${group.tanggal}-${group.waktu_mulai}-${group.waktu_selesai}`}
              loading={isLoading}
              empty={
                searchTerm || filterType
                  ? { title: "Tidak ada absensi yang sesuai", description: "Coba kata kunci atau tipe lain." }
                  : { title: "Belum ada absensi mentor", description: `Tidak ada jadwal pada ${tanggalLabel}. Pilih tanggal lain.` }
              }
              minWidth={1000}
            />
          )}
        </Card>
      </PageSheet>

      {/* MODAL - DAFTAR KELAS / KELOMPOK DALAM 1 GROUP */}
      <Modal icon={<FiLayers />} eyebrow="Absensi"
        open={!!selectedGroup}
        onClose={() => setGroupJadwalId(null)}
        size="lg"
        title={selectedGroup ? `Daftar ${getTargetLabel(selectedGroup.classes)}` : ""}
        description={
          selectedGroup &&
          `${selectedGroup.nickname_mentor || selectedGroup.nama_mentor || "-"} · ${formatDate(selectedGroup.tanggal)} · ${formatTime(
            selectedGroup.waktu_mulai,
          )}–${formatTime(selectedGroup.waktu_selesai)} · ${selectedGroup.type_pertemuan}`
        }
      >
        {selectedGroup && (
          <>
            {getPendingCheckoutClasses(selectedGroup).length > 0 && (
              <Alert tone="warning" title={`${getPendingCheckoutClasses(selectedGroup).length} belum check-out`}>
                <div className="mt-2">
                  <Button size="sm" variant="secondary" icon={<FiLogOut />} onClick={() => setGroupCheckoutTarget(selectedGroup)}>
                    Check-out semua ({getPendingCheckoutClasses(selectedGroup).length})
                  </Button>
                </div>
              </Alert>
            )}
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line">
              {getGroupClasses(selectedGroup).map((item, index) => {
                const absensi = toAbsensiItem(selectedGroup, item);
                return (
                  <li key={item.id_jadwal} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                    <span className="w-6 font-mono text-xs text-fg-subtle">{String(index + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1 font-semibold text-fg">{getTargetName(item)}</span>
                    <span className="text-xs">{getCheckInStatus(absensi)}</span>
                    <span className="text-xs">{getCheckOutStatus(absensi)}</span>
                    <div className="flex gap-1.5">
                      <IconButton label="Lihat detail" onClick={() => openDetail(absensi)}>
                        <FiEye />
                      </IconButton>
                      {canAdminCheckout(absensi) && (
                        <IconButton
                          label="Check-out mentor"
                          onClick={() => setCheckoutTarget(absensi)}
                          className="!border-warning/40 !text-warning hover:!bg-warning-50"
                        >
                          <FiLogOut />
                        </IconButton>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Modal>

      {/* MODAL - DETAIL ABSENSI */}
      <Modal icon={<FiFileText />} eyebrow="Absensi"
        open={!!selectedJadwal}
        onClose={() => setSelectedJadwal(null)}
        size="xl"
        title="Detail Absensi"
        description={selectedJadwal && `${getTargetName(selectedJadwal)} · ${formatDate(selectedJadwal.tanggal)}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedJadwal(null)}>
              Tutup
            </Button>
            <Button icon={<FiFileText />} onClick={exportPDF} loading={isExporting} disabled={isDetailLoading || !detailData || isExporting}>
              {isExporting ? "Membuat PDF…" : "Export PDF"}
            </Button>
          </>
        }
      >
        {isDetailLoading ? (
          <div className="space-y-4" aria-busy="true">
            <div className="flex items-center gap-3">
              <Skeleton circle className="h-11 w-11" />
              <Skeleton className="h-4 w-40" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-60 w-full rounded-xl" />
              <Skeleton className="h-60 w-full rounded-xl" />
            </div>
          </div>
        ) : detailError ? (
          <Alert tone="danger" title={detailError} />
        ) : detailData ? (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-base font-bold text-accent">
                {mentorDetail[0].toUpperCase()}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">Mentor</p>
                <p className="font-semibold text-fg">{mentorDetail}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                {
                  label: "Check-in",
                  at: detailData.mentor?.check_in_at,
                  latitude: detailData.mentor?.check_in_latitude,
                  longitude: detailData.mentor?.check_in_longitude,
                  url: detailData.mentor?.evidence_checkin_url,
                },
                {
                  label: "Check-out",
                  at: detailData.mentor?.check_out_at,
                  latitude: detailData.mentor?.check_out_latitude,
                  longitude: detailData.mentor?.check_out_longitude,
                  url: detailData.mentor?.evidence_checkout_url,
                  needsAdmin: canAdminCheckout(detailCheckoutTarget),
                },
              ].map((card) => {
                const evidence = { label: `Evidence ${card.label}`, url: card.url };
                return (
                  <div
                    key={card.label}
                    className={`rounded-xl border bg-white p-4 ${card.needsAdmin ? "border-warning/40 ring-4 ring-warning/10" : "border-line"}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-fg">{card.label}</p>
                      <Badge tone={card.at ? "success" : card.needsAdmin ? "warning" : "neutral"}>{card.at ? "Tercatat" : "Belum"}</Badge>
                    </div>
                    <p className="mt-1 text-sm tabular-nums text-fg-muted">{formatDateTime(card.at)}</p>
                    <LokasiAbsen label={card.label} latitude={card.latitude} longitude={card.longitude} onPreview={setPreviewLokasi} />
                    {card.needsAdmin && (
                      <div className="mt-2">
                        <Button size="sm" variant="secondary" icon={<FiLogOut />} onClick={() => setCheckoutTarget(detailCheckoutTarget)}>
                          Check-out oleh admin
                        </Button>
                      </div>
                    )}
                    <div className="mt-3">
                      {evidence.url ? (
                        <button
                          type="button"
                          onClick={() => setPreviewImage(evidence)}
                          className="group relative block w-full overflow-hidden rounded-lg bg-surface text-left"
                          title={`Preview ${evidence.label.toLowerCase()}`}
                        >
                          <img src={evidence.url} alt={evidence.label} className="h-44 w-full object-contain transition group-hover:scale-[1.02]" />
                          <span className="absolute bottom-2 right-2 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                            Klik untuk memperbesar
                          </span>
                        </button>
                      ) : (
                        <div className="flex h-44 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-line bg-surface text-sm text-fg-subtle">
                          <FiImage size={18} />
                          Belum ada evidence
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h3 className="mr-auto font-bold text-fg">
                  Kehadiran peserta <span className="font-mono text-fg-subtle">({pesertaDetail.length})</span>
                </h3>
                {KEHADIRAN.map(({ value, label, tone }) => (
                  <Badge key={value} tone={tone}>
                    {label} <span className="font-mono">{pesertaDetail.filter((item) => item.status_kehadiran === value).length}</span>
                  </Badge>
                ))}
              </div>
              {pesertaDetail.length === 0 ? (
                <EmptyState title="Belum ada peserta" description="Jadwal ini belum memiliki data peserta." />
              ) : (
                <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                  {pesertaDetail.map((peserta) => (
                    <li key={peserta.id_peserta} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-sm">
                      <span className="min-w-0 flex-1 font-medium text-fg">{peserta.nama_peserta || "-"}</span>
                      <span className="text-xs tabular-nums text-fg-subtle">{formatDateTime(peserta.check_in_at)}</span>
                      <span title={peserta.id_absensi_peserta ? "Ubah status kehadiran" : "Peserta belum memiliki data absensi"}>
                        <StatusSelect
                          aria-label={`Status kehadiran ${peserta.nama_peserta || ""}`}
                          value={peserta.status_kehadiran || ""}
                          onChange={(event) => updateParticipantStatus(peserta, event.target.value)}
                          disabled={!peserta.id_absensi_peserta || updatingParticipantId === peserta.id_absensi_peserta}
                          options={KEHADIRAN.filter((k) => k.value !== "BELUM ABSEN" || !peserta.id_absensi_peserta)}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* MODAL CHECK-OUT OLEH ADMIN */}
      {checkoutTarget && (
        <ModalShell nested onClose={() => setCheckoutTarget(null)}>
          <CheckoutMentorForm absensi={checkoutTarget} onClose={() => setCheckoutTarget(null)} onSuccess={handleCheckoutSuccess} />
        </ModalShell>
      )}

      {/* MODAL CHECK-OUT GROUP OLEH ADMIN (v2) */}
      {groupCheckoutTarget && (
        <ModalShell nested onClose={() => setGroupCheckoutTarget(null)}>
          <CheckoutGroupMentorForm group={groupCheckoutTarget} onClose={() => setGroupCheckoutTarget(null)} onSuccess={fetchAbsensi} />
        </ModalShell>
      )}

      {previewImage && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/85 p-4" onClick={() => setPreviewImage(null)}>
          <div className="relative max-h-[90vh] max-w-5xl" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label="Tutup preview gambar"
              className="absolute -top-11 right-0 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <FiX size={20} />
            </button>
            <img src={previewImage.url} alt={previewImage.label} className="max-h-[85vh] max-w-full rounded-xl bg-white object-contain" />
          </div>
        </div>
      )}

      {previewLokasi && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/70 p-4" onClick={() => setPreviewLokasi(null)}>
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
              <div>
                <h3 className="font-bold text-fg">Lokasi {previewLokasi.label.toLowerCase()}</h3>
                <p className="font-mono text-xs text-fg-muted">
                  {previewLokasi.latitude}, {previewLokasi.longitude}
                </p>
              </div>
              <IconButton label="Tutup peta" onClick={() => setPreviewLokasi(null)}>
                <FiX />
              </IconButton>
            </div>
            <iframe
              src={getMapsEmbedUrl(previewLokasi)}
              title={`Peta lokasi ${previewLokasi.label}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block h-[60vh] w-full border-0"
            />
          </div>
        </div>
      )}
    </AdminPage>
  );
};

export default DaftarAbsen;
