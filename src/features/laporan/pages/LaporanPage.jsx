import React, { useState, useEffect, useCallback } from "react";
import {
  FiAward,
  FiBarChart2,
  FiDownload,
  FiFileText,
  FiFilter,
  FiFolder,
  FiMoreHorizontal,
  FiRotateCcw,
  FiTrash2,
} from "react-icons/fi";
import {
  AdminPage,
  PageHero,
  PageSheet,
  Card,
  Toolbar,
  DataTable,
  SearchInput,
  Button,
  IconButton,
  Badge,
  DropdownMenu,
  toast,
  confirm,
} from "../../../components/ui";
import Header from "../../../components/layout/Header.jsx";
import Api, { CDN_ASSET_URL } from "../../../services/Api.jsx";
import StatistikTryoutModal from "../components/StatistikTryoutModal.jsx";
import LeaderboardTryoutModal from "../components/LeaderboardTryoutModal.jsx";
import RekapTryoutModal from "../components/RekapTryoutModal.jsx";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import FilterLaporanModal from "../components/FilterLaporanModal.jsx";
// UTILITY: debounce
const debounce = (func, delay) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
};

const getTodayDate = () => {
  const today = new Date();

  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");

  const formatted = `${yyyy}-${mm}-${dd}`;

  return {
    tanggal_mulai: formatted,
  };
};

