import React, { useEffect, useState } from "react";
import { FiUserPlus, FiUserMinus } from "react-icons/fi";
import {
  Button, IconButton, SearchInput, FormHeader, Table, Th, Td, Tr, EmptyState, Skeleton, skeletonWidth, ModalShell
} from "../../../components/ui";
import { toast } from "../../../components/ui/Notify";
import Api from "../../../services/Api.jsx";
import { ConfirmToast } from "../../../components/ui/ConfirmToast.jsx";
import { getErrorMessage } from "../boosterShared";

/**
 * Daftar anggota + pemilih "peserta tersedia" (pilih banyak lalu tambahkan).
 * Dipakai untuk peserta booster dan anggota kelompok booster.
 * - rows: anggota saat ini; rowIdKey: id baris relasi untuk DELETE
 * - tersediaUrl / assignUrl / deleteUrl(row): endpoint
 * - pindahKey: field "<nama tempat saat ini>" pada peserta tersedia (akan dipindah)
 */
const AnggotaPanel = ({
  label,
  rows,
  rowIdKey,
  showKelas = false,
  tersediaUrl,
  assignUrl,
  deleteUrl,
  pindahKey,
  pindahLabel,
  onChanged,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [tersedia, setTersedia] = useState([]);
  const [isLoadingTersedia, setIsLoadingTersedia] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    if (!showPicker) return undefined;
    let isCurrentRequest = true;
    const timeoutId = setTimeout(async () => {
      setIsLoadingTersedia(true);
      try {
        const query = searchInput.trim()
          ? `?search=${encodeURIComponent(searchInput.trim())}`
          : "";
        const response = await Api.get(`${tersediaUrl}${query}`);
        if (isCurrentRequest) setTersedia(response.data?.data || []);
      } catch (requestError) {
        console.error("Gagal memuat peserta tersedia:", requestError);
        if (isCurrentRequest) toast.error(getErrorMessage(requestError, "Gagal memuat peserta tersedia."));
      } finally {
        if (isCurrentRequest) setIsLoadingTersedia(false);
      }
    }, 300);
    return () => {
      isCurrentRequest = false;
      clearTimeout(timeoutId);
    };
  }, [showPicker, searchInput, tersediaUrl]);

  const toggleSelected = (id) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));

  const closePicker = () => {
    setShowPicker(false);
    setSelectedIds([]);
    setSearchInput("");
  };

  const handleAssign = async () => {
    if (selectedIds.length === 0) return;
    setIsAssigning(true);
    try {
      await Api.post(assignUrl, { id_peserta: selectedIds });
      toast.success(`${selectedIds.length} peserta berhasil ditambahkan ke ${label}.`);
      closePicker();
      onChanged();
    } catch (requestError) {
      console.error("Gagal menambahkan peserta:", requestError);
      toast.error(getErrorMessage(requestError, "Gagal menambahkan peserta."));
    } finally {
      setIsAssigning(false);
    }
  };

  const handleDelete = (row) => {
    ConfirmToast(`Keluarkan "${row.nama}" dari ${label}?`, async () => {
      try {
        await Api.delete(deleteUrl(row));
        toast.success("Peserta berhasil dikeluarkan.");
        onChanged();
      } catch (requestError) {
        console.error("Gagal mengeluarkan peserta:", requestError);
        toast.error(getErrorMessage(requestError, "Gagal mengeluarkan peserta."));
      }
    });
  };

  // shortcut: render dibatasi agar ribuan peserta batch tidak memperlambat modal; persempit lewat pencarian
  const MAX_TAMPIL = 200;
  const tersediaTampil = tersedia.slice(0, MAX_TAMPIL);

  const pindahCount = tersedia.filter(
    (item) => selectedIds.includes(item.id_peserta) && item[pindahKey]
  ).length;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-fg-muted">
          <span className="font-mono font-bold text-fg">{rows.length}</span> peserta
        </p>
        <Button icon={<FiUserPlus />} onClick={() => setShowPicker(true)}>
          Tambah Peserta
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-line">
        <Table maxHeight="55vh">
          <thead>
            <tr>
              <Th align="center" className="w-12">No</Th>
              <Th>Nama</Th>
              <Th>Email</Th>
              {showKelas && <Th>Kelas</Th>}
              <Th align="right">Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 &&
              rows.map((row, index) => (
                <Tr key={row[rowIdKey]}>
                  <Td muted className="text-center tabular-nums">{index + 1}</Td>
                  <Td className="font-semibold">{row.nama}</Td>
                  <Td muted>{row.email || "-"}</Td>
                  {showKelas && <Td>{row.nama_kelas || "-"}</Td>}
                  <Td className="text-right">
                    <IconButton label={`Keluarkan ${row.nama}`} tone="danger" onClick={() => handleDelete(row)}>
                      <FiUserMinus />
                    </IconButton>
                  </Td>
                </Tr>
              ))}
          </tbody>
        </Table>
        {rows.length === 0 && <EmptyState title="Belum ada peserta" description="Klik Tambah Peserta untuk memasukkan peserta." />}
      </div>

      {showPicker && (
        <ModalShell bare size="lg" onClose={() => !isAssigning && setShowPicker(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="anggota-picker-title" className="flex min-h-0 flex-1 flex-col">
            <div className="px-6 pt-6">
              <span id="anggota-picker-title" className="sr-only">
                Tambah Peserta ke {label}
              </span>
              <FormHeader icon={<FiUserPlus size={22} />} eyebrow="Tambah peserta" title={`Ke ${label}`} description="Centang peserta yang ingin dimasukkan." />
              <SearchInput
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onClear={() => setSearchInput("")}
                placeholder="Cari nama / email / kelas..."
                aria-label="Cari peserta tersedia"
                className="mb-3"
              />
            </div>
            <div className="mx-6 min-h-0 flex-1 overflow-y-auto rounded-xl border border-line">
              {isLoadingTersedia ? (
                <div className="space-y-3 p-4">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-4 w-4 rounded" />
                      <Skeleton className={`h-3.5 ${skeletonWidth(i)}`} />
                    </div>
                  ))}
                </div>
              ) : tersedia.length === 0 ? (
                <EmptyState title="Tidak ada peserta tersedia" />
              ) : (
                tersediaTampil.map((item) => {
                  const checked = selectedIds.includes(item.id_peserta);
                  return (
                    <label
                      key={item.id_peserta}
                      className={`flex cursor-pointer items-start gap-3 border-b border-[#f1eeeb] px-4 py-2.5 text-sm transition-colors last:border-0 ${
                        checked ? "bg-accent-50" : "hover:bg-surface"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelected(item.id_peserta)}
                        className="mt-0.5 h-4 w-4 cursor-pointer accent-[#a16207]"
                      />
                      <span className="min-w-0">
                        <span className="font-semibold text-fg">{item.nama}</span> <span className="text-fg-subtle">{item.email}</span>
                        {item.nama_kelas && <span className="block text-xs text-fg-muted">{item.nama_kelas}</span>}
                        {item[pindahKey] && (
                          <span className="mt-0.5 block text-xs font-medium text-warning">
                            {pindahLabel}: {item[pindahKey]} (akan dipindahkan)
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })
              )}
            </div>
            <div className="space-y-1 px-6 pt-2">
              {tersedia.length > MAX_TAMPIL && (
                <p className="text-xs text-fg-subtle">
                  Menampilkan {MAX_TAMPIL} dari {tersedia.length} peserta. Gunakan pencarian untuk mempersempit.
                </p>
              )}
              {pindahCount > 0 && (
                <p className="text-xs font-medium text-warning">
                  {pindahCount} peserta terpilih akan dipindahkan dari {pindahLabel.toLowerCase()} lamanya.
                </p>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4">
              <p className="text-[13px] text-fg-muted">
                <span className="font-mono font-bold text-fg">{selectedIds.length}</span> dipilih
              </p>
              <div className="ml-auto flex gap-2">
                <Button variant="secondary" onClick={closePicker} disabled={isAssigning}>
                  Batal
                </Button>
                <Button onClick={handleAssign} loading={isAssigning} disabled={selectedIds.length === 0}>
                  {isAssigning ? "Menyimpan…" : "Tambahkan"}
                </Button>
              </div>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  );
};

export default AnggotaPanel;
