import { useEffect, useState } from "react";
import { toast } from "../../../components/ui/Notify";

import Header from "../../../components/layout/Header.jsx";
import Api from "../../../services/Api.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import { R2LibraryUpload, formatGB } from "../components/VideoR2Panel.jsx";
import { FiCopy, FiPlay, FiTrash2, FiX } from "react-icons/fi";
import { AdminPage, PageHero, PageSheet, Card, Toolbar, SearchInput, IconButton, DataTable, Badge, Alert } from "../../../components/ui";

const namaFile = (key) => key.split("/").pop();

const DaftarVideoR2 = () => {
  const [videos, setVideos] = useState([]);
  const [quota, setQuota] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [preview, setPreview] = useState(null); // { key, url }

  const fetchData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [lib, q] = await Promise.all([Api.get("/video/library"), Api.get("/video/quota")]);
      setVideos(lib.data.data || []);
      setQuota(q.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal memuat daftar video CDN.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCopy = async (url_file) => {
    try {
      await navigator.clipboard.writeText(url_file);
      toast.success("URL disalin. Tempel ke kolom URL File materi.");
    } catch {
      toast.error("Gagal menyalin URL.");
    }
  };

  const handlePreview = async (key) => {
    try {
      const res = await Api.get("/video/library/play-url", { params: { key } });
      setPreview({ key, url: res.data.data.url });
    } catch (err) {
      toast.error(err.response?.data?.message || "Gagal mengambil URL video.");
    }
  };

  const handleDelete = (video) => {
    const dipakai = video.used_by.map((m) => m.judul).join(", ");
    const pesan = dipakai
      ? `Video ini masih dipakai materi: ${dipakai}. Jika dihapus, video di materi tersebut tidak bisa diputar. Tetap hapus?`
      : `Hapus video "${namaFile(video.key)}" dari CDN?`;
    ConfirmToast(pesan, async () => {
      try {
        await Api.delete("/video/library", { data: { key: video.key } });
        toast.success("Video dihapus dari CDN.");
        if (preview?.key === video.key) setPreview(null);
        fetchData();
      } catch (err) {
        toast.error(err.response?.data?.message || "Gagal menghapus video.");
      }
    });
  };

  const filtered = videos.filter((v) => v.key.toLowerCase().includes(searchTerm.toLowerCase()));

  const usedPct = quota?.quota_bytes ? Math.min(100, (quota.used_bytes / quota.quota_bytes) * 100) : 0;

  const columns = [
    { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => i + 1 },
    {
      key: "video",
      header: "Video",
      render: (v) => (
        <div className="min-w-0 max-w-[360px]">
          <p className="break-all font-semibold text-fg">{namaFile(v.key)}</p>
          <p className="break-all text-[11px] text-fg-subtle">{v.url_file}</p>
        </div>
      ),
    },
    { key: "size", header: "Ukuran", nowrap: true, render: (v) => <span className="font-mono text-[13px]">{formatGB(v.size_bytes)}</span> },
    { key: "uploaded", header: "Diupload", nowrap: true, muted: true, render: (v) => new Date(v.last_modified).toLocaleString("id-ID") },
    {
      key: "used",
      header: "Dipakai di Materi",
      render: (v) =>
        v.used_by.length === 0 ? (
          <Badge tone="neutral">Tidak dipakai</Badge>
        ) : (
          <div className="space-y-0.5">
            {v.used_by.map((m) => (
              <p key={`${m.jenis}-${m.id}`} className="text-xs text-fg">
                {m.judul} <span className="text-fg-subtle">({m.jenis === "private" ? "Private" : "Reguler"})</span>
              </p>
            ))}
          </div>
        ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (v) => (
        <div className="inline-flex gap-1.5">
          <IconButton label="Copy URL" onClick={() => handleCopy(v.url_file)}>
            <FiCopy />
          </IconButton>
          <IconButton label="Preview" onClick={() => handlePreview(v.key)}>
            <FiPlay />
          </IconButton>
          <IconButton label="Hapus" tone="danger" onClick={() => handleDelete(v)}>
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
        loading={isLoading && !quota}
        crumb="Konten"
        title="Video CDN"
        meta={
          quota ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className="relative inline-block h-1.5 w-28 overflow-hidden rounded-full bg-white/20">
                <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${usedPct}%` }} />
              </span>
              {formatGB(quota.used_bytes)} / {formatGB(quota.quota_bytes)} terpakai · sisa {formatGB(quota.remaining_bytes)}
            </span>
          ) : (
            `${videos.length} video`
          )
        }
        actions={<R2LibraryUpload onUploaded={fetchData} />}
      />
      <PageSheet>
        <Card fill>
          <Toolbar>
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClear={() => setSearchTerm("")}
              placeholder="Cari nama file video..."
              aria-label="Cari nama file video"
              className="w-full sm:w-80"
            />
          </Toolbar>
          {preview && (
            <div className="notify-pop border-b border-line bg-ink p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="truncate text-[13px] font-semibold text-white">
                  <span className="text-accent">Preview</span> · {namaFile(preview.key)}
                </span>
                <button type="button" onClick={() => setPreview(null)} className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white">
                  <FiX /> Tutup
                </button>
              </div>
              <video src={preview.url} controls autoPlay className="max-h-[50vh] w-full rounded-lg bg-black" />
            </div>
          )}
          {error && !isLoading ? (
            <div className="p-4">
              <Alert tone="danger" title={error} />
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={filtered}
              rowKey={(v) => v.key}
              loading={isLoading}
              empty={{ title: "Belum ada video di CDN", description: searchTerm ? "Coba kata kunci lain." : "Upload video lewat tombol di atas." }}
              minWidth={960}
            />
          )}
        </Card>
      </PageSheet>
    </AdminPage>
  );
};

export default DaftarVideoR2;
