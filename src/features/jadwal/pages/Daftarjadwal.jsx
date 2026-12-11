import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import debounce from "lodash/debounce";
import { AiOutlinePlus, AiOutlineSwap } from "react-icons/ai";
import { BsTrash3 } from "react-icons/bs";
import { LuCalendarClock, LuChevronRight, LuLayers, LuPaperclip, LuPencil } from "react-icons/lu";
import { MdOutlineHistory } from "react-icons/md";
import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, FilterSelect, SegmentedControl, Input, Switch, Button, IconButton,
  DataTable, Badge, toast,
} from "../../../components/ui";

import Header from "../../../components/layout/Header.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import Api from "../../../services/Api.jsx";

import TambahJadwalForm from "../components/TambahJadwalForm.jsx";
import EditJadwalV2Form from "../components/EditJadwalV2Form.jsx";
import RescheduleJadwalModal from "../components/RescheduleJadwalModal.jsx";
import ImportHistoryModal from "../components/ImportHistoryModal.jsx";
import SwitchMentorModal from "../components/SwitchMentorModal.jsx";
import GroupKelasModal from "../components/GroupKelasModal.jsx";
import EditGroupJadwalModal from "../components/EditGroupJadwalModal.jsx";
import RescheduleGroupJadwalModal from "../components/RescheduleGroupJadwalModal.jsx";
import SwitchMentorGroupModal from "../components/SwitchMentorGroupModal.jsx";
import LampiranMateriModal from "../components/LampiranMateriModal.jsx";
import { getTargetLabel, getTargetName } from "../jadwalTarget.js";

// ========================================================================
// CONSTANT
// ========================================================================

const INITIAL_PER_PAGE = 50;
const SEARCH_DEBOUNCE = 500;

// ========================================================================
// DATE HELPER
// ========================================================================

