import React, { useState } from "react";
import { FiSave } from "react-icons/fi";
import { toast } from "../../../components/ui/Notify";
import { Button } from "../../../components/ui";
import { SoalShell, Section, PickImage, ImageCard, OpsiEditor, SoalPreview, RichText } from "./SoalEditorParts.jsx";
import Api from "../../../services/Api";
import apiUpload from "../../../services/ApiUpload";

/* ===================== HELPERS ===================== */
const extractImageUrl = (html = "") => {
  const match = html.match(/<img[^>]+src="([^">]+)"/);
  return match ? match[1] : null;
};

const removeImgTag = (text = "") => text.replace(/<img[^>]*>/g, "").trim();

const uploadImage = async (file) => {
  const form = new FormData();
  form.append("file", file);

  const res = await apiUpload.post("/upload/image", form);
  return res.data.url;
};
/* ================================================== */

const EditSoalModal = ({ data, onClose, onSuccess }) => {
  const [form, setForm] = useState({
    pertanyaan: data.pertanyaan,
    pilihan_a: data.pilihan_a,
    pilihan_b: data.pilihan_b,
    pilihan_c: data.pilihan_c,
    pilihan_d: data.pilihan_d,
    pilihan_e: data.pilihan_e,
    jawaban_benar: data.jawaban_benar || null,
    pembahasan: data.pembahasan || "",
  });

  /* ===== GAMBAR PERTANYAAN ===== */
  const existingSoalImg = extractImageUrl(data.pertanyaan);
  const [gambarSoal, setGambarSoal] = useState(null);
  const [loadingSoal, setLoadingSoal] = useState(false);

  /* ===== GAMBAR PEMBAHASAN ===== */
  const existingPembahasanImg = extractImageUrl(data.pembahasan);
  const [gambarPembahasan, setGambarPembahasan] = useState(null);
  const [loadingPembahasan, setLoadingPembahasan] = useState(false);

  const [loading, setLoading] = useState(false);

  /* ================= HANDLERS ================= */
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      // Konversi ke null jika opsi default terpilih
      [name]: name === "jawaban_benar" && value === "" ? null : value,
    }));
  };

  /* === Upload gambar pertanyaan === */
  const handleUploadSoal = async () => {
    if (!gambarSoal) return;
    setLoadingSoal(true);

    const url = await uploadImage(gambarSoal);
    setForm((prev) => ({
      ...prev,
      pertanyaan:
        removeImgTag(prev.pertanyaan) +
        `\n<img src="${url}" alt="gambar soal" />\n`,
    }));

    setGambarSoal(null);
    setLoadingSoal(false);
  };

  const resetSoalImage = () => {
    setGambarSoal(null);
    setForm((prev) => ({
      ...prev,
      pertanyaan: removeImgTag(prev.pertanyaan),
    }));
  };

  /* === Upload gambar pembahasan === */
  const handleUploadPembahasan = async () => {
    if (!gambarPembahasan) return;
    setLoadingPembahasan(true);

    const url = await uploadImage(gambarPembahasan);
    setForm((prev) => ({
      ...prev,
      pembahasan:
        removeImgTag(prev.pembahasan) +
        `\n<img src="${url}" alt="gambar pembahasan" />\n`,
    }));

    setGambarPembahasan(null);
    setLoadingPembahasan(false);
  };

  const resetPembahasanImage = () => {
    setGambarPembahasan(null);
    setForm((prev) => ({
      ...prev,
      pembahasan: removeImgTag(prev.pembahasan),
    }));
  };

  /* === SUBMIT === */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Copy object form
      const payload = { ...form };

      // Jika user menghapus jawaban benar
      if (payload.jawaban_benar === null) {
        delete payload.jawaban_benar;
        payload.hapus_jawaban_benar = true;
      }

      console.log("Payload:", payload);

      await Api.put(`/soal-tryout/${data.id_soaltryout}/edit`, payload);

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Gagal update soal");
    } finally {
      setLoading(false);
    }
  };
  /* ============================================== */

  return (
    <SoalShell
      eyebrow="Edit soal"
      title={data.nomor_urut ? `Soal nomor ${data.nomor_urut}` : "Edit Soal"}
      onClose={onClose}
      preview={<SoalPreview no={data.nomor_urut} values={form} />}
      footer={
        <>
          <p className="text-[12px] text-fg-subtle">Gambar baru harus di-upload dulu sebelum disimpan.</p>
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button icon={<FiSave />} onClick={handleSubmit} loading={loading}>
              {loading ? "Menyimpan…" : "Simpan Perubahan"}
            </Button>
          </div>
        </>
      }
    >
      <form onSubmit={(e) => e.preventDefault()}>
        <Section step="01" title="Pertanyaan" aside={<PickImage label="Ganti gambar" onChange={(e) => setGambarSoal(e.target.files[0])} />}>
          <RichText name="pertanyaan" value={form.pertanyaan} onChange={handleChange} minRows={5} placeholder="Tulis pertanyaan…" label="Pertanyaan" />
          {existingSoalImg && !gambarSoal && (
            <ImageCard src={existingSoalImg} name="Gambar saat ini" uploaded={form.pertanyaan.includes("<img")} hint="Gambar dihapus dari teks" onReset={resetSoalImage} />
          )}
          {gambarSoal && (
            <ImageCard
              src={URL.createObjectURL(gambarSoal)}
              name={gambarSoal.name}
              hint="Klik Upload untuk menanam gambar"
              uploading={loadingSoal}
              onUpload={handleUploadSoal}
              onReset={resetSoalImage}
            />
          )}
        </Section>

        <Section step="02" title="Pilihan & kunci jawaban">
          <OpsiEditor values={form} kunci={form.jawaban_benar} onChange={handleChange} />
        </Section>

        <Section step="03" title="Pembahasan" aside={<PickImage label="Ganti gambar" onChange={(e) => setGambarPembahasan(e.target.files[0])} />}>
          <RichText name="pembahasan" value={form.pembahasan} onChange={handleChange} minRows={4} placeholder="Opsional — penjelasan jawaban" label="Pembahasan" />
          {existingPembahasanImg && !gambarPembahasan && (
            <ImageCard src={existingPembahasanImg} name="Gambar saat ini" uploaded={form.pembahasan.includes("<img")} hint="Gambar dihapus dari teks" onReset={resetPembahasanImage} />
          )}
          {gambarPembahasan && (
            <ImageCard
              src={URL.createObjectURL(gambarPembahasan)}
              name={gambarPembahasan.name}
              hint="Klik Upload untuk menanam gambar"
              uploading={loadingPembahasan}
              onUpload={handleUploadPembahasan}
              onReset={resetPembahasanImage}
            />
          )}
        </Section>
      </form>
    </SoalShell>
  );
};

export default EditSoalModal;
