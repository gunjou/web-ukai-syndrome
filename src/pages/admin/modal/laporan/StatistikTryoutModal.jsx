import React, { useEffect, useState } from "react";
import Api from "../../../../utils/Api";
import ApiExternal from "../../../../utils/ApiExternal";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { FiBarChart2, FiDownload, FiPieChart } from "react-icons/fi";
import {
  Modal,
  Button,
  Field,
  Select,
  SegmentedControl,
  Badge,
  StatCard,
  EmptyState,
  Skeleton,
  SkeletonText,
  Table,
  Th,
  Td,
  Tr,
  Pagination,
} from "../../../../components/ui";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Legend,
  CartesianGrid,
} from "recharts";

export default function StatistikTryoutModal({ open, setOpen, idTryout }) {
  const [listTryout, setListTryout] = useState([]);
  const [selectedTryout, setSelectedTryout] = useState("");
  const [overview, setOverview] = useState(null);
  const [score, setScore] = useState(null);
  const [distribution, setDistribution] = useState([]);
  const [questionAnalysis, setQuestionAnalysis] = useState([]);
  const [questionSort, setQuestionSort] = useState("default");
  const [questionPage, setQuestionPage] = useState(1);
  const QUESTIONS_PER_PAGE = 10;
  const [loading, setLoading] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);

  // ==== STATE: DETAIL PILIHAN JAWABAN PER SOAL ====
  const [choiceDetail, setChoiceDetail] = useState(null);
  const [showChoiceModal, setShowChoiceModal] = useState(false);
  const [loadingChoiceDetail, setLoadingChoiceDetail] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetchTryoutList();
    // pakai tryout yang dipilih di filter Laporan (bila ada)
    if (idTryout) setSelectedTryout(String(idTryout));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedTryout) {
      fetchStatistics();
      fetchDistribution();
      setQuestionSort("default");
    }
  }, [selectedTryout]);

  useEffect(() => {
    if (selectedTryout) fetchQuestionAnalysis();
  }, [selectedTryout, questionSort]);

  useEffect(() => {
    setQuestionPage(1);
  }, [questionAnalysis]);

  const fetchTryoutList = async () => {
    try {
      const res = await Api.get("/tryout/all-tryout");
      setListTryout(res.data.data || []);
    } catch (err) {
      console.error("Gagal fetch list tryout", err);
    }
  };

  const fetchStatistics = async () => {
    if (!selectedTryout) return;

    try {
      setLoading(true);
      const res = await ApiExternal.get(`/tryout/${selectedTryout}/statistics`);

      const payload = res.data?.data || {};
      setOverview(payload.overview || null);
      setScore(payload.score || null);
    } catch (err) {
      console.error("Gagal fetch statistik", err);
      setOverview(null);
      setScore(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchDistribution = async () => {
    if (!selectedTryout) return;

    try {
      const res = await ApiExternal.get(
        `/tryout/${selectedTryout}/distribution`
      );

      const payload = res.data?.data || {};
      setDistribution(payload.distribution || []);
    } catch (err) {
      console.error("Gagal fetch distribusi skor", err);
      setDistribution([]);
    }
  };

  const fetchQuestionAnalysis = async () => {
    if (!selectedTryout) return;

    try {
      setLoadingQuestion(true);
      const res = await ApiExternal.get(`/tryout/${selectedTryout}/questions`, {
        params: { sort: questionSort },
      });

      setQuestionAnalysis(res.data?.data || []);
    } catch (err) {
      console.error("Gagal fetch analisis soal", err);
      setQuestionAnalysis([]);
    } finally {
      setLoadingQuestion(false);
    }
  };

  // ==== FETCH: DETAIL PILIHAN JAWABAN PER SOAL ====
  const fetchQuestionChoices = async (idSoal) => {
    try {
      setChoiceDetail(null);
      setShowChoiceModal(true);
      setLoadingChoiceDetail(true);

      const res = await ApiExternal.get(`/tryout/question/${idSoal}/choices`);
      setChoiceDetail(res.data?.data || null);
    } catch (err) {
      console.error("Gagal fetch detail pilihan jawaban", err);
      setChoiceDetail(null);
    } finally {
      setLoadingChoiceDetail(false);
    }
  };

  const sortLabel = {
    default: "Default",
    hardest: "Tersulit",
    easiest: "Termudah",
  };

  const downloadPDF = () => {
    if (
      !overview &&
      !score &&
      distribution.length === 0 &&
      questionAnalysis.length === 0
    )
      return;

    const doc = new jsPDF();
    const tryoutName = listTryout.find(
      (t) => t.id_tryout == selectedTryout
    )?.judul;

    doc.setFontSize(16);
    doc.text("Statistik Tryout", 14, 15);

    doc.setFontSize(11);
    doc.text(`Tryout: ${tryoutName || "-"}`, 14, 22);

    let cursorY = 30;

    // SECTION: OVERVIEW
    if (overview) {
      doc.setFontSize(12);
      doc.text("Ringkasan", 14, cursorY);

      autoTable(doc, {
        startY: cursorY + 4,
        theme: "grid",
        head: [["Metrik", "Nilai"]],
        body: [
          ["Total Peserta", overview.total_participants],
          ["Total Attempt", overview.total_attempt],
          ["Selesai", overview.completed],
          ["Belum Selesai", overview.unfinished],
          ["Tingkat Penyelesaian", `${overview.completion_rate}%`],
          ["Rata-rata Durasi", `${overview.average_duration} detik`],
        ],
      });

      cursorY = doc.lastAutoTable.finalY + 10;
    }

    // SECTION: SKOR
    if (score) {
      doc.setFontSize(12);
      doc.text("Detail Skor", 14, cursorY);

      autoTable(doc, {
        startY: cursorY + 4,
        theme: "grid",
        head: [["Metrik", "Nilai"]],
        body: [
          ["Tertinggi", score.highest],
          ["Terendah", score.lowest],
          ["Rata-rata", score.average],
          ["Median", score.median],
        ],
      });

      cursorY = doc.lastAutoTable.finalY + 10;
    }

    // SECTION: DISTRIBUSI SKOR
    if (distribution.length > 0) {
      doc.setFontSize(12);
      doc.text("Distribusi Skor Peserta", 14, cursorY);

      autoTable(doc, {
        startY: cursorY + 4,
        theme: "grid",
        head: [["Rentang Skor", "Jumlah Peserta"]],
        body: distribution.map((d) => [d.range, d.count]),
      });

      cursorY = doc.lastAutoTable.finalY + 10;
    }

    // SECTION: ANALISIS SOAL
    if (questionAnalysis.length > 0) {
      // Kalau section sebelumnya sudah mendekati batas halaman, mulai halaman baru
      if (cursorY > 250) {
        doc.addPage();
        cursorY = 15;
      }

      doc.setFontSize(12);
      doc.text(
        `Analisis Soal (Urutan: ${sortLabel[questionSort] || "Default"})`,
        14,
        cursorY
      );

      autoTable(doc, {
        startY: cursorY + 4,
        theme: "grid",
        head: [
          ["No. Soal", "Benar", "Salah", "Kosong", "Ragu", "Tingkat Kebenaran"],
        ],
        body: questionAnalysis.map((q) => [
          `#${q.number}`,
          q.correct,
          q.wrong,
          q.blank,
          q.doubt,
          `${(q.correct_rate * 100).toFixed(1)}%`,
        ]),
      });
    }

    // Susun nama file sesuai filter yang aktif
    const parts = [tryoutName || "Tryout", "Statistik"];

    if (questionAnalysis.length > 0 && questionSort !== "default") {
      parts.push(`AnalisisSoal${sortLabel[questionSort]}`);
    }

    const fileName = parts
      .join("_")
      .replace(/\s+/g, "_") // spasi jadi underscore
      .replace(/[^a-zA-Z0-9_-]/g, ""); // buang karakter tidak aman untuk nama file

    doc.save(`${fileName}.pdf`);
  };

  if (!open) return null;

  // Pie chart: perbandingan peserta yang selesai vs belum selesai
  const completionData = overview
    ? [
        { name: "Selesai", value: overview.completed },
        { name: "Belum Selesai", value: overview.unfinished },
      ]
    : [];

  // Palet token admin (UI-STYLE): selesai = success, belum = netral; distribusi = satu warna aksen.
  const COMPLETION_COLORS = ["#16a34a", "#d9d3cf"];
  const BAR_COLOR = "#eab308";

  // Pagination untuk tabel analisis soal
  const totalQuestionPages = Math.max(
    1,
    Math.ceil(questionAnalysis.length / QUESTIONS_PER_PAGE)
  );
  const paginatedQuestions = questionAnalysis.slice(
    (questionPage - 1) * QUESTIONS_PER_PAGE,
    questionPage * QUESTIONS_PER_PAGE
  );

  const hasData =
    selectedTryout &&
    (overview || score || distribution.length > 0 || questionAnalysis.length > 0);
  const axisTick = { fontSize: 12, fill: "#736b68" };
  const tooltipStyle = { fontSize: 13, borderRadius: 12, border: "1px solid #e9e6e3" };
  const rateTone = (rate) => (rate >= 70 ? "success" : rate >= 40 ? "warning" : "danger");
  const RATE_BAR = { success: "bg-success", warning: "bg-warning", danger: "bg-danger" };

  return (
    <>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="2xl"
        icon={<FiBarChart2 />}
        eyebrow="Laporan tryout"
        title="Statistik Tryout"
        description="Ringkasan pengerjaan, sebaran skor, dan analisis tiap soal."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Tutup</Button>
            <Button icon={<FiDownload />} onClick={downloadPDF} disabled={!hasData}>
              Download PDF
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Field label="Tryout">
            <Select value={selectedTryout} onChange={(e) => setSelectedTryout(e.target.value)} searchable>
              <option value="">Pilih tryout</option>
              {listTryout.map((t) => (
                <option key={t.id_tryout} value={t.id_tryout}>{t.judul}</option>
              ))}
            </Select>
          </Field>

          {!selectedTryout && (
            <EmptyState title="Belum ada tryout dipilih" description="Pilih tryout di atas untuk melihat statistiknya." />
          )}

          {loading && (
            <div className="space-y-4" role="status" aria-label="Memuat statistik">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="rounded-2xl border border-line p-4">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="mt-3 h-6 w-20" />
                  </div>
                ))}
              </div>
              <Skeleton className="h-64 w-full rounded-2xl" />
            </div>
          )}

          {!loading && (overview || score) && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {overview && <StatCard label="Peserta" value={overview.total_participants} hint={`${overview.total_attempt} attempt`} />}
              {overview && <StatCard label="Penyelesaian" value={`${overview.completion_rate}%`} hint={`${overview.completed} selesai · ${overview.unfinished} belum`} />}
              {overview && <StatCard label="Rata-rata durasi" value={`${overview.average_duration} dtk`} />}
              {score && (
                <div className="rounded-2xl border border-[#fde68a] bg-accent-50 p-4">
                  <p className="text-[12.5px] font-semibold text-accent-dark">Rata-rata skor</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-fg">{score.average}</p>
                  <p className="mt-0.5 text-xs text-fg-muted">
                    Tertinggi {score.highest} · Terendah {score.lowest} · Median {score.median}
                  </p>
                </div>
              )}
            </div>
          )}

          {!loading && overview && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
              <section className="rounded-2xl border border-line p-5">
                <h3 className="text-sm font-bold text-fg">Status pengerjaan</h3>
                <div className="h-60 w-full">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={completionData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={2} stroke="none">
                        {completionData.map((entry, index) => (
                          <Cell key={index} fill={COMPLETION_COLORS[index % COMPLETION_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value, name) => [`${value}`, name]} contentStyle={tooltipStyle} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </section>
              <section className="rounded-2xl border border-line p-5">
                <h3 className="text-sm font-bold text-fg">Distribusi skor peserta</h3>
                <div className="h-60 w-full">
                  <ResponsiveContainer>
                    <BarChart data={distribution} barSize={36} margin={{ top: 12, left: -16 }}>
                      <CartesianGrid vertical={false} stroke="#f1eeeb" />
                      <XAxis dataKey="range" tick={axisTick} axisLine={false} tickLine={false} />
                      <YAxis tick={axisTick} allowDecimals={false} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: "#fefbe8" }} contentStyle={tooltipStyle} />
                      <Bar dataKey="count" name="Jumlah peserta" radius={[6, 6, 0, 0]} fill={BAR_COLOR} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          )}

          {selectedTryout && (
            <section className="overflow-hidden rounded-2xl border border-line">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
                <div>
                  <h3 className="text-sm font-bold text-fg">Analisis soal</h3>
                  <p className="text-xs text-fg-subtle">Klik baris untuk melihat sebaran pilihan jawaban.</p>
                </div>
                <SegmentedControl
                  label="Urutkan soal"
                  value={questionSort}
                  onChange={setQuestionSort}
                  options={[
                    { value: "default", label: "No. soal" },
                    { value: "hardest", label: "Tersulit" },
                    { value: "easiest", label: "Termudah" },
                  ]}
                />
              </div>
              {loadingQuestion ? (
                <div className="p-5"><SkeletonText lines={6} /></div>
              ) : questionAnalysis.length === 0 ? (
                <EmptyState title="Belum ada data analisis soal" description="Data muncul setelah peserta mengumpulkan tryout ini." />
              ) : (
                <>
                  <Table style={{ minWidth: 640 }}>
                    <thead>
                      <tr>
                        <Th className="w-20">Soal</Th>
                        <Th align="right">Benar</Th>
                        <Th align="right">Salah</Th>
                        <Th align="right">Kosong</Th>
                        <Th align="right">Ragu</Th>
                        <Th className="w-56">Tingkat kebenaran</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedQuestions.map((q) => {
                        const rate = q.correct_rate * 100;
                        const tone = rateTone(rate);
                        return (
                          <Tr key={q.id} onClick={() => fetchQuestionChoices(q.id)} title="Klik untuk detail pilihan jawaban" className="cursor-pointer">
                            <Td className="font-bold tabular-nums">#{q.number}</Td>
                            <Td numeric className="font-semibold text-success">{q.correct}</Td>
                            <Td numeric className="font-semibold text-danger">{q.wrong}</Td>
                            <Td numeric muted>{q.blank}</Td>
                            <Td numeric muted>{q.doubt}</Td>
                            <Td>
                              <div className="flex items-center gap-2.5">
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface">
                                  <div className={`h-full rounded-full ${RATE_BAR[tone]}`} style={{ width: `${Math.min(100, rate)}%` }} />
                                </div>
                                <Badge tone={tone} className="w-[64px] justify-center tabular-nums">{rate.toFixed(1)}%</Badge>
                              </div>
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                  <Pagination
                    page={questionPage}
                    totalPages={totalQuestionPages}
                    total={questionAnalysis.length}
                    limit={QUESTIONS_PER_PAGE}
                    onPageChange={(p) => setQuestionPage(Math.min(totalQuestionPages, Math.max(1, p)))}
                    unit="soal"
                  />
                </>
              )}
            </section>
          )}
        </div>
      </Modal>

      {/* MODAL BERTUMPUK: DETAIL PILIHAN JAWABAN PER SOAL */}
      <Modal
        open={open && showChoiceModal}
        nested
        onClose={() => setShowChoiceModal(false)}
        size="md"
        icon={<FiPieChart />}
        eyebrow="Analisis soal"
        title={choiceDetail ? `Soal #${choiceDetail.number}` : "Detail Pilihan Jawaban"}
        description="Sebaran pilihan jawaban peserta untuk soal ini."
        footer={<Button variant="secondary" onClick={() => setShowChoiceModal(false)}>Tutup</Button>}
      >
        {loadingChoiceDetail ? (
          <SkeletonText lines={5} />
        ) : !choiceDetail ? (
          <EmptyState title="Data tidak ditemukan" />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-[#bbf7d0] bg-success-50 p-3 text-center">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#15803d]">Kunci</p>
                <p className="text-2xl font-extrabold text-[#15803d]">{choiceDetail.correct_answer}</p>
              </div>
              <div className="rounded-2xl border border-line p-3 text-center">
                <p className="text-[11px] font-bold uppercase tracking-wide text-fg-subtle">Menjawab</p>
                <p className="text-2xl font-extrabold tabular-nums text-fg">
                  {choiceDetail.total_answer}
                  <span className="text-sm font-semibold text-fg-subtle">/{choiceDetail.total_participant}</span>
                </p>
              </div>
              <div className="rounded-2xl border border-line p-3 text-center">
                <p className="text-[11px] font-bold uppercase tracking-wide text-fg-subtle">Kosong · Ragu</p>
                <p className="text-2xl font-extrabold tabular-nums text-fg">
                  {choiceDetail.blank}
                  <span className="text-sm font-semibold text-fg-subtle"> · {choiceDetail.doubt}</span>
                </p>
              </div>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer>
                <BarChart
                  data={["a", "b", "c", "d", "e"].map((opt) => ({
                    option: opt.toUpperCase(),
                    count: choiceDetail[opt] ?? 0,
                  }))}
                  barSize={40}
                  margin={{ top: 12, left: -16 }}
                >
                  <CartesianGrid vertical={false} stroke="#f1eeeb" />
                  <XAxis dataKey="option" tick={{ ...axisTick, fontSize: 13, fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <YAxis tick={axisTick} allowDecimals={false} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "#f7f6f5" }} contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Jumlah pemilih" radius={[6, 6, 0, 0]}>
                    {["a", "b", "c", "d", "e"].map((opt, index) => (
                      <Cell key={index} fill={opt.toUpperCase() === choiceDetail.correct_answer ? "#16a34a" : "#d9d3cf"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-center text-xs text-fg-subtle">Batang hijau = pilihan jawaban yang benar.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