export default function LaporanPage() {
  const [data, setData] = useState([]);
  const [listTryout, setListTryout] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState("");

  // modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStatModalOpen, setIsStatModalOpen] = useState(false);
  const [statistik, setStatistik] = useState(null);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isRekapModalOpen, setIsRekapModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // filter states
  const [filters, setFilters] = useState({
    statusPengerjaan: "",
    nilaiMin: "",
    nilaiMax: "",
    attemptKe: "",
    tanggalMulai: "",
    tanggalAkhir: "",
    selectedTryouts: [],
  });

  const [lastAppliedParams, setLastAppliedParams] = useState({});

  // FETCH TRYOUTS
  const fetchTryoutList = async () => {
    try {
      const res = await Api.get("/tryout/dropdown-list");
      setListTryout(res.data.data || []);
    } catch (e) {
      console.error("Gagal mengambil daftar tryout:", e);
    }
  };

  // FETCH LAPORAN
  const fetchData = async (params = {}) => {
    setIsLoading(true);
    try {
      const clean = { ...params };
      Object.keys(clean).forEach(
        (k) => (clean[k] === "" || clean[k] == null) && delete clean[k]
      );

      const res = await Api.get("/hasil-tryout", { params: clean });
      setData(res.data.data || []);
    } catch (e) {
      console.error("Error load laporan:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTryoutList();

    const today = getTodayDate();

    setFilters((prev) => ({
      ...prev,
      tanggalMulai: today.tanggal_mulai,
      tanggalAkhir: "",
    }));

    setLastAppliedParams(today);
    fetchData(today);
  }, []);

  // AUTO SEARCH (debounced)
  // --------------------------------------------------------
  const debouncedSearch = useCallback(
    debounce((text) => {
      const params = {
        ...lastAppliedParams,
        search: text,
      };
      fetchData(params);
    }, 500),
    [lastAppliedParams]
  );

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
  };

  // filteredData = data yang sudah difilter berdasarkan search nama_user dan judul_tryout
  const filteredData = data.filter((item) => {
    const searchLower = search.toLowerCase();
    return (
      item.nama_user.toLowerCase().includes(searchLower) ||
      item.judul_tryout.toLowerCase().includes(searchLower)
    );
  });
  // APPLY FILTERS (from modal)
  const applyFilters = async (newFilters) => {
    const params = {
      search: search || undefined,
      status_pengerjaan: newFilters.statusPengerjaan || undefined,
      nilai_min: newFilters.nilaiMin || undefined,
      nilai_max: newFilters.nilaiMax || undefined,
      attempt_ke: newFilters.attemptKe || undefined,
      tanggal_mulai: newFilters.tanggalMulai || undefined,
      // backend membandingkan timestamp: tanpa jam, hari terakhir ikut terbuang
      tanggal_akhir: newFilters.tanggalAkhir ? `${newFilters.tanggalAkhir} 23:59:59` : undefined,
      id_tryout:
        newFilters.selectedTryouts.length > 0
          ? newFilters.selectedTryouts.join(",")
          : undefined,
    };

    setFilters(newFilters);
    setLastAppliedParams(params);

    await fetchData(params);
  };

  // RESET FILTER
  const resetFilter = async () => {
    const today = getTodayDate();

    setFilters({
      statusPengerjaan: "",
      nilaiMin: "",
      nilaiMax: "",
      attemptKe: "",
      tanggalMulai: today.tanggal_mulai,
      tanggalAkhir: "",
      selectedTryouts: [],
    });

    setSearch("");
    setLastAppliedParams(today);
    await fetchData(today);
  };

  // FORMATTING HELPERS
  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";
    const d = new Date(tanggal);
    return d.toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const ringkasJawaban = (obj) => {
    if (!obj) return "-";
    const total = Object.keys(obj).length;
    const answered = Object.values(obj).filter(
      (x) => x.jawaban !== null
    ).length;
    const ragu = Object.values(obj).filter((x) => x.ragu === 1).length;
    return `${total} soal • ${answered} dijawab • ${ragu} ragu`;
  };

  // Bangun label filter yang readable untuk nama file & summary
  const buildFilterLabel = () => {
    const parts = [];

    if (filters.tanggalMulai && filters.tanggalAkhir) {
      parts.push(`${filters.tanggalMulai}_sd_${filters.tanggalAkhir}`);
    } else if (filters.tanggalMulai) {
      parts.push(filters.tanggalMulai);
    }

    if (filters.selectedTryouts && filters.selectedTryouts.length > 0) {
      const titles = filters.selectedTryouts
        .map((id) => {
          const t = listTryout.find((lt) => lt.id_tryout === id);
          return t ? t.judul : id;
        })
        .join("-");
      parts.push(titles);
    }

    if (filters.statusPengerjaan) parts.push(filters.statusPengerjaan);
    if (filters.attemptKe) parts.push(`attempt${filters.attemptKe}`);
    if (filters.nilaiMin || filters.nilaiMax) {
      parts.push(`nilai${filters.nilaiMin || 0}-${filters.nilaiMax || 100}`);
    }
    if (search) parts.push(`cari-${search}`);

    return parts.length > 0 ? parts.join("_") : "semua-data";
  };

  // Sanitasi jadi nama file yang aman
  const generateFileName = (ext) => {
    const label = buildFilterLabel()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\-_]/g, "");
    const timestamp = new Date().toISOString().slice(0, 10);
    return `laporan_tryout_${label}_${timestamp}.${ext}`;
  };

  // Ringkasan singkat untuk summary di PDF
  const buildSummaryStats = () => {
    const total = filteredData.length;
    if (total === 0) {
      return {
        total: 0,
        rataRata: 0,
        tertinggi: 0,
        terendah: 0,
        submitted: 0,
        ongoing: 0,
      };
    }
    // Hanya pengerjaan yang sudah dinilai (ongoing = nilai kosong, jangan dihitung 0)
    const nilaiList = filteredData
      .filter((d) => d.nilai != null && d.nilai !== "")
      .map((d) => Number(d.nilai) || 0);
    const ada = nilaiList.length > 0;
    return {
      total,
      rataRata: ada ? (nilaiList.reduce((a, b) => a + b, 0) / nilaiList.length).toFixed(2) : "-",
      tertinggi: ada ? Math.max(...nilaiList) : "-",
      terendah: ada ? Math.min(...nilaiList) : "-",
      submitted: filteredData.filter((d) => d.status_pengerjaan === "submitted").length,
      ongoing: filteredData.filter((d) => d.status_pengerjaan === "ongoing").length,
    };
  };

  // EXPORT EXCEL
  // EXPORT EXCEL
  const exportExcel = () => {
    const stats = buildSummaryStats();
    const filterLabel = buildFilterLabel().replace(/_/g, " | ");

    // ===== SHEET 1: RINGKASAN =====
    const summaryRows = [
      ["Laporan Hasil Tryout"],
      [`Filter: ${filterLabel}`],
      [],
      ["Metrik", "Nilai"],
      ["Total Data", stats.total],
      ["Rata-rata Nilai", stats.rataRata],
      ["Nilai Tertinggi", stats.tertinggi],
      ["Nilai Terendah", stats.terendah],
      ["Submitted", stats.submitted],
      ["Ongoing", stats.ongoing],
    ];

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary["!cols"] = [{ wch: 22 }, { wch: 20 }];

    // ===== SHEET 2: DATA =====
    const excelData = filteredData.map((d) => ({
      Nama: d.nama_user,
      Email: d.email,
      no_hp: d.no_hp,
      Kelas: d.nama_kelas,
      Tryout: d.judul_tryout,
      Attempt: d.attempt_ke,
      Benar: d.benar,
      Salah: d.salah,
      Kosong: d.kosong,
      Nilai: d.nilai,
      Submit: formatTanggal(d.tanggal_pengerjaan),
      Status: d.status_pengerjaan,
    }));

    const wsData = XLSX.utils.json_to_sheet(excelData);
    wsData["!cols"] = [
      { wch: 25 }, // Nama
      { wch: 28 }, // Email
      { wch: 15 }, // no_hp
      { wch: 15 }, // Kelas
      { wch: 30 }, // Tryout
      { wch: 10 }, // Attempt
      { wch: 8 }, // Benar
      { wch: 8 }, // Salah
      { wch: 8 }, // Kosong
      { wch: 8 }, // Nilai
      { wch: 20 }, // Submit
      { wch: 12 }, // Status
    ];

    // ===== GABUNGKAN WORKBOOK =====
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan");
    XLSX.utils.book_append_sheet(wb, wsData, "Data");

    XLSX.writeFile(wb, generateFileName("xlsx"));
  };

  // EXPORT PDF
  const exportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    const stats = buildSummaryStats();
    const filterLabel = buildFilterLabel().replace(/_/g, " | ");

    // Judul
    doc.setFontSize(14);
    doc.text("Laporan Hasil Tryout", 14, 15);

    // Info filter aktif
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Filter: ${filterLabel}`, 14, 21);

    // Ringkasan singkat data
    doc.setFontSize(9);
    doc.setTextColor(0);
    const summaryText = [
      `Total Data: ${stats.total}`,
      `Rata-rata Nilai: ${stats.rataRata}`,
      `Nilai Tertinggi: ${stats.tertinggi}`,
      `Nilai Terendah: ${stats.terendah}`,
      `Submitted: ${stats.submitted}`,
      `Ongoing: ${stats.ongoing}`,
    ].join("   |   ");
    doc.text(summaryText, 14, 27);

    const tableData = filteredData.map((d, i) => [
      i + 1,
      d.nama_user,
      d.email,
      d.no_hp,
      d.nama_kelas,
      d.judul_tryout,
      d.attempt_ke,
      d.benar,
      d.salah,
      d.kosong,
      d.nilai,
      formatTanggal(d.tanggal_pengerjaan),
      d.status_pengerjaan,
    ]);

    autoTable(doc, {
      startY: 32,
      head: [
        [
          "No",
          "Nama",
          "Email",
          "No Hp",
          "Kelas",
          "Tryout",
          "Attempt Ke",
          "Benar",
          "Salah",
          "Kosong",
          "Nilai",
          "Submit",
          "Status",
        ],
      ],
      body: tableData,
      theme: "grid", // <-- semua sisi sel diberi border
      styles: {
        fontSize: 8,
        lineWidth: 0.1,
        lineColor: [0, 0, 0],
      },
      headStyles: {
        lineWidth: 0.1,
        lineColor: [0, 0, 0],
        fillColor: [161, 29, 29], // sesuai tema warna admin kamu
        textColor: 255,
      },
    });

    doc.save(generateFileName("pdf"));
  };

  const deleteHasil = async (id) => {
    const ok = await confirm({
      title: "Hapus hasil tryout?",
      message: "Hasil tryout peserta ini akan dihapus dan tidak bisa dikembalikan.",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;

    try {
      await Api.delete(`/hasil-tryout/${id}`);

      // Refresh data setelah hapus
      fetchData(lastAppliedParams);

      toast.success("Data berhasil dihapus.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal menghapus data.");
    }
  };

  const STATUS_TONE = { submitted: "success", ongoing: "accent" };
  const activeFilterCount = [
    filters.statusPengerjaan,
    filters.nilaiMin || filters.nilaiMax,
    filters.attemptKe,
    filters.tanggalAkhir,
    filters.selectedTryouts.length,
  ].filter(Boolean).length;

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => i + 1 },
    {
      key: "nama_user",
      header: "Peserta",
      primary: true,
      render: (d) => (
        <span className="block min-w-0">
          <span className="block truncate font-semibold capitalize text-fg">{d.nama_user}</span>
          <span className="block truncate text-xs font-normal capitalize text-fg-subtle">{d.judul_tryout}</span>
        </span>
      ),
    },
    { key: "attempt_ke", header: "Attempt", numeric: true, render: (d) => `#${d.attempt_ke}` },
    {
      key: "jawaban",
      header: "Benar · Salah · Kosong",
      render: (d) => (
        <span className="whitespace-nowrap tabular-nums">
          <span className="font-semibold text-success">{d.benar}</span>
          <span className="text-fg-subtle"> · </span>
          <span className="font-semibold text-danger">{d.salah}</span>
          <span className="text-fg-subtle"> · {d.kosong}</span>
        </span>
      ),
    },
    {
      key: "nilai",
      header: "Nilai",
      numeric: true,
      render: (d) => <span className="text-base font-extrabold text-fg">{d.nilai == null || d.nilai === "" ? "-" : Number(d.nilai).toLocaleString("id-ID", { maximumFractionDigits: 2 })}</span>,
    },
    {
      key: "waktu",
      header: "Waktu",
      muted: true,
      render: (d) => (
        <span className="block whitespace-nowrap text-xs leading-5">
          <span className="block"><span className="text-fg-subtle">Mulai </span><span className="text-fg">{formatTanggal(d.start_time)}</span></span>
          <span className="block"><span className="text-fg-subtle">Selesai </span><span className="text-fg">{formatTanggal(d.end_time)}</span></span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (d) => (
        <Badge tone={STATUS_TONE[d.status_pengerjaan] || "neutral"} className="capitalize">
          {d.status_pengerjaan}
        </Badge>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (d) => (
        <IconButton label="Hapus hasil" tone="danger" onClick={() => deleteHasil(d.id_hasiltryout)}>
          <FiTrash2 />
        </IconButton>
      ),
    },
  ];

  return (
    <AdminPage>
      <Header />
      <PageHero
        crumb="Keuangan & Laporan"
        title="Laporan Hasil Tryout"
        loading={isLoading}
        meta={`${data.length} hasil · ${filters.tanggalAkhir ? `${filters.tanggalMulai} s/d ${filters.tanggalAkhir}` : filters.tanggalMulai || "semua tanggal"}`}
        actions={
          <>
            <Button icon={<FiBarChart2 />} onClick={() => setIsStatModalOpen(true)}>
              Statistik
            </Button>
            <DropdownMenu
              trigger={<Button variant="secondary" icon={<FiMoreHorizontal />}>Lainnya</Button>}
              items={[
                { label: "Leaderboard", icon: <FiAward />, onClick: () => setIsLeaderboardOpen(true) },
                {
                  label: "Rekapan peserta",
                  icon: <FiFolder />,
                  onClick: () => {
                    if (!data.length) return toast.warning("Tidak ada data untuk direkap.");
                    setSelectedUser(data[0].id_user || null);
                    setIsRekapModalOpen(true);
                  },
                },
                { label: "Export Excel", icon: <FiFileText />, onClick: exportExcel },
                { label: "Export PDF", icon: <FiDownload />, onClick: exportPDF },
              ]}
            />
          </>
        }
      />
      <PageSheet>
        <Card fill>
          <Toolbar
            actions={
              <>
                {activeFilterCount > 0 || search ? (
                  <Button variant="ghost" icon={<FiRotateCcw />} onClick={resetFilter}>
                    Reset
                  </Button>
                ) : null}
                <Button variant="secondary" icon={<FiFilter />} onClick={() => setIsModalOpen(true)}>
                  Filter
                  {activeFilterCount > 0 && (
                    <span className="ml-1 rounded-full bg-accent px-1.5 text-[11px] font-bold text-ink">{activeFilterCount}</span>
                  )}
                </Button>
              </>
            }
          >
            <SearchInput
              value={search}
              onChange={handleSearchChange}
              onClear={() => setSearch("")}
              placeholder="Cari peserta atau judul tryout…"
              className="w-full sm:w-80"
            />
            {!filters.tanggalAkhir && filters.tanggalMulai === getTodayDate().tanggal_mulai && (
              <span className="text-xs text-fg-subtle">Default: hasil hari ini. Pakai Filter untuk tanggal lain.</span>
            )}
          </Toolbar>
          <DataTable
            columns={columns}
            rows={filteredData}
            rowKey={(d, i) => d.id_hasiltryout ?? i}
            loading={isLoading}
            minWidth={960}
            empty={{
              title: "Tidak ada hasil tryout",
              description: "Belum ada pengerjaan pada rentang ini. Coba ubah filter atau kata kunci.",
            }}
          />
        </Card>
      </PageSheet>

      {/* MODAL */}
      <FilterLaporanModal
        open={isModalOpen}
        setOpen={setIsModalOpen}
        listTryout={listTryout}
        filters={filters}
        onApply={applyFilters}
        onReset={resetFilter}
      />

      <StatistikTryoutModal
        open={isStatModalOpen}
        setOpen={setIsStatModalOpen}
        statistik={statistik}
        idTryout={filters.selectedTryouts[0]}
      />

      <LeaderboardTryoutModal
        open={isLeaderboardOpen}
        setOpen={setIsLeaderboardOpen}
        idTryout={filters.selectedTryouts[0]}
      />

      <RekapTryoutModal
        open={isRekapModalOpen}
        setOpen={setIsRekapModalOpen}
        idUser={selectedUser}
        rows={data}
      />
    </AdminPage>
  );
}
