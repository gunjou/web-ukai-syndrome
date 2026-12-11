// Video materi di R2 disimpan sebagai "r2://<key>" dan harus ditukar ke URL sementara lewat backend.
import { useEffect, useState } from "react";
import Api from "./Api";
import { toast } from "../components/ui/Notify";

export const isR2 = (url) => typeof url === "string" && url.startsWith("r2://");

const fetchPlayUrl = async (jenis, id) =>
  (await Api.get(`/video/${jenis}/${id}/play-url`)).data.data.url;

// src siap putar: URL biasa dikembalikan apa adanya, r2:// ditukar ke presigned URL.
// shortcut: URL berlaku 3 jam (VIDEO_URL_EXPIRES); tonton lebih lama → peserta perlu buka ulang videonya.
export const useVideoSrc = (jenis, id, url) => {
  const [src, setSrc] = useState(isR2(url) ? "" : url);
  useEffect(() => {
    if (!isR2(url)) return setSrc(url);
    let aktif = true;
    setSrc("");
    fetchPlayUrl(jenis, id)
      .then((u) => aktif && setSrc(u))
      .catch((err) => console.error("Gagal mengambil URL video:", err));
    return () => {
      aktif = false;
    };
  }, [jenis, id, url]);
  return src;
};

// Buka video di tab baru; tab dibuka dulu agar tidak diblokir popup blocker.
export const openVideoTab = async (jenis, id, url) => {
  if (!isR2(url)) return window.open(url, "_blank");
  const tab = window.open("", "_blank");
  try {
    tab.location.href = await fetchPlayUrl(jenis, id);
  } catch (err) {
    tab?.close();
    toast.error(err.response?.data?.message || "Gagal membuka video.");
  }
};
