import React, { useCallback, useEffect, useState } from "react";
import { FiRepeat, FiEye, FiRefreshCw, FiCalendar, FiClock, FiMessageSquare } from "react-icons/fi";
import { Navigate } from "react-router-dom";

import {
  AdminPage, PageHero, PageSheet, Card, Toolbar, Tabs, FilterSelect, Input, Button, IconButton, DataTable, Badge, Alert, Modal,
  Skeleton, SkeletonText,
} from "../../../components/ui";
import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";

const STATUSES = ["PENDING", "DITERIMA", "DITOLAK", "DIBATALKAN", "KADALUARSA"];
const ACTIONS = ["DIAJUKAN", ...STATUSES.filter((item) => item !== "PENDING")];

// Warna = makna: menunggu kuning, berhasil hijau, ditolak merah, selesai tanpa hasil abu.
const TONE = {
  PENDING: "warning",
  DIAJUKAN: "info",
  DITERIMA: "success",
  DITOLAK: "danger",
  DIBATALKAN: "neutral",
  KADALUARSA: "neutral",
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
};

const getErrorMessage = (error, fallback) => error.response?.data?.message || fallback;

const StatusBadge = ({ status }) => <Badge tone={TONE[status] || "neutral"}>{status || "-"}</Badge>;

const MentorNames = ({ request }) => (
  <div className="min-w-[155px] space-y-0.5 text-xs text-fg">
    <p className="truncate"><span className="font-semibold text-fg-subtle">Pengaju:</span> {request.mentor_pengaju?.nama || "-"}</p>
    <p className="truncate"><span className="font-semibold text-fg-subtle">Tujuan:</span> {request.mentor_tujuan?.nama || "-"}</p>
  </div>
);

const GroupCell = ({ group }) => (
  <span className="tabular-nums">
    {group?.tanggal || "-"} · {group?.waktu_mulai || "-"} <span className="text-fg-subtle">({group?.total_jadwal ?? 0})</span>
  </span>
);

const initials = (name = "") =>
  name.replace(/^(apt|dr|drs)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

const formatTanggal = (v) => {
  const d = v ? new Date(`${v}T00:00:00`) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : v || "-";
};

const targetName = (j) => j.nama_kelas || j.nama_kelompok || j.nama_booster_kelompok || j.nama_booster || "-";

// Kartu satu sisi pertukaran: mentor + waktu grup + daftar kelas (6 dulu, sisanya bisa dibuka).
const SideCard = ({ role, mentor, group, highlight }) => {
  const [open, setOpen] = useState(false);
  const jadwal = Array.isArray(group?.jadwal) ? group.jadwal : [];
  const shown = open ? jadwal : jadwal.slice(0, 6);
  return (
    <section className={`flex min-w-0 flex-col rounded-2xl border p-4 ${highlight ? "border-accent/50 bg-accent-50/60" : "border-line bg-white"}`}>
      <p className="text-[11px] font-bold uppercase tracking-[.14em] text-fg-subtle">{role}</p>
      <div className="mt-2 flex items-center gap-3">
        <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-dark text-sm font-extrabold text-[#f3dada]">
          {initials(mentor?.nama)}
        </span>
        <p className="min-w-0 font-bold leading-tight text-fg">{mentor?.nama || "-"}</p>
      </div>
      {group?.tanggal ? (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] tabular-nums text-fg-muted">
          <span className="inline-flex items-center gap-1.5"><FiCalendar />{formatTanggal(group.tanggal)}</span>
          <span className="inline-flex items-center gap-1.5"><FiClock />{group.waktu_mulai || "-"}–{group.waktu_selesai || "-"}</span>
        </div>
      ) : (
        <p className="mt-3 text-[13px] text-fg-subtle">Tanpa grup balasan</p>
      )}
      <p className="mb-2 mt-4 text-xs font-semibold text-fg-muted">{group?.total_jadwal ?? jadwal.length} jadwal</p>
      {jadwal.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {shown.map((j) => (
            <span key={j.id_jadwal} title={j.topik || undefined} className="rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium text-fg">
              {targetName(j)}
            </span>
          ))}
          {jadwal.length > 6 && (
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="rounded-full px-2.5 py-1 text-xs font-semibold text-accent-dark hover:bg-accent-50">
              {open ? "Sembunyikan" : `+${jadwal.length - 6} lainnya`}
            </button>
          )}
        </div>
      ) : (
        <p className="text-xs text-fg-subtle">Tidak ada rincian jadwal.</p>
      )}
    </section>
  );
};

