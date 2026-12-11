import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import {
  AdminPage, IconButton, PageHero, PageSheet, Card, Toolbar, SearchInput, FilterSelect, SegmentedControl, DataTable, Alert,
} from "../../../components/ui";
import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";

const MonitoringMateri = () => {
  const [monitoringData, setMonitoringData] = useState([]);
  const [kelasOptions, setKelasOptions] = useState([]);
  const [selectedKelas, setSelectedKelas] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterProgress, setFilterProgress] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalData, setTotalData] = useState(0);
  const [totalPage, setTotalPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchMonitoring = useCallback(
    async (page = 1, currentLimit = limit, kelasId = selectedKelas) => {
      if (!kelasId) {
        setMonitoringData([]);
        setTotalData(0);
        setTotalPage(1);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          id_paketkelas: kelasId,
          page: String(page),
          limit: String(currentLimit),
        });
        const response = await Api.get(
          `/materi/progress/monitoring?${params.toString()}`
        );
        const result = response.data;
        setMonitoringData(result?.data || []);
        setTotalData(result?.meta?.total || 0);
        setTotalPage(result?.meta?.total_page || 1);
      } catch (requestError) {
        console.error(
          "Gagal mengambil monitoring progress materi:",
          requestError
        );
        setMonitoringData([]);
        setTotalData(0);
        setTotalPage(1);
        setError("Gagal memuat monitoring progress materi.");
      } finally {
        setIsLoading(false);
      }
    },
    [limit, selectedKelas]
  );

  useEffect(() => {
    fetchMonitoring(currentPage, limit, selectedKelas);
  }, [currentPage, fetchMonitoring, limit, selectedKelas]);

  useEffect(() => {
    setCurrentPage(1);
  }, [limit]);

  useEffect(() => {
    const fetchKelasOptions = async () => {
      try {
        const response = await Api.get("/paket-kelas?limit=999");
        setKelasOptions(response.data?.data || []);
      } catch (requestError) {
        console.error("Gagal mengambil daftar kelas:", requestError);
        setError("Gagal memuat daftar kelas.");
      }
    };

    fetchKelasOptions();
  }, []);

  const handleKelasChange = (event) => {
    setSelectedKelas(event.target.value);
    setCurrentPage(1);
    setMonitoringData([]);
  };

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return monitoringData.filter((item) => {
      const matchesSearch =
        !query ||
        String(item.id_user).includes(query) ||
        String(item.nama || "")
          .toLowerCase()
          .includes(query);
      const progress = Number(item.progress_percentage) || 0;
      const matchesProgress =
        !filterProgress ||
        (filterProgress === "belum" && progress === 0) ||
        (filterProgress === "rendah" && progress > 0 && progress < 50) ||
        (filterProgress === "tinggi" && progress >= 50);

      return matchesSearch && matchesProgress;
    });
  }, [filterProgress, monitoringData, searchTerm]);

  const summary = useMemo(() => {
    const totalMateri = monitoringData.reduce(
      (total, item) => total + (Number(item.total_materi) || 0),
      0
    );
    const totalDibuka = monitoringData.reduce(
      (total, item) => total + (Number(item.materi_dibuka) || 0),
      0
    );

    return {
      peserta: totalData,
      totalMateri,
      totalDibuka,
      rataRata:
        monitoringData.length > 0
          ? monitoringData.reduce(
              (total, item) => total + (Number(item.progress_percentage) || 0),
              0
            ) / monitoringData.length
          : 0,
    };
  }, [monitoringData, totalData]);

  const formatProgress = (value) => `${(Number(value) || 0).toFixed(2)}%`;

  // Warna bar = makna: hijau tinggi, biru sedang, kuning mulai, abu belum.
  const getProgressColor = (value) => {
    const progress = Number(value) || 0;
    if (progress >= 75) return "bg-success";
    if (progress >= 50) return "bg-info";
    if (progress > 0) return "bg-accent";
    return "bg-line";
  };

  const namaKelas = kelasOptions.find((k) => String(k.id_paketkelas) === String(selectedKelas))?.nama_kelas;

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + i + 1 },
    {
      key: "nama",
      header: "Peserta",
      nowrap: true,
      render: (item) => (
        <div>
          <p className="font-semibold text-fg">{item.nama || "-"}</p>
          <p className="font-mono text-xs text-fg-subtle">ID {item.id_user}</p>
        </div>
      ),
    },
    { key: "total_materi", header: "Total", numeric: true, render: (item) => item.total_materi || 0 },
    { key: "materi_dibuka", header: "Dibuka", numeric: true, render: (item) => <span className="font-semibold text-success">{item.materi_dibuka || 0}</span> },
    { key: "materi_belum_dibuka", header: "Belum", numeric: true, muted: true, render: (item) => item.materi_belum_dibuka || 0 },
    {
      key: "progress",
      header: "Progress",
      render: (item) => {
        const progress = Math.min(Math.max(Number(item.progress_percentage) || 0, 0), 100);
        return (
          <div className="flex min-w-[200px] items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface ring-1 ring-line">
              <div className={`h-full rounded-full ${getProgressColor(progress)} transition-all`} style={{ width: `${progress}%` }} />
            </div>
            <span className="w-14 text-right font-mono text-xs font-bold tabular-nums text-fg">{formatProgress(item.progress_percentage)}</span>
          </div>
        );
      },
    },
  ];

  const stats = [
    ["Peserta", summary.peserta],
    ["Materi terbuka", summary.totalDibuka],
    ["Total materi", summary.totalMateri],
    ["Rata-rata progress", formatProgress(summary.rataRata)],
  ];

  return (
    <AdminPage>
      <Header />
      <PageHero
        loading={isLoading}
        crumb="Jadwal & Kehadiran"
        title="Monitoring Materi"
        meta={namaKelas ? `${Number(totalData).toLocaleString("id-ID")} peserta · ${namaKelas}` : "Pantau progress pembukaan materi peserta"}
      />
      <PageSheet>
        <Card fill>
          <Toolbar
            actions={
              <IconButton
                size="md"
                label="Muat ulang"
                onClick={() => fetchMonitoring(currentPage, limit, selectedKelas)}
                disabled={!selectedKelas || isLoading}
              >
                <FiRefreshCw />
              </IconButton>
            }
          >
            <SearchInput
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              onClear={() => setSearchTerm("")}
              placeholder="Cari nama atau ID peserta…"
              aria-label="Cari peserta"
              className="w-full sm:w-80"
            />
            <FilterSelect label="Kelas" value={selectedKelas} onChange={handleKelasChange} className="w-full sm:w-auto">
              <option value="">Pilih kelas</option>
              {kelasOptions.map((kelas) => (
                <option key={kelas.id_paketkelas} value={kelas.id_paketkelas}>
                  {kelas.nama_kelas}
                </option>
              ))}
            </FilterSelect>
            <SegmentedControl
              label="Progress"
              value={filterProgress}
              onChange={setFilterProgress}
              options={[
                { value: "", label: "Semua" },
                { value: "belum", label: "Belum" },
                { value: "rendah", label: "< 50%" },
                { value: "tinggi", label: "≥ 50%" },
              ]}
            />
          </Toolbar>

          {selectedKelas && (
            <dl className="grid shrink-0 grid-cols-2 border-b border-line lg:grid-cols-4">
              {stats.map(([label, value], i) => (
                <div key={label} className={`px-4 py-3 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""} border-line`}>
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">{label}</dt>
                  <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-fg">{isLoading ? "–" : value}</dd>
                </div>
              ))}
            </dl>
          )}

          {error && !isLoading ? (
            <div className="p-4">
              <Alert tone="danger" title={error} />
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={selectedKelas ? filteredData : []}
              rowKey={(item) => item.id_user}
              loading={isLoading}
              empty={
                selectedKelas
                  ? { title: "Tidak ada data yang sesuai", description: "Coba kata kunci atau filter progress lain." }
                  : { title: "Pilih kelas dulu", description: "Pilih kelas di filter untuk melihat progress materi pesertanya." }
              }
              minWidth={860}
              pagination={{
                page: currentPage,
                totalPages: totalPage,
                total: totalData,
                limit,
                onPageChange: setCurrentPage,
                onLimitChange: setLimit,
                limits: [10, 20, 50],
                unit: "peserta",
              }}
            />
          )}
        </Card>
      </PageSheet>
    </AdminPage>
  );
};

export default MonitoringMateri;
