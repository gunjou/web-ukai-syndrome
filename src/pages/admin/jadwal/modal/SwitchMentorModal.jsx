import React, { useEffect, useRef, useState } from "react";
import { FiRepeat } from "react-icons/fi";
import { AiOutlineSwap } from "react-icons/ai";
import { FiX } from "react-icons/fi";
import { Modal, Button, IconButton, Field, SearchInput, Alert, SkeletonText, toast } from "../../../../components/ui";
import { JadwalTicket, JadwalOption, DateChip } from "./GroupJadwalInfo.jsx";
import Api from "../../../../utils/Api";

const SwitchMentorModal = ({
  setShowModal,
  fetchJadwal,
  selectedJadwal,
  currentPage,
  searchTerm,
  filterKelas,
  limit,
}) => {
  // ========================================================================
  // STATE
  // ========================================================================

  const [jadwal, setJadwal] = useState([]);
  const [selectedJadwal2, setSelectedJadwal2] = useState(null);
  const [searchJadwal, setSearchJadwal] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dropdownRef = useRef(null);

  // ========================================================================
  // SELECTED JADWAL 1
  // ========================================================================

  const selectedJadwal1 = selectedJadwal;

  // ========================================================================
  // FORMAT DATE
  // ========================================================================

  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    const date = new Date(`${tanggal}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return tanggal;
    }

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // ========================================================================
  // FORMAT TIME
  // ========================================================================

  const formatJam = (jam) => {
    if (!jam) return "-";

    return String(jam).slice(0, 5);
  };

  // ========================================================================
  // GET EFFECTIVE DATE
  // ========================================================================

  const getTanggalEfektif = (item) => {
    return item?.tanggal_efektif || item?.tanggal || null;
  };

  // ========================================================================
  // GET EFFECTIVE START TIME
  // ========================================================================

  const getWaktuMulaiEfektif = (item) => {
    return item?.waktu_mulai_efektif || item?.waktu_mulai || null;
  };

  // ========================================================================
  // GET EFFECTIVE END TIME
  // ========================================================================

  const getWaktuSelesaiEfektif = (item) => {
    return item?.waktu_selesai_efektif || item?.waktu_selesai || null;
  };

  // ========================================================================
  // SEARCH JADWAL
  // ========================================================================

  useEffect(() => {
    const keyword = searchJadwal.trim();

    if (keyword.length < 3) {
      setJadwal([]);
      setIsLoading(false);
      setIsDropdownOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        setIsDropdownOpen(true);

        const response = await Api.get("/jadwal", {
          params: {
            search: keyword,
            limit: 50,
          },
        });

        const data = response?.data?.data || [];

        const filteredData = Array.isArray(data)
          ? data.filter(
              (item) =>
                Number(item.id_jadwal) !== Number(selectedJadwal1?.id_jadwal),
            )
          : [];

        setJadwal(filteredData);
      } catch (error) {
        console.error("Gagal mencari jadwal:", error);

        setJadwal([]);

        toast.error(error?.response?.data?.message || "Gagal mencari jadwal.");
      } finally {
        setIsLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchJadwal, selectedJadwal1?.id_jadwal]);

  // ========================================================================
  // CLOSE DROPDOWN WHEN CLICK OUTSIDE
  // ========================================================================

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // ========================================================================
  // HANDLE SEARCH CHANGE
  // ========================================================================

  const handleSearchChange = (event) => {
    const value = event.target.value;

    setSearchJadwal(value);
    setSelectedJadwal2(null);

    if (value.trim().length < 3) {
      setJadwal([]);
      setIsDropdownOpen(false);
      return;
    }

    setIsDropdownOpen(true);
  };

  // ========================================================================
  // HANDLE SELECT JADWAL 2
  // ========================================================================

  const handleSelectJadwal = (item) => {
    setSelectedJadwal2(item);
    setSearchJadwal("");
    setJadwal([]);
    setIsDropdownOpen(false);
  };

  // ========================================================================
  // HANDLE CLEAR JADWAL 2
  // ========================================================================

  const handleClearJadwal2 = () => {
    setSelectedJadwal2(null);
    setSearchJadwal("");
    setJadwal([]);
    setIsDropdownOpen(false);
  };

  // ========================================================================
  // HANDLE SUBMIT
  // ========================================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedJadwal1?.id_jadwal) {
      toast.warning("Jadwal pertama tidak ditemukan.");
      return;
    }

    if (!selectedJadwal2?.id_jadwal) {
      toast.warning("Silakan pilih jadwal kedua terlebih dahulu.");
      return;
    }

    if (
      Number(selectedJadwal1.id_jadwal) === Number(selectedJadwal2.id_jadwal)
    ) {
      toast.warning("Jadwal tidak boleh sama.");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload = {
        id_jadwal_1: Number(selectedJadwal1.id_jadwal),
        id_jadwal_2: Number(selectedJadwal2.id_jadwal),
      };

      await Api.patch("/jadwal/switch-mentor", payload);

      toast.success("Mentor berhasil ditukar.");

      setShowModal(false);

      if (fetchJadwal) {
        fetchJadwal(currentPage, searchTerm, filterKelas, limit);
      }
    } catch (error) {
      console.error("Gagal menukar mentor:", error);

      toast.error(
        error?.response?.data?.message ||
          "Gagal menukar mentor. Silakan coba lagi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const waktu = (item) => `${formatJam(getWaktuMulaiEfektif(item))} – ${formatJam(getWaktuSelesaiEfektif(item))}`;
  const ringkas = (item) => `${item.nama_kelas || "-"} · ${formatTanggal(getTanggalEfektif(item))} · ${waktu(item)}`;

  const SwapCard = ({ title, item }) => (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
      <DateChip tanggal={getTanggalEfektif(item)} />
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[.12em] text-fg-subtle">{title}</p>
        <p className="mt-0.5 font-semibold text-fg">{item.nama_mentor || "-"}</p>
        <p className="mt-0.5 text-xs tabular-nums text-fg-muted">{ringkas(item)}</p>
      </div>
    </div>
  );

  return (
    <Modal icon={<FiRepeat />} eyebrow="Jadwal"
      open
      onClose={() => setShowModal(false)}
      dismissible={!isSubmitting}
      size="lg"
      title="Tukar Mentor"
      description="Pilih jadwal lain untuk menukar mentor dengan jadwal ini."
      footer={
        <>
          <Button variant="secondary" onClick={() => setShowModal(false)} disabled={isSubmitting}>Batal</Button>
          <Button
            type="submit"
            form="form-switch-mentor"
            icon={<AiOutlineSwap />}
            loading={isSubmitting}
            disabled={!selectedJadwal1 || !selectedJadwal2 || isSubmitting}
          >
            {isSubmitting ? "Menukar…" : "Tukar Mentor"}
          </Button>
        </>
      }
    >
      <form id="form-switch-mentor" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Jadwal pertama">
          {selectedJadwal1 ? (
            <JadwalTicket
              tanggal={getTanggalEfektif(selectedJadwal1)}
              mulai={formatJam(getWaktuMulaiEfektif(selectedJadwal1))}
              selesai={formatJam(getWaktuSelesaiEfektif(selectedJadwal1))}
              mentor={selectedJadwal1.nama_mentor}
              names={selectedJadwal1.nama_kelas ? [selectedJadwal1.nama_kelas] : []}
              tipe={selectedJadwal1.type_pertemuan}
            />
          ) : (
            <Alert tone="danger" title="Data jadwal tidak ditemukan." />
          )}
        </Field>

        <Field label="Jadwal kedua" required hint={!selectedJadwal2 && searchJadwal.trim().length < 3 ? "Ketik minimal 3 karakter untuk mencari jadwal." : undefined}>
          <div ref={dropdownRef}>
            {selectedJadwal2 ? (
              <div className="flex items-center gap-3 rounded-xl border border-accent/50 bg-accent-50 px-3 py-2.5">
                <DateChip tanggal={getTanggalEfektif(selectedJadwal2)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-fg">{selectedJadwal2.nama_mentor || "-"}</p>
                  <p className="mt-0.5 truncate text-xs tabular-nums text-fg-muted">{ringkas(selectedJadwal2)}</p>
                </div>
                <IconButton label="Ganti jadwal" onClick={handleClearJadwal2} disabled={isSubmitting}>
                  <FiX />
                </IconButton>
              </div>
            ) : (
              <div className="space-y-2">
                <SearchInput
                  value={searchJadwal}
                  onChange={handleSearchChange}
                  onClear={handleClearJadwal2}
                  onFocus={() => {
                    if (searchJadwal.trim().length >= 3) setIsDropdownOpen(true);
                  }}
                  disabled={isSubmitting}
                  placeholder="Cari mentor, kelas, topik, atau catatan…"
                  aria-label="Cari jadwal kedua"
                  className="w-full"
                />
                {isDropdownOpen && searchJadwal.trim().length >= 3 && (
                  <div className="max-h-72 overflow-y-auto rounded-xl border border-line">
                    {isLoading ? (
                      <div className="p-3"><SkeletonText lines={3} /></div>
                    ) : jadwal.length > 0 ? (
                      jadwal.map((item) => (
                        <JadwalOption key={item.id_jadwal} tanggal={getTanggalEfektif(item)} onClick={() => handleSelectJadwal(item)}>
                          <p className="truncate font-semibold text-fg">{item.nama_mentor || "-"}</p>
                          <p className="truncate text-xs tabular-nums text-fg-muted">{ringkas(item)}</p>
                        </JadwalOption>
                      ))
                    ) : (
                      <p className="px-3 py-4 text-center text-sm text-fg-muted">Jadwal tidak ditemukan. Coba kata kunci lain.</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </Field>

        {selectedJadwal1 && selectedJadwal2 && (
          <div className="rounded-xl border border-accent/50 bg-accent-50 p-3">
            <p className="text-sm font-bold text-fg">Konfirmasi pertukaran</p>
            <p className="mb-3 text-xs text-fg-muted">Mentor kedua jadwal akan saling ditukar.</p>
            <div className="grid items-center gap-2 md:grid-cols-[1fr_auto_1fr]">
              <SwapCard title="Jadwal 1" item={selectedJadwal1} />
              <AiOutlineSwap size={22} className="mx-auto rotate-90 text-accent-dark md:rotate-0" />
              <SwapCard title="Jadwal 2" item={selectedJadwal2} />
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};

export default SwitchMentorModal;
