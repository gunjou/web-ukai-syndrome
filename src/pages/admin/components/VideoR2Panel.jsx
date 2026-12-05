// VideoR2Panel.jsx — kelola sumber video materi (Google Drive / R2) untuk admin
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import Api from "../../../utils/Api";
import { ConfirmToast } from "../modal/ConfirmToast.jsx";

export const isR2 = (url) => typeof url === "string" && url.startsWith("r2://");

export const formatGB = (bytes) => `${(bytes / 1024 ** 3).toFixed(2)} GB`;

// Upload per potongan: Cloudflare membatasi tiap request 100 MB / 100 detik, jadi file dikirim
// per part_size lewat API, lalu R2 menggabungkannya jadi satu video. target = { jenis, id } atau {} (galeri).
const PART_RETRY = 3;

const sendPart = async (token, n, blob, signal, onPartProgress) => {
  for (let attempt = 1; ; attempt++) {
    const form = new FormData();
    form.append("upload_token", token);
    form.append("part_number", n);
    form.append("file", blob, "part");
    try {
      return await Api.post("/video/multipart/part", form, {
        timeout: 0,
        signal,
        onUploadProgress: (e) => onPartProgress(e.loaded),
      });
    } catch (err) {
      const status = err.response?.status;
      // Ulangi hanya untuk gangguan jaringan / server sementara.
      if (err.code === "ERR_CANCELED" || attempt >= PART_RETRY || (status && status < 500)) throw err;
      onPartProgress(0);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
};

export const uploadVideoChunked = async (file, target, { signal, onProgress }) => {
  const start = await Api.post("/video/multipart/start", { filename: file.name, size: file.size, ...target });
  const { upload_token: token, part_size: partSize, total_parts: total } = start.data.data;
  try {
    for (let n = 1; n <= total; n++) {
      const from = (n - 1) * partSize;
      const blob = file.slice(from, Math.min(from + partSize, file.size));
      await sendPart(token, n, blob, signal, (loaded) =>
        onProgress(Math.min(99, Math.round(((from + loaded) / file.size) * 100))),
      );
    }
    onProgress(100);
    return await Api.post("/video/multipart/complete", { upload_token: token }, { timeout: 0 });
  } catch (err) {
    Api.post("/video/multipart/abort", { upload_token: token }).catch(() => {}); // buang potongan di R2
    throw err;
  }
};

const errorMessage = (err) => {
  const status = err.response?.status;
  if (status === 507) return "Kuota penyimpanan R2 penuh / tidak cukup untuk file ini.";
  if (status === 413) return "Ukuran file terlalu besar.";
  if (status === 403) return "Anda tidak punya akses ke materi ini.";
  if (!err.response) return "Koneksi terputus saat upload. Silakan ulangi.";
  return err.response?.data?.message || "Upload gagal. Silakan ulangi.";
};

// Buka preview: R2 butuh presigned URL dari backend, Drive dibuka apa adanya.
export const openVideoPreview = async (jenis, id, urlFile) => {
  if (!isR2(urlFile)) return window.open(urlFile, "_blank", "noopener,noreferrer");
  const tab = window.open("", "_blank"); // buka dulu agar tidak diblokir popup blocker
  try {
    const res = await Api.get(`/video/${jenis}/${id}/play-url`);
    tab.location.href = res.data.data.url;
  } catch (err) {
    tab?.close();
    toast.error(err.response?.data?.message || "Gagal mengambil URL video.");
  }
};

// Upload ke galeri R2 (tanpa materi), dipakai saat Tambah Materi & menu Manajemen Video.
export const R2LibraryUpload = ({ onUploaded }) => {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const abortRef = useRef(null);
  const uploading = progress !== null;

  useEffect(() => () => abortRef.current?.abort(), []);

  const handleUpload = async () => {
    if (!file) return toast.error("Pilih file .mp4 terlebih dahulu.");
    abortRef.current = new AbortController();
    setProgress(0);
    try {
      const res = await uploadVideoChunked(file, {}, { signal: abortRef.current.signal, onProgress: setProgress });
      const data = res.data.data;
      toast.success(res.data.message);
      if (data.warning) toast.warning(data.warning, { autoClose: false });
      setFile(null);
      onUploaded?.(data.url_file);
    } catch (err) {
      if (err.code === "ERR_CANCELED") toast.info("Upload dibatalkan.");
      else toast.error(errorMessage(err));
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="border rounded-lg p-3 space-y-2 bg-gray-50">
      <span className="text-sm font-medium text-gray-700">Upload Video ke R2</span>
      <input
        type="file"
        accept="video/mp4,.mp4"
        disabled={uploading}
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="block w-full text-sm"
      />
      {file && <p className="text-xs text-gray-500">{file.name} — {formatGB(file.size)}</p>}
      {uploading ? (
        <div className="space-y-1">
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div className="bg-orange-500 h-3 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <div className="flex justify-between text-xs text-gray-600">
            <span>{progress < 100 ? `Mengupload ${progress}%` : "Memproses di server..."}</span>
            <button type="button" onClick={() => abortRef.current?.abort()} className="text-red-600 font-semibold">
              Batalkan
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleUpload}
          disabled={!file}
          className="px-3 py-1 rounded-md text-sm text-white bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400"
        >
          Upload ke R2
        </button>
      )}
    </div>
  );
};

// Pilih sumber video saat Tambah Materi: link Drive (wajib isi URL) atau upload R2 (URL terisi otomatis).
export const VideoSourceInput = ({ urlFile, onChange, inputClassName }) => {
  const [sumber, setSumber] = useState(isR2(urlFile) ? "r2" : "drive");
  const pilih = (s) => {
    setSumber(s);
    onChange("");
  };
  const opsi = [
    ["drive", "Link Google Drive"],
    ["r2", "Upload Video (R2)"],
  ];

  return (
    <div className="space-y-2">
      <div className="flex gap-4 text-sm">
        {opsi.map(([val, label]) => (
          <label key={val} className="flex items-center gap-1 cursor-pointer">
            <input type="radio" checked={sumber === val} onChange={() => pilih(val)} />
            {label}
          </label>
        ))}
      </div>
      {sumber === "drive" ? (
        <input
          type="text"
          value={urlFile}
          onChange={(e) => onChange(e.target.value)}
          required
          placeholder="https://drive.google.com/file/d/..."
          className={inputClassName}
        />
      ) : (
        <>
          <R2LibraryUpload onUploaded={onChange} />
          {urlFile ? (
            <p className="text-xs text-green-700 break-all">Video siap dipakai: {urlFile}</p>
          ) : (
            <p className="text-xs text-gray-500">Upload video dulu sebelum menyimpan materi.</p>
          )}
        </>
      )}
    </div>
  );
};

const VideoR2Panel = ({ jenis, id, urlFile, onChanged }) => {
  const [quota, setQuota] = useState(null);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [lastError, setLastError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [driveUrl, setDriveUrl] = useState(isR2(urlFile) ? "" : urlFile || "");
  const abortRef = useRef(null);
  const r2 = isR2(urlFile);
  const uploading = progress !== null;

  const fetchQuota = () =>
    Api.get("/video/quota")
      .then((res) => setQuota(res.data.data))
      .catch(() => setQuota(null));

  useEffect(() => {
    fetchQuota();
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => setPreviewUrl(""), [urlFile]);

  const handleUpload = async () => {
    if (!file) return toast.error("Pilih file .mp4 terlebih dahulu.");
    if (quota && file.size > quota.remaining_bytes)
      return toast.error(`Kuota tidak cukup. Sisa ${formatGB(quota.remaining_bytes)}.`);

    abortRef.current = new AbortController();
    setLastError("");
    setProgress(0);
    try {
      const res = await uploadVideoChunked(file, { jenis, id }, {
        signal: abortRef.current.signal,
        onProgress: setProgress,
      });
      const data = res.data.data;
      toast.success(res.data.message);
      if (data.warning) toast.warning(data.warning, { autoClose: false });
      onChanged?.(`r2://${data.key}`);
      setFile(null);
      fetchQuota();
    } catch (err) {
      if (err.code === "ERR_CANCELED") toast.info("Upload dibatalkan.");
      else {
        setLastError(errorMessage(err));
        toast.error(errorMessage(err));
      }
    } finally {
      setProgress(null);
    }
  };

  const handleRevert = () => {
    if (!/drive\.google\.com|docs\.google\.com/i.test(driveUrl))
      return toast.error("Isi link Google Drive pengganti terlebih dahulu.");
    ConfirmToast("Hapus video di R2 dan kembalikan ke Google Drive?", async () => {
      try {
        await Api.delete(`/video/${jenis}/${id}`, { data: { drive_url: driveUrl } });
        toast.success("Video dikembalikan ke Google Drive.");
        onChanged?.(driveUrl);
        fetchQuota();
      } catch (err) {
        toast.error(err.response?.data?.message || "Gagal mengembalikan ke Google Drive.");
      }
    });
  };

  const handlePreview = async () => {
    try {
      const res = await Api.get(`/video/${jenis}/${id}/play-url`);
      setPreviewUrl(res.data.data.url);
    } catch (err) {
      toast.error(err.response?.data?.message || "Gagal mengambil URL video.");
    }
  };

  return (
    <div className="border rounded-lg p-3 space-y-3 bg-gray-50">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">Sumber Video</span>
        <span
          className={`px-3 py-1 text-xs font-semibold rounded-full border ${
            r2 ? "bg-orange-100 text-orange-700 border-orange-300" : "bg-blue-100 text-blue-700 border-blue-300"
          }`}
        >
          {r2 ? "R2" : "Google Drive"}
        </span>
      </div>

      {quota && (
        <p className="text-xs text-gray-500">
          Kuota R2: {formatGB(quota.used_bytes)} / {formatGB(quota.quota_bytes)} terpakai (sisa{" "}
          {formatGB(quota.remaining_bytes)})
        </p>
      )}

      {/* Upload / ganti */}
      <div className="space-y-2">
        <input
          type="file"
          accept="video/mp4,.mp4"
          disabled={uploading}
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block w-full text-sm"
        />
        {file && <p className="text-xs text-gray-500">{file.name} — {formatGB(file.size)}</p>}

        {uploading ? (
          <div className="space-y-1">
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div className="bg-orange-500 h-3 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="flex justify-between text-xs text-gray-600">
              <span>{progress < 100 ? `Mengupload ${progress}%` : "Memproses di server..."}</span>
              <button type="button" onClick={() => abortRef.current?.abort()} className="text-red-600 font-semibold">
                Batalkan
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleUpload}
            disabled={!file}
            className="px-3 py-1 rounded-md text-sm text-white bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400"
          >
            {lastError ? "Ulangi Upload" : r2 ? "Ganti Video R2" : "Pindah ke R2 / Upload Video"}
          </button>
        )}
        {lastError && !uploading && <p className="text-xs text-red-600">{lastError}</p>}
        <p className="text-[11px] text-gray-400">
          Tips agar video cepat diputar: ffmpeg -i in.mp4 -c copy -movflags +faststart out.mp4
        </p>
      </div>

      {r2 && (
        <>
          {/* Kembali ke Drive */}
          <div className="space-y-1">
            <input
              type="url"
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              placeholder="Link Google Drive pengganti"
              className="block w-full border px-3 py-1 rounded-md text-sm"
            />
            <button
              type="button"
              onClick={handleRevert}
              disabled={uploading}
              className="px-3 py-1 rounded-md text-sm text-white bg-red-500 hover:bg-red-600 disabled:bg-gray-400"
            >
              Hapus dari R2 & Kembali ke Drive
            </button>
          </div>

          {/* Preview */}
          {previewUrl ? (
            <video
              src={previewUrl}
              controls
              className="w-full rounded-md bg-black"
              onError={() => {
                toast.error("URL video kedaluwarsa atau tidak bisa diputar. Muat ulang preview.");
                setPreviewUrl("");
              }}
            />
          ) : (
            <button type="button" onClick={handlePreview} className="text-sm text-blue-600 font-semibold">
              ▶ Preview Video R2
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default VideoR2Panel;
