import React, { useEffect, useMemo, useState } from "react";
import Api from "../../../../utils/Api";
import ApiExternal from "../../../../utils/ApiExternal";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { FiAward, FiDownload } from "react-icons/fi";
import {
  Modal,
  Button,
  Field,
  Select,
  Input,
  SearchInput,
  Checkbox,
  StatCard,
  EmptyState,
  SkeletonText,
  Table,
  Th,
  Td,
  Tr,
  Pagination,
} from "../../../../components/ui";

function formatDuration(seconds) {
  const totalSeconds = Number(seconds);

  if (!totalSeconds || totalSeconds <= 0) {
    return "0 detik";
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return minutes > 0 ? `${hours} jam ${minutes} menit` : `${hours} jam`;
  }

  if (minutes > 0) {
    return remainingSeconds > 0
      ? `${minutes} menit ${remainingSeconds} detik`
      : `${minutes} menit`;
  }

  return `${remainingSeconds} detik`;
}

export default function LeaderboardTryoutModal({ open, setOpen, idTryout }) {
  const [listTryout, setListTryout] = useState([]);
  const [selected, setSelected] = useState("");
  const [leaderboard, setLeaderboard] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [limit, setLimit] = useState("");
  const [firstAttemptOnly, setFirstAttemptOnly] = useState(false);
  const [selectedClass, setSelectedClass] = useState("");
  const [searchName, setSearchName] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (!open) return;
    fetchTryoutList();
    // pakai tryout yang dipilih di filter Laporan (bila ada)
    if (idTryout) setSelected(String(idTryout));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchTryoutList = async () => {
    try {
      const res = await Api.get("/tryout/all-tryout");
      setListTryout(res.data.data || []);
    } catch (err) {
      console.error("Gagal fetch list tryout", err);
    }
  };

  const [rawLeaderboard, setRawLeaderboard] = useState([]);

  const fetchLeaderboard = async (id) => {
    try {
      setLoading(true);

      // Limit tidak lagi dihandle backend, ambil semua data lalu filter di frontend
      const res = await ApiExternal.get(`/tryout/${id}/leaderboard`);

      // Response shape: { status, message, data: { summary, leaderboard }, meta }
      const payload = res.data?.data || {};
      setRawLeaderboard(payload.leaderboard || []);
      setSummary(payload.summary || null);
    } catch (err) {
      console.error("Gagal memuat leaderboard:", err);
      setRawLeaderboard([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selected) {
      // Reset filter saat ganti tryout supaya tidak membingungkan
      setLimit("");
      setFirstAttemptOnly(false);
      setSelectedClass("");
      setSearchName("");
      setCurrentPage(1);
      fetchLeaderboard(selected);
    }
  }, [selected]);

  // Daftar kelas unik yang tersedia pada tryout yang dipilih
  const classOptions = useMemo(() => {
    const classes = rawLeaderboard
      .map((d) => d.class)
      .filter((c) => c !== undefined && c !== null && c !== "");
    return [...new Set(classes)].sort((a, b) =>
      String(a).localeCompare(String(b))
    );
  }, [rawLeaderboard]);

  // Filter limit rank + percobaan pertama + kelas dilakukan di frontend
  useEffect(() => {
    let result = rawLeaderboard;

    // Filter percobaan pertama saja (attempt === 1)
    if (firstAttemptOnly) {
      result = result.filter((d) => d.attempt === 1);
    }

    // Filter berdasarkan kelas
    if (selectedClass) {
      result = result.filter((d) => d.class === selectedClass);
    }

    // Susun ulang rank mulai dari 1 setiap kali salah satu filter
    // (percobaan pertama / kelas) aktif, karena urutan relatifnya
    // (berdasarkan skor dari rawLeaderboard) tetap valid setelah difilter.
    if (firstAttemptOnly || selectedClass) {
      result = result.map((d, idx) => ({ ...d, rank: idx + 1 }));
    }

    // Filter limit rank (memakai rank yang sudah disusun ulang di atas)
    const n = parseInt(limit, 10);
    if (limit && !isNaN(n) && n > 0) {
      result = result.filter((d) => d.rank <= n);
    }

    setLeaderboard(result);
  }, [limit, firstAttemptOnly, selectedClass, rawLeaderboard]);

  // Reset ke halaman 1 setiap kali filter/search berubah supaya tidak
  // terjebak di halaman kosong
  useEffect(() => {
    setCurrentPage(1);
  }, [limit, firstAttemptOnly, selectedClass, searchName, pageSize]);

  // Hasil akhir setelah search nama (tidak mengubah rank, hanya menyaring tampilan)
  const searchedLeaderboard = useMemo(() => {
    if (!searchName.trim()) return leaderboard;
    const q = searchName.trim().toLowerCase();
    return leaderboard.filter((d) =>
      String(d.name || "")
        .toLowerCase()
        .includes(q)
    );
  }, [leaderboard, searchName]);

  // Ringkasan dihitung ulang mengikuti filter kelas & percobaan pertama,
  // supaya tidak lagi menampilkan angka dari SEMUA kelas ketika sedang difilter.
  // Limit rank & search sengaja tidak dilibatkan di sini karena keduanya bersifat
  // "tampilan" (top-N / cari nama), bukan definisi ulang populasi datanya.
  const displaySummary = useMemo(() => {
    const isFiltered = Boolean(selectedClass) || firstAttemptOnly;

    if (!isFiltered) return summary;

    let base = rawLeaderboard;
    if (firstAttemptOnly) base = base.filter((d) => d.attempt === 1);
    if (selectedClass) base = base.filter((d) => d.class === selectedClass);

    if (base.length === 0) {
      return {
        total_participants: 0,
        total_attempt: 0,
        average_score: 0,
        highest_score: 0,
      };
    }

    const scores = base.map((d) => Number(d.score) || 0);
    const uniqueParticipants = new Set(base.map((d) => d.user_id ?? d.name))
      .size;

    return {
      total_participants: uniqueParticipants,
      total_attempt: base.length,
      average_score: scores.reduce((a, b) => a + b, 0) / scores.length,
      highest_score: Math.max(...scores),
    };
  }, [rawLeaderboard, selectedClass, firstAttemptOnly, summary]);

  // Pagination dihitung dari data yang sudah lolos search
  const totalPages = Math.max(
    1,
    Math.ceil(searchedLeaderboard.length / pageSize)
  );

  const paginatedLeaderboard = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return searchedLeaderboard.slice(start, start + pageSize);
  }, [searchedLeaderboard, currentPage, pageSize]);

  const goToPage = (page) => {
    const clamped = Math.min(Math.max(1, page), totalPages);
    setCurrentPage(clamped);
  };

  const downloadPDF = () => {
    // PDF mengambil seluruh data hasil filter (termasuk search), bukan hanya
    // yang tampil di halaman aktif.
    if (searchedLeaderboard.length === 0) return;

    const doc = new jsPDF();
    const tryoutName = listTryout.find((t) => t.id_tryout == selected)?.judul;

    doc.setFontSize(16);
    doc.text("Leaderboard Tryout", 14, 15);

    doc.setFontSize(11);
    doc.text(`Tryout: ${tryoutName || "-"}`, 14, 22);

    if (displaySummary) {
      doc.setFontSize(10);
      doc.text(
        `Peserta: ${displaySummary.total_participants} | Percobaan: ${
          displaySummary.total_attempt
        } | Rata-rata: ${Number(displaySummary.average_score).toFixed(
          2
        )} | Tertinggi: ${displaySummary.highest_score}`,
        14,
        28
      );
    }

    const tableColumn = [
      "Rank",
      "Nama",
      "Kelas",
      "Skor",
      "Percobaan",
      "Durasi",
    ];
    const tableRows = searchedLeaderboard.map((d) => [
      `#${d.rank}`,
      d.name,
      d.class,
      Number(d.score).toLocaleString("en-US", {
        maximumFractionDigits: 2,
      }),
      d.attempt,
      formatDuration(d.duration),
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: displaySummary ? 33 : 28,
      theme: "grid",
    });

    // Susun nama file sesuai filter yang aktif
    const parts = [tryoutName || "Tryout"];

    if (selectedClass) {
      parts.push(`Kelas${selectedClass}`);
    }

    const n = parseInt(limit, 10);
    if (limit && !isNaN(n) && n > 0) {
      parts.push(`Top${n}`);
    }

    if (firstAttemptOnly) {
      parts.push("PercobaanPertama");
    }

    if (searchName.trim()) {
      parts.push(`Cari-${searchName.trim()}`);
    }

    const fileName = parts
      .join("_")
      .replace(/\s+/g, "_") // spasi jadi underscore
      .replace(/[^a-zA-Z0-9_-]/g, ""); // buang karakter tidak aman untuk nama file

    doc.save(`Leaderboard_${fileName}.pdf`);
  };

  const fmtSkor = (v) => Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
  // Rank 1–3: medali polos (tanpa emoji/gradien) — 1 kuning, 2–3 netral tebal.
  const rankChip = (rank) => (
    <span
      title={rank <= 3 ? `Juara ${rank}` : undefined}
      className={
        "grid h-8 min-w-8 place-items-center rounded-full px-2 text-[13px] font-extrabold tabular-nums " +
        (rank === 1
          ? "bg-accent text-ink"
          : rank <= 3
            ? "border-2 border-accent bg-accent-50 text-accent-dark"
            : "text-fg-muted")
      }
    >
      {rank}
    </span>
  );

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      size="2xl"
      icon={<FiAward />}
      eyebrow="Laporan tryout"
      title="Leaderboard Tryout"
      description="Peringkat peserta berdasarkan skor. Filter kelas & percobaan pertama menyusun ulang peringkat."
      footer={
        <>
          <Button variant="secondary" onClick={() => setOpen(false)}>Tutup</Button>
          <Button icon={<FiDownload />} onClick={downloadPDF} disabled={searchedLeaderboard.length === 0}>
            Download PDF
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <Field label="Tryout" className="sm:col-span-2 lg:col-span-1">
            <Select value={selected} onChange={(e) => setSelected(e.target.value)} searchable placeholder="Pilih tryout">
              <option value="">Pilih tryout</option>
              {listTryout.map((t) => (
                <option key={t.id_tryout} value={t.id_tryout}>{t.judul}</option>
              ))}
            </Select>
          </Field>
          <Field label="Kelas">
            <Select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} disabled={classOptions.length === 0}>
              <option value="">Semua kelas</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Batasi rank">
            <Input type="number" placeholder="Top N" value={limit} onChange={(e) => setLimit(e.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            onClear={() => setSearchName("")}
            placeholder="Cari nama peserta…"
            className="w-full sm:w-72"
          />
          <Checkbox
            label="Percobaan pertama saja"
            checked={firstAttemptOnly}
            onChange={() => setFirstAttemptOnly((v) => !v)}
          />
        </div>

        {selected && displaySummary && !loading && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Peserta" value={displaySummary.total_participants} />
            <StatCard label="Percobaan" value={displaySummary.total_attempt} />
            <StatCard label="Rata-rata skor" value={fmtSkor(displaySummary.average_score)} />
            <div className="rounded-2xl border border-[#fde68a] bg-accent-50 p-4">
              <p className="text-[12.5px] font-semibold text-accent-dark">Skor tertinggi</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-fg">{fmtSkor(displaySummary.highest_score)}</p>
            </div>
          </div>
        )}

        {!selected ? (
          <EmptyState title="Belum ada tryout dipilih" description="Pilih tryout di atas untuk melihat peringkat peserta." />
        ) : loading ? (
          <SkeletonText lines={8} />
        ) : searchedLeaderboard.length === 0 ? (
          <EmptyState
            title={searchName.trim() ? "Nama tidak ditemukan" : "Leaderboard masih kosong"}
            description={searchName.trim() ? "Tidak ada peserta dengan nama tersebut." : "Belum ada peserta yang mengerjakan tryout ini."}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line">
            <Table maxHeight="42vh" style={{ minWidth: 680 }}>
              <thead>
                <tr>
                  <Th className="w-16">Rank</Th>
                  <Th>Nama</Th>
                  <Th>Kelas</Th>
                  <Th align="right">Skor</Th>
                  <Th align="right">Percobaan</Th>
                  <Th align="right">Durasi</Th>
                </tr>
              </thead>
              <tbody>
                {paginatedLeaderboard.map((d) => (
                  <Tr key={`${d.user_id}-${d.attempt}`} className={d.rank <= 3 ? "bg-[#fffdf3]" : undefined}>
                    <Td>{rankChip(d.rank)}</Td>
                    <Td className={"capitalize " + (d.rank <= 3 ? "font-bold" : "font-semibold")}>{d.name}</Td>
                    <Td muted>{d.class || "-"}</Td>
                    <Td numeric className="text-base font-extrabold">{fmtSkor(d.score)}</Td>
                    <Td numeric muted>{d.attempt}</Td>
                    <Td numeric muted className="whitespace-nowrap">{formatDuration(d.duration)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              total={searchedLeaderboard.length}
              limit={pageSize}
              onPageChange={goToPage}
              onLimitChange={(n) => setPageSize(Number(n))}
              limits={[10, 25, 50, 100]}
              unit="peserta"
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
