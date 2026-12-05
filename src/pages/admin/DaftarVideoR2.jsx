import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import Header from "../../components/admin/Header.jsx";
import Api from "../../utils/Api.jsx";
import { ConfirmToast } from "./modal/ConfirmToast.jsx";
import { R2LibraryUpload, formatGB } from "./components/VideoR2Panel.jsx";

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
      setError(err.response?.data?.message || "Gagal memuat daftar video R2.");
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
      : `Hapus video "${namaFile(video.key)}" dari R2?`;
    ConfirmToast(pesan, async () => {
      try {
        await Api.delete("/video/library", { data: { key: video.key } });
        toast.success("Video dihapus dari R2.");
        if (preview?.key === video.key) setPreview(null);
        fetchData();
      } catch (err) {
        toast.error(err.response?.data?.message || "Gagal menghapus video.");
      }
    });
  };

  const filtered = videos.filter((v) => v.key.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="user bg-gradient-to-r from-[#a11d1d] to-[#531d1d] min-h-screen relative px-4">
      <Header />
      <div className="bg-white shadow-md rounded-[30px] mx-4 mt-8 pb-4 relative">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center py-4 px-8 gap-4">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama file video..."
            className="border rounded-lg px-4 py-2 w-full text-sm focus:ring-2 focus:ring-red-500 outline-none"
          />
          <div className="flex flex-col items-center">
            <h1 className="text-xl font-bold text-center text-gray-800 tracking-tight">Manajemen Video R2</h1>
            {quota && (
              <p className="text-xs font-semibold text-red-600">
                {formatGB(quota.used_bytes)} / {formatGB(quota.quota_bytes)} terpakai (sisa{" "}
                {formatGB(quota.remaining_bytes)})
              </p>
            )}
          </div>
          <R2LibraryUpload onUploaded={fetchData} />
        </div>

        {preview && (
          <div className="px-8 pb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-semibold text-gray-700">Preview: {namaFile(preview.key)}</span>
              <button type="button" onClick={() => setPreview(null)} className="text-sm text-red-600 font-semibold">
                Tutup
              </button>
            </div>
            <video src={preview.url} controls autoPlay className="w-full max-h-[50vh] rounded-md bg-black" />
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-2">
            <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-500 text-sm italic">Memuat data...</p>
          </div>
        ) : error ? (
          <p className="text-center text-red-500 mt-4">{error}</p>
        ) : (
          <div className="overflow-x-auto max-h-[58vh]">
            <table className="min-w-full bg-white">
              <thead className="bg-gray-200 sticky top-0 z-10 border-b">
                <tr className="text-xs uppercase text-gray-600 tracking-widest font-extrabold">
                  <th className="px-4 py-4 w-16">No</th>
                  <th className="px-4 py-4 text-left">Video</th>
                  <th className="px-4 py-4 text-center">Ukuran</th>
                  <th className="px-4 py-4 text-center">Diupload</th>
                  <th className="px-4 py-4 text-left">Dipakai di Materi</th>
                  <th className="px-4 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-gray-500 text-sm">
                      Belum ada video di R2.
                    </td>
                  </tr>
                ) : (
                  filtered.map((v, i) => (
                    <tr key={v.key} className="border-b text-sm hover:bg-gray-50">
                      <td className="px-4 py-3 text-center">{i + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-800 break-all">{namaFile(v.key)}</p>
                        <p className="text-[11px] text-gray-400 break-all">{v.url_file}</p>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">{formatGB(v.size_bytes)}</td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {new Date(v.last_modified).toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3">
                        {v.used_by.length === 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500">
                            Tidak dipakai
                          </span>
                        ) : (
                          v.used_by.map((m) => (
                            <p key={`${m.jenis}-${m.id}`} className="text-xs">
                              {m.judul}{" "}
                              <span className="text-gray-400">({m.jenis === "private" ? "Private" : "Reguler"})</span>
                            </p>
                          ))
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(v.url_file)}
                            className="px-3 py-1 rounded-md text-xs font-semibold text-white bg-blue-500 hover:bg-blue-600"
                          >
                            Copy URL
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePreview(v.key)}
                            className="px-3 py-1 rounded-md text-xs font-semibold text-white bg-gray-700 hover:bg-black"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(v)}
                            className="px-3 py-1 rounded-md text-xs font-semibold text-white bg-red-500 hover:bg-red-600"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DaftarVideoR2;
