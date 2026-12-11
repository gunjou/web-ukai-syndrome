import React, { useState, useEffect, useCallback, useRef } from "react";
import debounce from "lodash/debounce";
import Header from "../../../components/layout/Header.jsx";
import { FiPlus, FiEye, FiEdit2, FiTrash2, FiBookOpen } from "react-icons/fi";
import { toast, confirm as confirmDialog } from "../../../components/ui/Notify";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, Button, IconButton, DataTable, ModalShell, FormHeader, Skeleton, EmptyState, StatusSelect,
} from "../../../components/ui";

import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import TambahTryoutModal from "../components/TambahTryoutModal.jsx";
import Api from "../../../services/Api.jsx";
import LihatSoalModal from "../components/LihatSoalModal.jsx";
import EditTryoutModal from "../components/EditTryoutModal.jsx";

const makeUTCFromWIB = (date, time = "00:00") => {
  // WIB = UTC+7 → convert ke UTC
  return new Date(`${date}T${time}:00+07:00`);
};

const formatTanggalJamWIB = (date, time) => {
  if (!date) return "-";

  const d = new Date(`${date}T${time || "00:00"}:00+07:00`);

  return (
    d.toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }) + " WIB"
  );
};

const TryoutPage = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [tryoutData, setTryoutData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // --- STATE PAGINATION & META ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [limit, setLimit] = useState(20);

  // --- MODAL STATES ---
  const [showAddTryoutModal, setShowAddTryoutModal] = useState(false);
  const [selectedTryout, setSelectedTryout] = useState(null);
  const [selectedTryoutForQuestions, setSelectedTryoutForQuestions] =
    useState(null);

  // --- KELAS MODAL STATES ---
  const [kelasModalData, setKelasModalData] = useState(null); // Menyimpan info tryout yang dipilih
  const [listKelasTryout, setListKelasTryout] = useState([]); // Menyimpan data dari endpoint /tryout/{id}/kelas
  const [isLoadingKelas, setIsLoadingKelas] = useState(false);
  const [searchKelas, setSearchKelas] = useState("");

  // 1. Fungsi Fetch Utama
  const fetchTryoutData = useCallback(
    async (page = 1, search = "", currentLimit = 20) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        params.append("page", page);
        params.append("limit", currentLimit);
        if (search.trim()) params.append("search", search);

        const response = await Api.get(
          `/tryout/all-tryout?${params.toString()}`,
        );
        const result = response.data;

        setTryoutData(result.data || []);
        setTotalData(result.meta?.total || 0);
        setTotalPage(result.meta?.total_page || 1);
      } catch (error) {
        toast.error("Gagal memuat data tryout");
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // 2. Debounce Search
  const debouncedFetch = useRef(
    debounce((nextSearch, nextLimit) => {
      fetchTryoutData(1, nextSearch, nextLimit);
    }, 500),
  ).current;

  useEffect(() => {
    setCurrentPage(1);
    debouncedFetch(searchTerm, limit);
    return () => debouncedFetch.cancel();
  }, [searchTerm, limit, debouncedFetch]);

  // 3. Fetch Detail Kelas saat tombol diklik
  const handleOpenKelasModal = async (tryout) => {
    setKelasModalData(tryout);
    setListKelasTryout([]);
    setIsLoadingKelas(true);
    try {
      const res = await Api.get(`/tryout/${tryout.id_tryout}/kelas`);
      setListKelasTryout(res.data.data || []);
    } catch (err) {
      toast.error("Gagal mengambil daftar kelas");
    } finally {
      setIsLoadingKelas(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPage) {
      setCurrentPage(newPage);
      fetchTryoutData(newPage, searchTerm, limit);
    }
  };

  // === DELETE TRYOUT ===
  const handleDelete = (id) => {
    ConfirmToast("Yakin ingin menghapus tryout ini?", async () => {
      await Api.delete(`/tryout/delete/${id}`);
      toast.success("Tryout berhasil dihapus.");
      fetchTryoutData();
    });
  };

  // === UBAH STATUS VISIBILITY ===
  const [updatingId, setUpdatingId] = useState(null);

  const handleVisibilityChange = async (id_tryout, newStatus) => {
    // 1. Tampilkan konfirmasi (Opsional tapi disarankan agar tidak salah klik)
    const ok = await confirmDialog({
      title: "Ubah status tryout?",
      message: `Ubah status menjadi ${newStatus}?`,
      confirmLabel: "Ubah",
      tone: "warning",
    });
    if (!ok) return;

    setUpdatingId(id_tryout);
    try {
      await Api.put(`/tryout/${id_tryout}/visibility`, {
        visibility: newStatus,
      });

      toast.success("Status diperbarui");

      // 2. Update state lokal
      setTryoutData((prev) =>
        prev.map((t) =>
          t.id_tryout === id_tryout ? { ...t, visibility: newStatus } : t,
        ),
      );
    } catch (error) {
      toast.error("Gagal mengubah status");
    } finally {
      setUpdatingId(null);
    }
  };

  // === AUTO VISIBILITY BERDASARKAN WAKTU ===
  const autoUpdateVisibility = async () => {
    if (!tryoutData.length) return;

    const nowUTC = new Date(); // ⬅️ UTC REAL TIME

    for (const t of tryoutData) {
      if (!t.access_start_at_date || !t.access_end_at_date) continue;

      const startUTC = makeUTCFromWIB(
        t.access_start_at_date,
        t.access_start_at_time,
      );

      const endUTC = makeUTCFromWIB(
        t.access_end_at_date,
        t.access_end_at_time || "23:59",
      );

      const expectedStatus =
        nowUTC >= startUTC && nowUTC <= endUTC ? "open" : "hold";

      if (t.visibility !== expectedStatus) {
        try {
          await Api.put(`/tryout/${t.id_tryout}/visibility`, {
            visibility: expectedStatus,
          });

          setTryoutData((prev) =>
            prev.map((x) =>
              x.id_tryout === t.id_tryout
                ? { ...x, visibility: expectedStatus }
                : x,
            ),
          );

          console.log(
            `[AUTO] ${t.judul}`,
            "\nnowUTC :",
            nowUTC.toISOString(),
            "\nstart :",
            startUTC.toISOString(),
            "\nend   :",
            endUTC.toISOString(),
            "\n→",
            expectedStatus,
          );
        } catch (err) {
          console.error("Auto visibility gagal:", err);
        }
      }
    }
  };

  // Gunakan ref untuk mencegah loop atau pengecekan berlebih saat baru update manual
  const isAutoChecking = useRef(false);

  useEffect(() => {
    if (!isLoading && tryoutData.length && !isAutoChecking.current) {
      // Jalankan auto update hanya sekali di awal atau via interval
      autoUpdateVisibility();

      const interval = setInterval(() => {
        autoUpdateVisibility();
      }, 60000);

      return () => clearInterval(interval);
    }
    // HAPUS tryoutData dari dependency array ini agar tidak trigger terus menerus
    // saat Anda update status manual
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  // === RENDER TABEL ===
  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * limit + (i + 1) },
    { key: "judul", header: "Judul Tryout", className: "font-semibold" },
    {
      key: "jumlah_soal",
      header: "Soal",
      render: (t) => (
        <button
          type="button"
          onClick={() => setSelectedTryoutForQuestions(t)}
          title="Buka bank soal"
          className="group inline-flex items-center gap-2 whitespace-nowrap text-left"
        >
          <span className="font-mono text-[15px] font-bold text-fg group-hover:underline group-hover:decoration-accent group-hover:decoration-2">{t.jumlah_soal}</span>
          {t.has_unanswered && (
            <span
              title={`${t.unanswered_count} soal belum punya kunci jawaban`}
              aria-label={`${t.unanswered_count} soal tanpa kunci`}
              className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white"
            >
              {t.unanswered_count}
            </span>
          )}
        </button>
      ),
    },
    { key: "durasi", header: "Durasi", nowrap: true, render: (t) => `${t.durasi} mnt` },
    { key: "max_attempt", header: "Limit", nowrap: true, render: (t) => `${t.max_attempt}x` },
    {
      key: "kelas",
      header: "Kelas",
      render: (t) => (
        <button
          type="button"
          onClick={() => handleOpenKelasModal(t)}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-fg transition-colors hover:border-accent hover:bg-accent-50"
        >
          <FiBookOpen size={13} className="text-fg-subtle" />
          <span className="tabular-nums">{t.total_kelas || 0}</span> kelas
        </button>
      ),
    },
    {
      key: "akses",
      header: "Periode Akses",
      render: (t) => (
        <div className="space-y-0.5 whitespace-nowrap text-[12px] leading-tight">
          <p>
            <span className="mr-1.5 inline-block font-semibold lg:mr-0 lg:w-12 text-success">Mulai</span>
            {formatTanggalJamWIB(t.access_start_at_date, t.access_start_at_time)}
          </p>
          <p>
            <span className="mr-1.5 inline-block font-semibold lg:mr-0 lg:w-12 text-danger">Selesai</span>
            {formatTanggalJamWIB(t.access_end_at_date, t.access_end_at_time)}
          </p>
        </div>
      ),
    },
    {
      key: "visibility",
      header: "Status",
      render: (t) => (
        <StatusSelect
          value={t.visibility || "hold"}
          onChange={(e) => handleVisibilityChange(t.id_tryout, e.target.value)}
          aria-label={`Status ${t.judul}`}
          disabled={updatingId === t.id_tryout}
          options={[{ value: "open", label: "Open", tone: "success" }, { value: "hold", label: "Hold", tone: "warning" }]}
        />
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (t) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Lihat soal" onClick={() => setSelectedTryoutForQuestions(t)}>
            <FiEye />
          </IconButton>
          <IconButton label="Edit tryout" onClick={() => setSelectedTryout(t)}>
            <FiEdit2 />
          </IconButton>
          <IconButton label="Hapus tryout" tone="danger" onClick={() => handleDelete(t.id_tryout)}>
            <FiTrash2 />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <AdminPage>
      <Header />
      <PageHero
        loading={isLoading}
        crumb="Konten"
        title="Tryout"
        meta={`${Number(totalData || 0).toLocaleString("id-ID")} tryout`}
        actions={
          <Button icon={<FiPlus />} onClick={() => setShowAddTryoutModal(true)}>
            Tambah Tryout
          </Button>
        }
      />
      <PageSheet>
        <Card fill>
          <Toolbar>
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClear={() => setSearchTerm("")}
              placeholder="Cari tryout..."
              aria-label="Cari tryout"
              className="w-full sm:w-80"
            />
          </Toolbar>
          <DataTable
            columns={columns}
            rows={tryoutData}
            rowKey={(t) => t.id_tryout}
            loading={isLoading}
            empty={{ title: "Belum ada tryout", description: searchTerm ? "Coba kata kunci lain." : "Klik Tambah Tryout untuk membuat." }}
            minWidth={1100}
            pagination={{
              page: currentPage,
              totalPages: totalPage,
              total: totalData,
              limit,
              limits: [10, 20, 50],
              unit: "tryout",
              onPageChange: handlePageChange,
              onLimitChange: (n) => setLimit(Number(n)),
            }}
          />
        </Card>
      </PageSheet>

      {showAddTryoutModal && (
        <ModalShell size="xl" onClose={() => setShowAddTryoutModal(false)}>
          <TambahTryoutModal onClose={() => setShowAddTryoutModal(false)} onRefresh={fetchTryoutData} />
        </ModalShell>
      )}

      {selectedTryoutForQuestions && (
        <LihatSoalModal tryout={selectedTryoutForQuestions} onClose={() => setSelectedTryoutForQuestions(null)} />
      )}

      {selectedTryout && (
        <EditTryoutModal data={selectedTryout} onClose={() => setSelectedTryout(null)} onRefresh={fetchTryoutData} />
      )}

      {kelasModalData && (
        <ModalShell size="lg" onClose={() => setKelasModalData(null)}>
          <FormHeader icon={<FiBookOpen size={22} />} eyebrow="Daftar akses kelas" title={kelasModalData.judul} />
          <SearchInput
            value={searchKelas}
            onChange={(e) => setSearchKelas(e.target.value)}
            onClear={() => setSearchKelas("")}
            placeholder="Cari nama kelas..."
            aria-label="Cari nama kelas"
            className="mb-4"
          />
          <div className="max-h-[50vh] overflow-y-auto">
            {isLoadingKelas ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-[58px] rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {listKelasTryout
                  .filter((kls) => kls.nama_kelas.toLowerCase().includes(searchKelas.toLowerCase()))
                  .map((kls, i) => (
                    <div key={i} className="flex flex-col rounded-xl border border-line bg-white px-4 py-3 transition-colors hover:border-accent">
                      <span className="text-[13px] font-bold text-fg">{kls.nama_kelas}</span>
                      <span className="text-[11px] font-medium text-fg-subtle">{kls.nama_batch}</span>
                    </div>
                  ))}
              </div>
            )}
            {!isLoadingKelas && listKelasTryout.length === 0 && (
              <EmptyState title="Belum ada kelas" description="Belum ada kelas yang didaftarkan untuk tryout ini." />
            )}
          </div>
        </ModalShell>
      )}
    </AdminPage>
  );
};

export default TryoutPage;