const getCurrentMonth = () => {
  const today = new Date();

  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    "0",
  )}`;
};

const getMonthDateRange = (monthValue) => {
  if (!monthValue) {
    return {
      startDate: "",
      endDate: "",
    };
  }

  const [year, month] = monthValue.split("-").map(Number);

  if (!year || !month) {
    return {
      startDate: "",
      endDate: "",
    };
  }

  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  const formatDate = (date) => {
    const dateYear = date.getFullYear();
    const dateMonth = String(date.getMonth() + 1).padStart(2, "0");
    const dateDay = String(date.getDate()).padStart(2, "0");

    return `${dateYear}-${dateMonth}-${dateDay}`;
  };

  return {
    startDate: formatDate(firstDay),
    endDate: formatDate(lastDay),
  };
};

// ========================================================================
// MAIN COMPONENT
// ========================================================================

const DaftarJadwal = () => {
  // ========================================================================
  // STATE - FILTER
  // ========================================================================

  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterDestinationId, setFilterDestinationId] = useState("");

  const [periodMode, setPeriodMode] = useState("month");
  const [filterMonth, setFilterMonth] = useState(getCurrentMonth());
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  // Urutan default: jadwal yang belum selesai tampil lebih dulu (terdekat),
  // lalu yang sudah selesai (terbaru). Tidak ada data yang disembunyikan.
  const [sortUpcoming, setSortUpcoming] = useState(true);
  const sortUpcomingRef = useRef(sortUpcoming);
  sortUpcomingRef.current = sortUpcoming;

  // ========================================================================
  // STATE - DATA
  // ========================================================================

  const [jadwalData, setJadwalData] = useState([]);
  const [kelasOptions, setKelasOptions] = useState([]);
  const [kelompokOptions, setKelompokOptions] = useState([]);
  const [boosterOptions, setBoosterOptions] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================================================
  // STATE - PAGINATION
  // ========================================================================

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [perPage, setPerPage] = useState(INITIAL_PER_PAGE);

  // ========================================================================
  // STATE - MODAL
  // ========================================================================

  const [showTambahModal, setShowTambahModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showImportHistoryModal, setShowImportHistoryModal] = useState(false);
  const [showSwitchMentorModal, setShowSwitchMentorModal] = useState(false);

  const [selectedSwitchJadwal, setSelectedSwitchJadwal] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedData, setSelectedData] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Aksi group (v2) - berlaku untuk semua jadwal dalam 1 group
  const [groupAction, setGroupAction] = useState(null); // "edit" | "reschedule" | "switch" | "lampiran"
  const [actionGroup, setActionGroup] = useState(null);

  // ========================================================================
  // ACTIVE DATE RANGE
  // ========================================================================

  const activeDateRange = useMemo(() => {
    if (periodMode === "month") {
      return getMonthDateRange(filterMonth);
    }

    return {
      startDate: filterStartDate,
      endDate: filterEndDate,
    };
  }, [periodMode, filterMonth, filterStartDate, filterEndDate]);

  // ========================================================================
  // FETCH JADWAL
  // ========================================================================

  const fetchJadwalData = useCallback(
    async (
      page = 1,
      search = "",
      meetingType = "",
      destinationId = "",
      currentPerPage = INITIAL_PER_PAGE,
      startDate = "",
      endDate = "",
    ) => {
      setIsLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        params.set("page", page);
        params.set("per_page", currentPerPage);

        const trimmedSearch = search.trim();

        if (trimmedSearch) {
          params.set("search", trimmedSearch);
        }

        if (meetingType) {
          params.set("type_pertemuan", meetingType);
        }

        // Nilai "b:<id_booster>" = filter booster (termasuk kelompok booster-nya)
        if (String(destinationId).startsWith("b:")) {
          params.set("id_booster", String(destinationId).slice(2));
        } else if (destinationId && meetingType === "ONLINE") {
          params.set("id_paketkelas", destinationId);
        } else if (destinationId && meetingType === "OFFLINE") {
          params.set("id_kelompok", destinationId);
        }

        if (startDate) {
          params.set("start_date", startDate);
        }

        if (endDate) {
          params.set("end_date", endDate);
        }

        params.set("upcoming", sortUpcomingRef.current ? "1" : "0");

        // Data jadwal sudah di-group per mentor + tipe + tanggal + jam
        const response = await Api.get(`/jadwal/v2/group?${params.toString()}`);

        const result = response?.data;

        const data = Array.isArray(result?.data) ? result.data : [];

        const meta = result?.meta || {};

        // ================================================================
        // UPDATE DATA
        // ================================================================

        setJadwalData(data);

        // ================================================================
        // UPDATE PAGINATION
        // Backend menggunakan "total_pages"
        // ================================================================

        setCurrentPage(Number(meta.page) || page);
        setTotalData(Number(meta.total) || 0);
        setTotalPage(Math.max(Number(meta.total_pages) || 1, 1));
      } catch (error) {
        console.error("Gagal mengambil data jadwal:", error);

        setJadwalData([]);
        setTotalData(0);
        setTotalPage(1);

        setError("Gagal memuat data jadwal.");
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // ========================================================================
  // FETCH KELAS
  // ========================================================================

  const fetchFilterOptions = useCallback(async () => {
    const [kelasResult, kelompokResult, boosterResult] = await Promise.allSettled([
      Api.get("/paket-kelas?limit=999"),
      Api.get("/kelompok/all"),
      Api.get("/booster/all"),
    ]);

    if (boosterResult.status === "fulfilled") {
      setBoosterOptions(boosterResult.value?.data?.data || []);
    } else {
      console.error("Gagal mengambil data booster:", boosterResult.reason);
    }

    if (kelasResult.status === "fulfilled") {
      const result = kelasResult.value?.data;
      setKelasOptions(Array.isArray(result?.data) ? result.data : []);
    } else {
      console.error("Gagal mengambil data kelas:", kelasResult.reason);
    }

    if (kelompokResult.status === "fulfilled") {
      const payload = kelompokResult.value?.data;
      const rows = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.data?.data)
            ? payload.data.data
            : [];
      setKelompokOptions(rows);
    } else {
      console.error("Gagal mengambil data kelompok:", kelompokResult.reason);
      toast.error("Gagal memuat daftar kelompok.");
    }
  }, []);

  // ========================================================================
  // DEBOUNCED FILTER FETCH
  // ========================================================================

  const debouncedFetch = useMemo(
    () =>
      debounce(
        (
          nextSearch,
          nextType,
          nextDestinationId,
          nextPerPage,
          nextStartDate,
          nextEndDate,
        ) => {
          fetchJadwalData(
            1,
            nextSearch,
            nextType,
            nextDestinationId,
            nextPerPage,
            nextStartDate,
            nextEndDate,
          );
        },
        SEARCH_DEBOUNCE,
      ),
    [fetchJadwalData],
  );

  // ========================================================================
  // INITIAL LOAD - CLASS AND GROUP FILTERS
  // ========================================================================

  useEffect(() => {
    fetchFilterOptions();
  }, [fetchFilterOptions]);

  // ========================================================================
  // FILTER CHANGE
  // ========================================================================

  useEffect(() => {
    setCurrentPage(1);

    debouncedFetch(
      searchTerm,
      filterType,
      filterDestinationId,
      perPage,
      activeDateRange.startDate,
      activeDateRange.endDate,
    );

    return () => {
      debouncedFetch.cancel();
    };
  }, [
    searchTerm,
    filterType,
    filterDestinationId,
    filterMonth,
    perPage,
    sortUpcoming,
    activeDateRange.startDate,
    activeDateRange.endDate,
    debouncedFetch,
  ]);

  // ========================================================================
  // PAGINATION
  // ========================================================================

  const handlePageChange = (newPage) => {
    if (isLoading) return;

    if (newPage < 1 || newPage > totalPage) return;

    setCurrentPage(newPage);

    fetchJadwalData(
      newPage,
      searchTerm,
      filterType,
      filterDestinationId,
      perPage,
      activeDateRange.startDate,
      activeDateRange.endDate,
    );
  };

  // ========================================================================
  // REFRESH CURRENT PAGE
  // ========================================================================

  const handleRefreshFetch = useCallback(() => {
    fetchJadwalData(
      currentPage,
      searchTerm,
      filterType,
      filterDestinationId,
      perPage,
      activeDateRange.startDate,
      activeDateRange.endDate,
    );
  }, [
    fetchJadwalData,
    currentPage,
    searchTerm,
    filterType,
    filterDestinationId,
    perPage,
    activeDateRange.startDate,
    activeDateRange.endDate,
  ]);

  // ========================================================================
  // FILTER HANDLER
  // ========================================================================

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  const handleFilterTypeChange = (event) => {
    setFilterType(event.target.value);
    setFilterDestinationId("");
  };

  const handleFilterDestinationChange = (event) => {
    setFilterDestinationId(event.target.value);
  };

  const handlePeriodModeChange = (event) => {
    const mode = event.target.value;

    setPeriodMode(mode);

    if (mode === "month") {
      setFilterStartDate("");
      setFilterEndDate("");

      if (!filterMonth) {
        setFilterMonth(getCurrentMonth());
      }
    }

    if (mode === "range") {
      setFilterMonth("");
    }
  };

  const handleMonthChange = (event) => {
    setFilterMonth(event.target.value);
  };

  const handleStartDateChange = (event) => {
    const startDate = event.target.value;

    setFilterStartDate(startDate);

    if (filterEndDate && startDate > filterEndDate) {
      setFilterEndDate("");
    }
  };

  const handleEndDateChange = (event) => {
    const endDate = event.target.value;

    if (filterStartDate && endDate < filterStartDate) {
      toast.warning("Tanggal akhir tidak boleh lebih kecil dari tanggal awal.");
      return;
    }

    setFilterEndDate(endDate);
  };

  // ========================================================================
  // RESET FILTER
  // ========================================================================

  const handleResetFilter = () => {
    setSearchTerm("");
    setFilterType("");
    setFilterDestinationId("");
    setPeriodMode("month");
    setFilterMonth(getCurrentMonth());
    setFilterStartDate("");
    setFilterEndDate("");
    setSortUpcoming(true);
    setCurrentPage(1);
  };

  // ========================================================================
  // ACTION HANDLER
  // ========================================================================

  const handleEditClick = (jadwal) => {
    setSelectedGroup(null);
    setSelectedId(jadwal.id_jadwal);
    setSelectedData(jadwal);
    setShowEditModal(true);
  };

  const handleRescheduleClick = (jadwal) => {
    setSelectedGroup(null);
    setSelectedId(jadwal.id_jadwal);
    setSelectedData(jadwal);
    setShowRescheduleModal(true);
  };

  const handleOpenSwitchMentor = (jadwal) => {
    setSelectedGroup(null);
    setSelectedSwitchJadwal(jadwal);
    setShowSwitchMentorModal(true);
  };

  const handleImportHistoryClick = () => {
    setShowImportHistoryModal(true);
  };

  const handleTambahClick = () => {
    setShowTambahModal(true);
  };

  // ========================================================================
  // DELETE HANDLER
  // ========================================================================

  const handleDelete = (id) => {
    ConfirmToast("Yakin ingin menghapus jadwal ini?", async () => {
      try {
        await Api.delete(`/jadwal/${id}`);

        toast.success("Jadwal berhasil dihapus.");
        setSelectedGroup(null);

        await fetchJadwalData(
          currentPage,
          searchTerm,
          filterType,
          filterDestinationId,
          perPage,
          activeDateRange.startDate,
          activeDateRange.endDate,
        );
      } catch (error) {
        console.error("Gagal menghapus jadwal:", error);

        toast.error("Gagal menghapus jadwal.");
      }
    });
  };

  // ========================================================================
  // AKSI GROUP (v2) - DITERAPKAN KE SEMUA JADWAL DALAM GROUP
  // ========================================================================

  const openGroupAction = (action, group) => {
    setActionGroup(group);
    setGroupAction(action);
  };

  const closeGroupAction = () => {
    setGroupAction(null);
    setActionGroup(null);
  };

  const handleDeleteGroup = (group) => {
    const total = group.count ?? group.classes?.length ?? 1;
    const message =
      total > 1
        ? `Yakin ingin menghapus ${total} jadwal dalam group ini?`
        : "Yakin ingin menghapus jadwal ini?";

    ConfirmToast(message, async () => {
      try {
        const response = await Api.delete(
          `/jadwal/v2/group/${group.id_jadwal}`,
        );

        toast.success(response?.data?.message || "Jadwal berhasil dihapus.");

        handleRefreshFetch();
      } catch (error) {
        console.error("Gagal menghapus group jadwal:", error);

        toast.error(
          error?.response?.data?.message || "Gagal menghapus jadwal.",
        );
      }
    });
  };

  // ========================================================================
  // FORMAT DATE
  // ========================================================================

  const formatDate = (dateString) => {
    if (!dateString) return "-";

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    return date.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  };

  // ========================================================================
  // FORMAT TIME
  // ========================================================================

  const formatTime = (timeString) => {
    if (!timeString) return "-";

    return String(timeString).substring(0, 5);
  };

  // ========================================================================
  // PERIOD LABEL
  // ========================================================================

  const getPeriodLabel = () => {
    if (!filterMonth) {
      return "Semua periode";
    }

    const [year, month] = filterMonth.split("-").map(Number);

    if (!year || !month) {
      return "Periode bulan";
    }

    return new Date(year, month - 1, 1).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    });
  };

  const hasFilter = Boolean(
    searchTerm.trim() ||
      filterType ||
      filterDestinationId ||
      filterMonth !== getCurrentMonth() ||
      filterStartDate ||
      filterEndDate ||
      !sortUpcoming ||
      periodMode !== "month",
  );

  const rowActions = (jadwal) => {
    const targets = Array.isArray(jadwal.classes) ? jadwal.classes : [];
    const jumlahTarget = jadwal.count ?? targets.length;
    const firstTarget = targets[0];
    const suffix = jumlahTarget > 1 ? ` (${jumlahTarget} ${getTargetLabel(targets).toLowerCase()})` : "";
    return [
      {
        label: "Edit jadwal",
        icon: <LuPencil />,
        // 1 kelas/kelompok: edit satuan (bisa ganti tipe & target). >1: edit group.
        onClick: () =>
          jumlahTarget === 1 && firstTarget
            ? handleEditClick({ ...jadwal, ...firstTarget, classes: undefined })
            : openGroupAction("edit", jadwal),
      },
      { label: "Switch mentor", icon: <AiOutlineSwap />, onClick: () => openGroupAction("switch", jadwal) },
      { label: "Reschedule", icon: <LuCalendarClock />, onClick: () => openGroupAction("reschedule", jadwal) },
      { label: "Lampiran materi", icon: <LuPaperclip />, onClick: () => openGroupAction("lampiran", jadwal) },
      { label: "Hapus jadwal", icon: <BsTrash3 />, tone: "danger", onClick: () => handleDeleteGroup(jadwal) },
    ].map((action) => ({ ...action, label: action.label + suffix }));
  };

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => (currentPage - 1) * perPage + i + 1 },
    {
      key: "target",
      header: "Kelas / Kelompok",
      primary: true,
      nowrap: true,
      render: (jadwal) => {
        const targets = Array.isArray(jadwal.classes) ? jadwal.classes : [];
        const jumlahTarget = jadwal.count ?? targets.length;
        if (jumlahTarget === 1) return <span className="font-semibold">{getTargetName(targets[0])}</span>;
        return (
          <button
            type="button"
            onClick={() => setSelectedGroup(jadwal)}
            title={`Lihat daftar ${getTargetLabel(targets).toLowerCase()}`}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-accent/50 bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-ink transition hover:bg-accent/20 focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/25"
          >
            <LuLayers className="h-3.5 w-3.5" />
            {jumlahTarget} {getTargetLabel(targets)}
            <LuChevronRight className="h-3.5 w-3.5" />
          </button>
        );
      },
    },
    { key: "mentor", header: "Mentor", className: "min-w-[11rem]", render: (jadwal) => jadwal.nama_mentor || "-" },
    {
      key: "waktu",
      header: "Tanggal & Jam",
      nowrap: true,
      render: (jadwal) => (
        <div className="tabular-nums">
          <div>{formatDate(jadwal.tanggal_efektif || jadwal.tanggal)}</div>
          <div className="text-xs text-fg-subtle">
            {formatTime(jadwal.waktu_mulai_efektif || jadwal.waktu_mulai)} – {formatTime(jadwal.waktu_selesai_efektif || jadwal.waktu_selesai)}
          </div>
        </div>
      ),
    },
    {
      key: "tipe",
      header: "Tipe",
      render: (jadwal) => (
        <Badge tone={jadwal.type_pertemuan === "ONLINE" ? "info" : "neutral"}>
          {jadwal.type_pertemuan === "ONLINE" ? "ONLINE" : "OFFLINE"}
        </Badge>
      ),
    },
    { key: "topik", header: "Topik", render: (jadwal) => <div className="line-clamp-2 max-w-xs">{jadwal.topik || "-"}</div> },
    { key: "catatan", header: "Catatan", muted: true, render: (jadwal) => <div className="line-clamp-2 max-w-xs">{jadwal.catatan || "-"}</div> },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (jadwal) => (
        <div className="flex justify-end gap-1.5">
          {rowActions(jadwal).map((action) => (
            <IconButton key={action.label} label={action.label} tone={action.tone} onClick={action.onClick}>
              {action.icon}
            </IconButton>
          ))}
        </div>
      ),
    },
  ];

  const destinationFilter = filterType && (
    <FilterSelect
      label={filterType === "ONLINE" ? "Kelas" : "Kelompok"}
      value={filterDestinationId}
      onChange={handleFilterDestinationChange}
      searchable
      className="w-full sm:w-auto sm:max-w-[16rem]"
    >
      <option value="">Semua</option>
      {filterType === "ONLINE"
        ? kelasOptions.map((kelas) => (
            <option key={kelas.id_paketkelas} value={kelas.id_paketkelas}>
              {kelas.nama_kelas}
            </option>
          ))
        : kelompokOptions.map((kelompok) => (
            <option key={kelompok.id_kelompok} value={kelompok.id_kelompok}>
              {`${kelompok.nama_kelompok}${kelompok.nama_batch ? ` (${kelompok.nama_batch})` : ""}`}
            </option>
          ))}
      {boosterOptions.map((booster) => (
        <option key={`b-${booster.id_booster}`} value={`b:${booster.id_booster}`}>
          {`Booster · ${booster.nama_booster}${booster.nama_batch ? ` (${booster.nama_batch})` : ""}`}
        </option>
      ))}
    </FilterSelect>
  );

  return (
    <AdminPage>
      <Header />
      <PageHero
        loading={isLoading}
        crumb="Jadwal & Kehadiran"
        title="Jadwal"
        meta={`${Number(totalData).toLocaleString("id-ID")} jadwal · ${
          periodMode === "month"
            ? getPeriodLabel()
            : filterStartDate || filterEndDate
            ? `${formatDate(filterStartDate)} s/d ${formatDate(filterEndDate)}`
            : "Semua periode"
        }`}
        actions={
          <>
            <Button variant="secondary" icon={<MdOutlineHistory />} onClick={handleImportHistoryClick}>
              History import
            </Button>
            <Button icon={<AiOutlinePlus />} onClick={handleTambahClick}>
              Tambah Jadwal
            </Button>
          </>
        }
      />
      <PageSheet>
        <Card fill>
          <Toolbar
            actions={
              hasFilter && (
                <Button variant="ghost" onClick={handleResetFilter}>
                  Reset filter
                </Button>
              )
            }
          >
            <SearchInput
              value={searchTerm}
              onChange={handleSearchChange}
              onClear={() => setSearchTerm("")}
              placeholder="Cari kelas, kelompok, mentor, topik…"
              aria-label="Cari jadwal"
              className="w-full sm:w-72"
            />
            <SegmentedControl
              label="Tipe"
              value={filterType}
              onChange={(value) => handleFilterTypeChange({ target: { value } })}
              options={[
                { value: "", label: "Semua" },
                { value: "ONLINE", label: "Online" },
                { value: "OFFLINE", label: "Offline" },
              ]}
            />
            {destinationFilter}
            <SegmentedControl
              label="Periode"
              value={periodMode}
              onChange={(value) => handlePeriodModeChange({ target: { value } })}
              options={[
                { value: "month", label: "Bulan" },
                { value: "range", label: "Rentang" },
              ]}
            />
            {periodMode === "month" ? (
              <Input type="month" value={filterMonth} onChange={handleMonthChange} aria-label="Bulan" className="w-full sm:w-44" />
            ) : (
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <Input type="date" value={filterStartDate} onChange={handleStartDateChange} aria-label="Tanggal awal" className="min-w-0 flex-1 sm:w-[9.5rem] sm:flex-none" />
                <span className="text-xs text-fg-subtle">s/d</span>
                <Input
                  type="date"
                  value={filterEndDate}
                  min={filterStartDate || undefined}
                  onChange={handleEndDateChange}
                  aria-label="Tanggal akhir"
                  className="min-w-0 flex-1 sm:w-[9.5rem] sm:flex-none"
                />
              </div>
            )}
            <span title="Aktif: jadwal yang belum selesai tampil lebih dulu, lalu yang sudah selesai. Nonaktif: urut kronologis.">
              <Switch checked={sortUpcoming} onChange={setSortUpcoming} label="Upcoming" />
            </span>
          </Toolbar>

          <DataTable
            columns={columns}
            rows={jadwalData}
            rowKey={(jadwal) =>
              `${jadwal.id_mentor}-${jadwal.type_pertemuan}-${jadwal.tanggal_efektif || jadwal.tanggal}-${jadwal.waktu_mulai_efektif || jadwal.waktu_mulai}-${jadwal.waktu_selesai_efektif || jadwal.waktu_selesai}`
            }
            rowClassName={(jadwal) => (jadwal.is_selesai ? "opacity-60" : undefined)}
            loading={isLoading}
            error={error}
            empty={
              hasFilter
                ? { title: "Tidak ada jadwal yang sesuai", description: "Coba ubah kata kunci, periode, atau reset filter." }
                : { title: "Belum ada jadwal bulan ini", description: "Tambah jadwal baru atau pilih periode lain." }
            }
            minWidth={1100}
            pagination={{
              page: currentPage,
              totalPages: totalPage,
              total: totalData,
              limit: perPage,
              onPageChange: handlePageChange,
              onLimitChange: (newPerPage) => {
                setPerPage(newPerPage);
                setCurrentPage(1);
                fetchJadwalData(1, searchTerm, filterType, filterDestinationId, newPerPage, activeDateRange.startDate, activeDateRange.endDate);
              },
              limits: [10, 20, 50, 100],
              unit: "jadwal",
            }}
          />
        </Card>
      </PageSheet>

      {/* MODAL - DAFTAR KELAS / KELOMPOK DALAM GROUP */}
      {selectedGroup && (
        <GroupKelasModal
          group={selectedGroup}
          onClose={() => setSelectedGroup(null)}
          onEdit={handleEditClick}
          onReschedule={handleRescheduleClick}
          onSwitchMentor={handleOpenSwitchMentor}
          onDelete={handleDelete}
        />
      )}

      {/* MODAL - AKSI GROUP (v2) */}
      {groupAction === "lampiran" && actionGroup && (
        <LampiranMateriModal group={actionGroup} onClose={closeGroupAction} />
      )}

      {groupAction === "edit" && actionGroup && (
        <EditGroupJadwalModal
          setShowModal={closeGroupAction}
          fetchJadwal={handleRefreshFetch}
          group={actionGroup}
        />
      )}

      {groupAction === "reschedule" && actionGroup && (
        <RescheduleGroupJadwalModal
          setShowModal={closeGroupAction}
          fetchJadwal={handleRefreshFetch}
          group={actionGroup}
        />
      )}

      {groupAction === "switch" && actionGroup && (
        <SwitchMentorGroupModal
          setShowModal={closeGroupAction}
          fetchJadwal={handleRefreshFetch}
          group={actionGroup}
          startDate={activeDateRange.startDate}
          endDate={activeDateRange.endDate}
        />
      )}

      {/* MODAL - HISTORY IMPORT */}
      {showImportHistoryModal && (
        <ImportHistoryModal
          setShowModal={setShowImportHistoryModal}
          fetchJadwal={handleRefreshFetch}
          currentPage={currentPage}
          searchTerm={searchTerm}
          filterKelas={filterDestinationId}
          limit={perPage}
        />
      )}

      {/* MODAL - TAMBAH JADWAL */}
      {showTambahModal && (
        <TambahJadwalForm
          setShowModal={setShowTambahModal}
          fetchJadwal={handleRefreshFetch}
          currentPage={currentPage}
          searchTerm={searchTerm}
          filterKelas={filterDestinationId}
          limit={perPage}
        />
      )}

      {/* MODAL - EDIT JADWAL */}
      {showEditModal && selectedData && (
        <EditJadwalV2Form
          setShowModal={setShowEditModal}
          fetchJadwal={handleRefreshFetch}
          selectedId={selectedId}
          initialData={selectedData}
          currentPage={currentPage}
          searchTerm={searchTerm}
          filterKelas={filterDestinationId}
          limit={perPage}
        />
      )}

      {/* MODAL - RESCHEDULE */}
      {showRescheduleModal && selectedData && (
        <RescheduleJadwalModal
          setShowModal={setShowRescheduleModal}
          fetchJadwal={handleRefreshFetch}
          selectedId={selectedId}
          initialData={selectedData}
          currentPage={currentPage}
          searchTerm={searchTerm}
          filterKelas={filterDestinationId}
          limit={perPage}
        />
      )}

      {/* MODAL - SWITCH MENTOR */}
      {showSwitchMentorModal && selectedSwitchJadwal && (
        <SwitchMentorModal
          setShowModal={setShowSwitchMentorModal}
          fetchJadwal={handleRefreshFetch}
          selectedJadwal={selectedSwitchJadwal}
          currentPage={currentPage}
          searchTerm={searchTerm}
          filterKelas={filterDestinationId}
          limit={perPage}
        />
      )}
    </AdminPage>
  );
};

export default DaftarJadwal;
