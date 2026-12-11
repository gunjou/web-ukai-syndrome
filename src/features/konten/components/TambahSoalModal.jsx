import React, { useState } from "react";
import { FiSave } from "react-icons/fi";
import { Button } from "../../../components/ui";
import { SoalShell, Section, PickImage, ImageCard, OpsiEditor, SoalPreview, inputClass, RichText } from "./SoalEditorParts.jsx";
import Api from "../../../services/Api";
import apiUpload from "../../../services/ApiUpload";

const removeImgTag = (text) => text.replace(/<img[^>]*>/g, "").trim();

const uploadImage = async (file) => {
  const form = new FormData();
  form.append("file", file);

  const res = await apiUpload.post("/upload/image", form);
  return res.data.url;
};

const TambahSoalModal = ({ idTryout, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    nomor_urut: "",
    pertanyaan: "",
    pilihan_a: "",
    pilihan_b: "",
    pilihan_c: "",
    pilihan_d: "",
    pilihan_e: "",
    jawaban_benar: null,
    pembahasan: "",
  });

  const [uploadingSoal, setUploadingSoal] = useState(false);
  const [uploadingPembahasan, setUploadingPembahasan] = useState(false);
  const [gambar, setGambar] = useState(null); // Gambar untuk pertanyaan
  const [gambarPembahasan, setGambarPembahasan] = useState(null); // Gambar untuk pembahasan
  const [gambarUrl, setGambarUrl] = useState("");
  const [gambarPembahasanUrl, setGambarPembahasanUrl] = useState("");

  const [loading, setLoading] = useState(false);

  const handleResetGambar = () => {
    setGambar(null);
    setUploadingSoal(false);

    setFormData((prev) => ({
      ...prev,
      pertanyaan: removeImgTag(prev.pertanyaan),
    }));
  };

  const handleResetGambarPembahasan = () => {
    setGambarPembahasan(null);
    setUploadingPembahasan(false);

    setFormData((prev) => ({
      ...prev,
      pembahasan: removeImgTag(prev.pembahasan),
    }));
  };

  // Change handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "jawaban_benar" && value === "" ? null : value,
    }));
  };

  // Upload gambar untuk pertanyaan
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) setGambar(file);
  };

  // Upload gambar untuk pembahasan
  const handlePembahasanImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) setGambarPembahasan(file);
  };

  const handleUploadGambar = async () => {
    if (!gambar) return;

    try {
      setUploadingSoal(true);
      const url = await uploadImage(gambar);

      setFormData((prev) => ({
        ...prev,
        pertanyaan:
          prev.pertanyaan + `\n<img src="${url}" alt="gambar soal" />\n`,
      }));
    } finally {
      setUploadingSoal(false);
    }
  };

  const handleUploadGambarPembahasan = async () => {
    if (!gambarPembahasan) return;

    try {
      setUploadingPembahasan(true);
      const url = await uploadImage(gambarPembahasan);

      setFormData((prev) => ({
        ...prev,
        pembahasan:
          prev.pembahasan + `\n<img src="${url}" alt="gambar pembahasan" />\n`,
      }));
    } finally {
      setUploadingPembahasan(false);
    }
  };

  const disableSubmit =
    loading ||
    (gambar && !formData.pertanyaan.includes("<img")) ||
    (gambarPembahasan && !formData.pembahasan.includes("<img"));

  // Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        id_tryout: idTryout,
        nomor_urut: formData.nomor_urut,
        pertanyaan: formData.pertanyaan,
        pilihan_a: formData.pilihan_a,
        pilihan_b: formData.pilihan_b,
        pilihan_c: formData.pilihan_c,
        pilihan_d: formData.pilihan_d,
        pilihan_e: formData.pilihan_e,
        pembahasan: formData.pembahasan,
      };

      if (formData.jawaban_benar !== null) {
        payload.jawaban_benar = formData.jawaban_benar;
      }

      await Api.post("/soal-tryout", payload);

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Gagal menambahkan soal:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SoalShell
      eyebrow="Tambah soal manual"
      title={formData.nomor_urut ? `Soal nomor ${formData.nomor_urut}` : "Soal baru"}
      onClose={onClose}
      preview={<SoalPreview no={formData.nomor_urut} values={formData} />}
      footer={
        <>
          <p className="text-[12px] text-fg-subtle">Gambar harus di-upload dulu sebelum soal disimpan.</p>
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button icon={<FiSave />} onClick={handleSubmit} disabled={disableSubmit} loading={loading}>
              {loading ? "Menyimpan…" : "Simpan Soal"}
            </Button>
          </div>
        </>
      }
    >
      <form onSubmit={(e) => e.preventDefault()}>
        <Section step="01" title="Pertanyaan" aside={<PickImage onChange={handleImageSelect} />}>
          <div className="mb-3 flex items-center gap-3">
            <label htmlFor="nomor_urut" className="text-[13px] font-semibold text-fg">
              Nomor urut
            </label>
            <input id="nomor_urut" type="number" name="nomor_urut" value={formData.nomor_urut} onChange={handleChange} required className={`${inputClass} !w-24 font-mono`} />
          </div>
          <RichText name="pertanyaan" value={formData.pertanyaan} onChange={handleChange} minRows={4} placeholder="Tulis pertanyaan…" label="Pertanyaan" />
          {gambar && (
            <ImageCard
              src={URL.createObjectURL(gambar)}
              name={gambar?.name}
              hint="Klik Upload sebelum menyimpan soal"
              uploading={uploadingSoal}
              uploaded={formData.pertanyaan.includes("<img")}
              onUpload={handleUploadGambar}
              onReset={handleResetGambar}
            />
          )}
        </Section>

        <Section step="02" title="Pilihan & kunci jawaban">
          <OpsiEditor values={formData} kunci={formData.jawaban_benar} onChange={handleChange} required />
        </Section>

        <Section step="03" title="Pembahasan" aside={<PickImage onChange={handlePembahasanImageSelect} />}>
          <RichText name="pembahasan" value={formData.pembahasan} onChange={handleChange} minRows={3} placeholder="Opsional — penjelasan jawaban" label="Pembahasan" />
          {gambarPembahasan && (
            <ImageCard
              src={URL.createObjectURL(gambarPembahasan)}
              name={gambarPembahasan?.name}
              hint="Klik Upload sebelum menyimpan soal"
              uploading={uploadingPembahasan}
              uploaded={formData.pembahasan.includes("<img")}
              onUpload={handleUploadGambarPembahasan}
              onReset={handleResetGambarPembahasan}
            />
          )}
        </Section>
      </form>
    </SoalShell>
  );
};

export default TambahSoalModal;
