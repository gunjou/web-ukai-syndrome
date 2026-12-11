import React, { useState, useEffect, useCallback, useRef } from "react";
import debounce from "lodash/debounce";
import { FiDownload, FiEye } from "react-icons/fi";
import {
  AdminPage,
  PageHero,
  PageSheet,
  Card,
  Toolbar,
  StatCard,
  DataTable,
  SearchInput,
  MonthPicker,
  Button,
  IconButton,
  Badge,
  Skeleton,
  Spinner,
  toast,
} from "../../../components/ui";

import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";
import {
  formatRupiah,
  downloadBlobResponse,
  getPesanErrorBlob,
  STATUS_SESI,
} from "../formatPayroll.js";

import { initials } from "../../../utils/format";
import DetailPayrollModal from "../components/DetailPayrollModal.jsx";

const DaftarPayroll = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [bulan, setBulan] = useState("");
  const [payrollData, setPayrollData] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadingSlipId, setDownloadingSlipId] = useState(null);
  const [error, setError] = useState("");

  // --- MODAL STATES ---
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState(null);

  // Bulan kosong = pakai "bulan berjalan" versi server (meta.bulan)
  const bulanAktif = bulan || meta?.bulan || "";

  // 1. Fungsi Fetch Rekap Payroll
  const fetchPayrollData = useCallback(
    async (search = "", currentBulan = "") => {
      setIsLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();

        if (currentBulan) {
          params.append("bulan", currentBulan);
        }

        if (search && search.trim() !== "") {
          params.append("search", search.trim());
        }

        const response = await Api.get(`/payroll/mentor?${params.toString()}`);
        const result = response.data;

        setPayrollData(result.data || []);
        setMeta(result.meta || null);
      } catch (error) {
        console.error("Gagal mengambil data payroll mentor:", error);
        setError(
          error.response?.data?.message || "Gagal memuat data payroll mentor.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // 2. Debounce Search & Bulan
  const debouncedFetch = useRef(
    debounce((nextSearch, nextBulan) => {
      fetchPayrollData(nextSearch, nextBulan);
    }, 500),
  ).current;

  // 3. Effect untuk memantau perubahan search dan bulan
  useEffect(() => {
    debouncedFetch(searchTerm, bulan);
    return () => debouncedFetch.cancel();
  }, [searchTerm, bulan, debouncedFetch]);

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const handleBulanChange = (e) => setBulan(e.target.value);

  // --- ACTIONS ---
  const handleOpenDetail = (item) => {
    setSelectedMentor(item);
    setShowDetailModal(true);
  };

  const handleCloseDetail = () => {
    setShowDetailModal(false);
    setSelectedMentor(null);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();

      if (bulanAktif) {
        params.append("bulan", bulanAktif);
      }

      const response = await Api.get(
        `/payroll/mentor/export?${params.toString()}`,
        { responseType: "blob" },
      );

      downloadBlobResponse(response, `rekap_payroll_mentor_${bulanAktif}.xlsx`);

      toast.success("Rekap payroll berhasil diunduh.");
    } catch (error) {
      const msg = await getPesanErrorBlob(
        error,
        "Gagal mengunduh rekap payroll.",
      );
      toast.error(msg);
      console.error("Export error:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadSlip = async (item) => {
    setDownloadingSlipId(item.id_mentor);
    try {
      const params = new URLSearchParams();
      params.append("preview", "false");

      if (bulanAktif) {
        params.append("bulan", bulanAktif);
      }

      const response = await Api.get(
        `/payroll/mentor/${item.id_mentor}/slip?${params.toString()}`,
        { responseType: "blob" },
      );

      downloadBlobResponse(
        response,
        `slip_payroll_mentor_${item.id_mentor}_${bulanAktif}.pdf`,
      );

      toast.success(`Slip payroll ${item.nickname_mentor} berhasil diunduh.`);
    } catch (error) {
      const msg = await getPesanErrorBlob(
        error,
        "Gagal mengunduh slip payroll.",
      );
      toast.error(msg);
      console.error("Download slip error:", error);
    } finally {
      setDownloadingSlipId(null);
    }
  };

  const renderStatusChips = (item) => {
    const chips = STATUS_SESI.filter((status) => item[status.field] > 0);
    if (chips.length === 0) return <span className="text-fg-subtle">-</span>;
    return (
      <div className="flex flex-wrap justify-end gap-1 lg:max-w-[190px] lg:justify-start 2xl:max-w-none">
        {chips.map((status) => (
          <Badge key={status.key} tone={status.tone}>
            {item[status.field]} {status.label}
          </Badge>
        ))}
      </div>
    );
  };

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => i + 1 },
    {
      key: "mentor",
      header: "Mentor",
      primary: true,
      render: (item) => (
        <div className="flex min-w-0 max-w-[230px] items-center gap-3 2xl:max-w-[320px]" title={item.nama_mentor}>
          <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-dark text-xs font-bold text-[#f3dada]">
            {initials(item.nama_mentor)}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold text-fg">{item.nama_mentor}</span>
            <span className="block truncate text-xs font-normal text-fg-subtle">{item.nickname_mentor}</span>
          </span>
        </div>
      ),
    },
    {
      key: "sesi",
      header: "Sesi",
      render: (item) => (
        <span className="block whitespace-nowrap leading-tight tabular-nums">
          <span className="block font-semibold text-fg">{item.jumlah_sesi} sesi</span>
          <span className="block text-xs text-fg-subtle">{item.jumlah_kelas} kelas</span>
        </span>
      ),
    },
    { key: "status", header: "Status Sesi", render: renderStatusChips },
    {
      key: "jam",
      header: "Jam dibayar",
      numeric: true,
      render: (item) => (
        <span className="ml-auto block max-w-[150px] leading-tight">
          <span className="block whitespace-nowrap font-semibold text-fg">{item.total_jam_dibayar_label}</span>
          <span className="block text-xs text-fg-subtle">dari {item.total_jam_jadwal_label} jadwal</span>
        </span>
      ),
    },
    {
      key: "honor",
      header: "Honor",
      numeric: true,
      render: (item) => <span className="whitespace-nowrap font-bold text-fg">{formatRupiah(item.honor)}</span>,
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (item) => (
        <div className="flex justify-end gap-1.5">
          <IconButton label="Lihat rincian" onClick={() => handleOpenDetail(item)}>
            <FiEye />
          </IconButton>
          <IconButton
            label="Download slip"
            onClick={() => handleDownloadSlip(item)}
            disabled={downloadingSlipId === item.id_mentor}
          >
            {downloadingSlipId === item.id_mentor ? <Spinner size={14} /> : <FiDownload />}
          </IconButton>
        </div>
      ),
    },
  ];

  const stats = meta
    ? [
        { label: "Mentor", value: meta.total },
        { label: "Jam dibayar", value: meta.total_jam_dibayar_label },
        { label: "Tarif per jam", value: formatRupiah(meta.tarif_per_jam) },
      ]
    : [];

  return (
    <AdminPage>
      <Header />
      <PageHero
        crumb="Keuangan & Laporan"
        title="Payroll Mentor"
        loading={!meta && isLoading}
        meta={meta ? `Periode ${meta.nama_bulan} · ${meta.total} mentor` : undefined}
        actions={
          <Button
            icon={<FiDownload />}
            onClick={handleExport}
            loading={isExporting}
            disabled={payrollData.length === 0}
          >
            {isExporting ? "Mengunduh…" : "Export XLSX"}
          </Button>
        }
      />
      <PageSheet>
        {/* Ringkasan: honor = angka utama, sisanya pendukung */}
        <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 rounded-2xl border border-[#fde68a] bg-accent-50 p-4 lg:col-span-1">
            <p className="text-[12.5px] font-semibold text-accent-dark">Total honor</p>
            {meta ? (
              <p className="mt-1 whitespace-nowrap text-2xl font-extrabold tabular-nums text-fg 2xl:text-[28px]">{formatRupiah(meta.total_honor)}</p>
            ) : (
              <Skeleton className="mt-2 h-7 w-40" />
            )}
          </div>
          {meta
            ? stats.map((s) => <StatCard key={s.label} label={s.label} value={<span className="block whitespace-nowrap text-xl xl:text-[22px] 2xl:text-2xl">{s.value}</span>} />)
            : [0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl border border-line bg-white p-4">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="mt-3 h-6 w-24" />
                </div>
              ))}
        </div>
        <Card fill>
          <Toolbar>
            <SearchInput
              value={searchTerm}
              onChange={handleSearchChange}
              onClear={() => setSearchTerm("")}
              placeholder="Cari nama atau nickname mentor…"
              className="w-full sm:w-80"
            />
            <MonthPicker value={bulanAktif} onChange={handleBulanChange} label="Periode payroll" className="w-full sm:w-auto" />
          </Toolbar>
          <DataTable
            columns={columns}
            rows={payrollData}
            rowKey={(r) => r.id_mentor}
            loading={isLoading}
            error={error}
            minWidth={900}
            empty={{ title: "Belum ada sesi mentor", description: "Coba pilih bulan lain atau ubah kata kunci pencarian." }}
          />
          {!isLoading && !error && payrollData.length > 0 && meta && (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-[#fcfbfa] px-4 py-3 text-sm">
              <span className="font-semibold text-fg-muted">Total {meta.total} mentor · {meta.total_jam_dibayar_label}</span>
              <span className="font-extrabold tabular-nums text-fg">{formatRupiah(meta.total_honor)}</span>
            </div>
          )}
        </Card>
      </PageSheet>

      {/* dipasang ulang tiap dibuka → periode mulai dari bulan halaman */}
      {showDetailModal && selectedMentor && (
        <DetailPayrollModal
          open
          onClose={handleCloseDetail}
          idMentor={selectedMentor.id_mentor}
          namaMentor={selectedMentor.nama_mentor}
          bulanAwal={bulanAktif}
        />
      )}
    </AdminPage>
  );
};

export default DaftarPayroll;
