import { useEffect, useState } from "react";
import Api from "../../../../utils/Api";
import { FiDownload, FiFolder } from "react-icons/fi";
import {
  Modal,
  Button,
  Field,
  Select,
  Badge,
  StatCard,
  EmptyState,
  SkeletonText,
  Table,
  Th,
  Td,
  Tr,
} from "../../../../components/ui";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const fmtNilai = (v) => (v == null || v === "" ? "-" : Number(v).toLocaleString("id-ID", { maximumFractionDigits: 2 }));

export default function RekapTryoutModal({ open, setOpen, idUser, rows }) {
  const [rekap, setRekap] = useState([]);
  const [loading, setLoading] = useState(false);

  const [pesertaList, setPesertaList] = useState([]);
  const [tryoutList, setTryoutList] = useState([]);

  const [selectedUser, setSelectedUser] = useState(idUser || "");
  const [selectedTryout, setSelectedTryout] = useState("");

  // Daftar peserta & tryout dari hasil yang sedang tampil di halaman Laporan
  // (dulu memuat SEMUA hasil tryout tanpa filter → ratusan ribu baris, lambat).
  useEffect(() => {
    if (!open) return;
    const users = rows || [];
    setPesertaList([...new Map(users.map((item) => [item.id_user, item])).values()]);
    setTryoutList([...new Map(users.map((item) => [item.id_tryout, item])).values()]);
    setSelectedUser(idUser || "");
    setSelectedTryout("");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  /** 🔍 Fetch Rekapan berdasarkan User & Tryout */
  const fetchRekap = async (uid, tid) => {
    if (!uid) return;
    setLoading(true);

    try {
      const endpoint = tid
        ? `/hasil-tryout/${uid}/rekap-tryout?id_tryout=${tid}`
        : `/hasil-tryout/${uid}/rekap-tryout`;

      const res = await Api.get(endpoint);
      setRekap(res.data.data || []);
    } catch (e) {
      console.error("Error load rekapan:", e);
    } finally {
      setLoading(false);
    }
  };

  // Reload ketika filter berubah
  useEffect(() => {
    if (selectedUser) fetchRekap(selectedUser, selectedTryout);
  }, [selectedUser, selectedTryout]);

  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";
    return new Date(tanggal).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  if (!open) return null;

  const downloadPDF = () => {
    if (rekap.length === 0) return;

    const doc = new jsPDF();

    const userName =
      pesertaList.find((u) => u.id_user == selectedUser)?.nama_user || "-";
    const tryoutName = selectedTryout
      ? tryoutList.find((t) => t.id_tryout == selectedTryout)?.judul_tryout
      : "Semua Tryout";

    doc.setFontSize(16);
    doc.text("Rekapan Tryout Peserta", 14, 15);

    doc.setFontSize(11);
    doc.text(`Nama Peserta: ${userName}`, 14, 23);
    doc.text(`Filter Tryout: ${tryoutName}`, 14, 29);

    const columns = [
      "Attempt",
      "Judul Tryout",
      "Benar",
      "Salah",
      "Kosong",
      "Nilai",
      "Tanggal",
      "Status",
    ];

    const rows = rekap.map((r) => [
      r.attempt_ke,
      r.judul_tryout,
      r.benar,
      r.salah,
      r.kosong,
      r.nilai,
      formatTanggal(r.tanggal_pengerjaan),
      r.status_pengerjaan,
    ]);

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 35,
      theme: "grid",
    });

    doc.save(`Rekapan_${userName}.pdf`);
  };

  const STATUS_TONE = { submitted: "success", ongoing: "accent" };
  const namaPeserta = pesertaList.find((u) => u.id_user == selectedUser)?.nama_user; // eslint-disable-line eqeqeq
  // Ringkasan hanya dari pengerjaan yang sudah punya nilai (ongoing = belum dinilai)
  const nilaiList = rekap.filter((r) => r.nilai != null).map((r) => Number(r.nilai) || 0);

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      size="2xl"
      icon={<FiFolder />}
      eyebrow="Laporan tryout"
      title="Rekapan Peserta"
      description={namaPeserta ? `Riwayat pengerjaan ${namaPeserta}` : "Pilih peserta untuk melihat riwayat pengerjaannya."}
      footer={
        <>
          <Button variant="secondary" onClick={() => setOpen(false)}>Tutup</Button>
          <Button icon={<FiDownload />} onClick={downloadPDF} disabled={loading || rekap.length === 0}>
            Download PDF
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Peserta">
            <Select value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)} searchable>
              <option value="">Pilih peserta</option>
              {pesertaList.map((p) => (
                <option key={p.id_user} value={p.id_user}>{p.nama_user}</option>
              ))}
            </Select>
          </Field>
          <Field label="Tryout">
            <Select value={selectedTryout} onChange={(e) => setSelectedTryout(e.target.value)} searchable>
              <option value="">Semua tryout</option>
              {tryoutList.map((t) => (
                <option key={t.id_tryout} value={t.id_tryout}>{t.judul_tryout}</option>
              ))}
            </Select>
          </Field>
        </div>

        {!selectedUser ? (
          <EmptyState title="Belum ada peserta dipilih" description="Pilih peserta di atas untuk menampilkan rekapan." />
        ) : loading ? (
          <SkeletonText lines={6} />
        ) : rekap.length === 0 ? (
          <EmptyState title="Tidak ada data tryout" description="Peserta ini belum punya pengerjaan untuk filter ini." />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard label="Pengerjaan" value={rekap.length} />
              <StatCard label="Rata-rata" value={nilaiList.length ? fmtNilai(nilaiList.reduce((a, b) => a + b, 0) / nilaiList.length) : "-"} />
              <StatCard label="Tertinggi" value={nilaiList.length ? fmtNilai(Math.max(...nilaiList)) : "-"} />
              <StatCard label="Terendah" value={nilaiList.length ? fmtNilai(Math.min(...nilaiList)) : "-"} />
            </div>
            <div className="overflow-hidden rounded-2xl border border-line">
              <Table maxHeight="44vh" style={{ minWidth: 760 }}>
                <thead>
                  <tr>
                    <Th>Tryout</Th>
                    <Th align="right">Attempt</Th>
                    <Th>Benar · Salah · Kosong</Th>
                    <Th align="right">Nilai</Th>
                    <Th>Tanggal</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {rekap.map((r, i) => (
                    <Tr key={i}>
                      <Td className="font-semibold capitalize">{r.judul_tryout}</Td>
                      <Td numeric muted>#{r.attempt_ke}</Td>
                      <Td className="whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-success">{r.benar}</span>
                        <span className="text-fg-subtle"> · </span>
                        <span className="font-semibold text-danger">{r.salah}</span>
                        <span className="text-fg-subtle"> · {r.kosong}</span>
                      </Td>
                      <Td numeric className="text-base font-extrabold">{fmtNilai(r.nilai)}</Td>
                      <Td muted className="whitespace-nowrap text-xs">{formatTanggal(r.tanggal_pengerjaan)}</Td>
                      <Td>
                        <Badge tone={STATUS_TONE[r.status_pengerjaan] || "neutral"} className="capitalize">{r.status_pengerjaan}</Badge>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