const Note = ({ title, text }) => (
  <div className="rounded-2xl bg-surface p-4">
    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.14em] text-fg-subtle"><FiMessageSquare />{title}</p>
    <p className={`mt-1.5 whitespace-pre-wrap text-sm ${text ? "text-fg" : "text-fg-subtle"}`}>{text || "Tidak ada"}</p>
  </div>
);

const DOT = { warning: "bg-warning", info: "bg-info", success: "bg-success", danger: "bg-danger", neutral: "bg-fg-subtle" };

const DetailModal = ({ detail, loading, error, onClose }) => (
  <Modal
    icon={<FiRepeat />}
    eyebrow="Tukar jadwal"
    open
    onClose={onClose}
    size="xl"
    title={detail ? `Request #${detail.id_request}` : "Detail Tukar Jadwal"}
    description={detail ? `Diajukan ${formatDateTime(detail.created_at)}` : undefined}
    footer={<Button variant="secondary" onClick={onClose}>Tutup</Button>}
  >
    {loading && (
      <div className="space-y-4" aria-busy="true" aria-label="Memuat detail">
        <Skeleton className="h-12" />
        <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-44" /><Skeleton className="h-44" /></div>
        <SkeletonText lines={4} />
      </div>
    )}
    {!loading && error && <Alert tone="danger" title={error} />}
    {!loading && detail && (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-fg-muted">Status</span>
            <StatusBadge status={detail.status} />
          </div>
          <span className="text-xs text-fg-muted">
            {detail.responded_at ? `Direspons ${formatDateTime(detail.responded_at)}` : "Belum direspons"}
          </span>
        </div>

        <div className="relative grid gap-3 md:grid-cols-2 md:gap-5">
          <SideCard role="Pengaju · grup asal" mentor={detail.mentor_pengaju} group={detail.grup_asal} />
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 z-10 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 rotate-90 place-items-center rounded-full border-4 border-white bg-accent text-ink shadow md:rotate-0"
          >
            <FiRepeat />
          </span>
          <SideCard role="Tujuan · grup tujuan" mentor={detail.mentor_tujuan} group={detail.grup_tujuan} highlight />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Note title="Alasan pengajuan" text={detail.alasan} />
          <Note title="Catatan respons" text={detail.catatan_respon} />
        </div>

        <section>
          <h3 className="mb-3 text-sm font-bold text-fg">Riwayat aktivitas</h3>
          {Array.isArray(detail.log) && detail.log.length > 0 ? (
            <ol className="relative space-y-4 border-l-2 border-line pl-5">
              {detail.log.map((entry) => (
                <li key={entry.id_log} className="relative">
                  <span aria-hidden="true" className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white ${DOT[TONE[entry.aksi]] || DOT.neutral}`} />
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={entry.aksi} />
                    <span className="text-sm font-semibold text-fg">{entry.pelaku?.nama || "Sistem"}</span>
                    <span className="text-xs tabular-nums text-fg-subtle">{formatDateTime(entry.created_at)}</span>
                  </div>
                  <p className="mt-1 text-xs text-fg-muted">
                    {entry.status_lama || "-"} → {entry.status_baru || "-"}
                    {entry.keterangan && <span className="text-fg"> · {entry.keterangan}</span>}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-2xl bg-surface p-4 text-sm text-fg-muted">Belum ada riwayat aktivitas.</p>
          )}
        </section>
      </div>
    )}
  </Modal>
);

const PertukaranJadwalAdmin = () => {
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();
  const isAdmin = user?.role === "admin";

  const [activeTab, setActiveTab] = useState("requests");
  const [filters, setFilters] = useState({});
  const [filterForm, setFilterForm] = useState({});
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [rows, setRows] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [mentorLoading, setMentorLoading] = useState(true);
  const [mentorError, setMentorError] = useState("");
  const [meta, setMeta] = useState({ total: 0, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    if (!isAdmin) return;

    const fetchMentors = async () => {
      setMentorLoading(true);
      setMentorError("");
      try {
        const response = await Api.get("/mentor?page=1&limit=999");
        const result = response.data;
        const mentorRows = Array.isArray(result)
          ? result
          : Array.isArray(result?.data)
          ? result.data
          : [];
        setMentors(mentorRows);
      } catch (requestError) {
        console.error("Gagal memuat daftar mentor:", requestError);
        setMentorError(
          getErrorMessage(requestError, "Gagal memuat daftar mentor.")
        );
      } finally {
        setMentorLoading(false);
      }
    };

    fetchMentors();
  }, [isAdmin]);

  const fetchRows = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
    });
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const endpoint =
      activeTab === "requests" ? "/jadwal/tukar" : "/jadwal/tukar/log";

    try {
      const response = await Api.get(`${endpoint}?${params.toString()}`);
      const result = response.data;
      setRows(Array.isArray(result?.data) ? result.data : []);
      setMeta({
        total: Number(result?.meta?.total) || 0,
        total_pages: Math.max(Number(result?.meta?.total_pages) || 1, 1),
      });
    } catch (requestError) {
      console.error("Gagal memuat data tukar jadwal:", requestError);
      setRows([]);
      setMeta({ total: 0, total_pages: 1 });
      setError(
        getErrorMessage(requestError, "Gagal memuat data tukar jadwal.")
      );
    } finally {
      setLoading(false);
    }
  }, [activeTab, filters, isAdmin, page, perPage]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const openDetail = async (id) => {
    setSelectedId(id);
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const response = await Api.get(`/jadwal/tukar/${id}`);
      setDetail(response.data?.data || null);
    } catch (requestError) {
      console.error("Gagal memuat detail tukar jadwal:", requestError);
      setDetailError(
        getErrorMessage(requestError, "Gagal memuat detail tukar jadwal.")
      );
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    const nextFilters = {};
    if (activeTab === "requests") {
      if (filterForm.status) nextFilters.status = filterForm.status;
      if (filterForm.id_mentor?.trim()) {
        nextFilters.id_mentor = filterForm.id_mentor.trim();
      }
    } else {
      ["id_request", "id_mentor", "aksi", "start_date", "end_date"].forEach(
        (key) => {
          if (filterForm[key]) nextFilters[key] = filterForm[key];
        }
      );
    }

    const timeoutId = setTimeout(() => {
      setPage(1);
      setFilters(nextFilters);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [activeTab, filterForm]);

  const changeTab = (nextTab) => {
    setActiveTab(nextTab);
    setFilters({});
    setFilterForm({});
    setPage(1);
  };

  if (!isAdmin) {
    const destination =
      user?.role === "mentor"
        ? "/mentor-home"
        : user?.role === "peserta"
        ? "/home"
        : "/login";
    return <Navigate to={destination} replace />;
  }

  const totalPages = Math.max(Number(meta.total_pages) || 1, 1);
  const isRequests = activeTab === "requests";
  const setField = (key) => (event) => setFilterForm({ ...filterForm, [key]: event.target.value });
  const hasFilter = Object.values(filterForm).some(Boolean);

  const mentorFilter = (
    <FilterSelect label="Mentor" value={filterForm.id_mentor || ""} onChange={setField("id_mentor")} searchable className="w-full sm:w-auto sm:max-w-[13rem]">
      <option value="">{mentorLoading ? "Memuat mentor…" : mentorError ? "Gagal memuat mentor" : "Semua"}</option>
      {mentors.map((mentor) => {
        const mentorId = mentor.id_mentor ?? mentor.id_user;
        if (mentorId == null) return null;
        return (
          <option key={mentorId} value={mentorId}>
            {mentor.nama || mentor.nama_mentor || `Mentor #${mentorId}`}
          </option>
        );
      })}
    </FilterSelect>
  );

  const detailButton = (id) => (
    <IconButton label={`Lihat request #${id}`} onClick={() => openDetail(id)}>
      <FiEye />
    </IconButton>
  );

  const requestColumns = [
    { key: "id_request", header: "Request", nowrap: true, className: "font-semibold tabular-nums", render: (r) => `#${r.id_request}` },
    { key: "status", header: "Status", primary: true, render: (r) => <StatusBadge status={r.status} /> },
    { key: "mentor", header: "Mentor", render: (r) => <MentorNames request={r} /> },
    { key: "asal", header: "Jadwal asal", nowrap: true, render: (r) => <GroupCell group={r.grup_asal} /> },
    { key: "tujuan", header: "Jadwal tujuan", nowrap: true, render: (r) => <GroupCell group={r.grup_tujuan} /> },
    { key: "created_at", header: "Dibuat", nowrap: true, muted: true, className: "tabular-nums", render: (r) => formatDateTime(r.created_at) },
    { key: "aksi", header: "Aksi", align: "right", render: (r) => detailButton(r.id_request) },
  ];

  const logColumns = [
    { key: "created_at", header: "Waktu", nowrap: true, muted: true, className: "tabular-nums", render: (e) => formatDateTime(e.created_at) },
    { key: "id_request", header: "Request", nowrap: true, className: "font-semibold tabular-nums", render: (e) => `#${e.id_request}` },
    {
      key: "aksi_log",
      header: "Aksi",
      primary: true,
      render: (e) => (
        <div>
          <StatusBadge status={e.aksi} />
          <div className="mt-0.5 text-[11px] text-fg-subtle">{e.status_lama || "-"} → {e.status_baru || "-"}</div>
        </div>
      ),
    },
    { key: "mentor", header: "Mentor", render: (e) => <MentorNames request={e} /> },
    { key: "pelaku", header: "Pelaku", render: (e) => e.pelaku?.nama || "Sistem" },
    { key: "keterangan", header: "Keterangan", render: (e) => <div className="line-clamp-2 max-w-xs text-fg-muted">{e.keterangan || "-"}</div> },
    { key: "aksi", header: "Detail", align: "right", render: (e) => detailButton(e.id_request) },
  ];

  return (
    <AdminPage>
      <Header />
      <PageHero
        loading={loading}
        crumb="Jadwal & Kehadiran"
        title="Tukar Jadwal"
        meta={`${Number(meta.total).toLocaleString("id-ID")} ${isRequests ? "permintaan" : "aktivitas"} · pertukaran jadwal antar mentor`}
      />
      <PageSheet>
        <Card fill>
          <Tabs
            value={activeTab}
            onChange={changeTab}
            tabs={[
              { value: "requests", label: "Permintaan" },
              { value: "logs", label: "Riwayat" },
            ]}
          />
          <Toolbar
            actions={
              <>
                {hasFilter && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setFilterForm({});
                      setFilters({});
                      setPage(1);
                    }}
                  >
                    Reset filter
                  </Button>
                )}
                <IconButton size="md" label="Muat ulang" onClick={fetchRows} disabled={loading}>
                  <FiRefreshCw />
                </IconButton>
              </>
            }
          >
            {isRequests ? (
              <>
                <FilterSelect label="Status" value={filterForm.status || ""} onChange={setField("status")} className="w-full sm:w-auto">
                  <option value="">Semua</option>
                  {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                </FilterSelect>
                {mentorFilter}
              </>
            ) : (
              <>
                <Input type="number" min="1" value={filterForm.id_request || ""} onChange={setField("id_request")} placeholder="ID request" aria-label="ID request" className="w-full sm:w-28" />
                {mentorFilter}
                <FilterSelect label="Aksi" value={filterForm.aksi || ""} onChange={setField("aksi")} className="w-full sm:w-auto">
                  <option value="">Semua</option>
                  {ACTIONS.map((action) => <option key={action} value={action}>{action}</option>)}
                </FilterSelect>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <Input type="date" value={filterForm.start_date || ""} onChange={setField("start_date")} aria-label="Dari tanggal" className="min-w-0 flex-1 sm:w-[9.5rem] sm:flex-none" />
                  <span className="text-xs text-fg-subtle">s/d</span>
                  <Input type="date" value={filterForm.end_date || ""} onChange={setField("end_date")} aria-label="Sampai tanggal" className="min-w-0 flex-1 sm:w-[9.5rem] sm:flex-none" />
                </div>
              </>
            )}
          </Toolbar>

          <DataTable
            key={activeTab}
            columns={isRequests ? requestColumns : logColumns}
            rows={rows}
            rowKey={(r) => (isRequests ? r.id_request : r.id_log)}
            loading={loading}
            error={error}
            empty={
              hasFilter
                ? { title: "Tidak ada data yang sesuai", description: "Coba ubah atau reset filter." }
                : isRequests
                ? { title: "Tidak ada permintaan tukar jadwal", description: "Permintaan dari mentor akan muncul di sini." }
                : { title: "Belum ada riwayat aksi", description: "Aktivitas pertukaran jadwal akan tercatat di sini." }
            }
            minWidth={960}
            pagination={{
              page,
              totalPages,
              total: meta.total,
              limit: perPage,
              onPageChange: setPage,
              onLimitChange: (size) => {
                setPerPage(size);
                setPage(1);
              },
              limits: [10, 20, 50, 100],
              unit: isRequests ? "request" : "log",
            }}
          />
        </Card>
      </PageSheet>

      {selectedId !== null && (
        <DetailModal
          detail={detail}
          loading={detailLoading}
          error={detailError}
          onClose={() => {
            setSelectedId(null);
            setDetail(null);
            setDetailError("");
          }}
        />
      )}
    </AdminPage>
  );
};

export default PertukaranJadwalAdmin;
