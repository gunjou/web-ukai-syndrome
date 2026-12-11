# Standar UI Admin — Syndrome Ukai

Wajib diikuti setiap halaman admin. Komponen: `src/components/ui` (import `../../components/ui`). Contoh hidup: **/komponen-ui**. Warna: `docs/UI-ROADMAP.md` → Palet. Jangan pakai hex/kelas warna lepas (`bg-blue-500`, `text-gray-700`) di halaman yang sudah dimigrasi.

## 1. Kerangka halaman daftar (wajib)
```jsx
<AdminPage>                       // tinggi = layar, halaman tidak scroll
  <Header />
  <PageHero crumb="Kategori" title="Nama Halaman" meta="ringkasan" actions={<Button>Tambah …</Button>} />
  <PageSheet>
    <Card fill>
      <Toolbar actions={…}> search + filter </Toolbar>
      <DataTable … />             // hanya baris tabel yang scroll
    </Card>
  </PageSheet>
  {modal}
</AdminPage>
```
- `crumb` = nama kategori menu sidebar. `title` = nama menu (bukan "X Ukai Syndrome").
- `meta` = ringkasan dari data yang sudah ada (total, filter aktif). Jangan tambah request baru hanya untuk ringkasan.
- `actions` = maksimal 1 tombol primary (+ boleh 1 secondary / `DropdownMenu` "Lainnya").

## 2. Toolbar (urutan tetap, kiri → kanan)
| Urutan | Komponen | Aturan |
|---|---|---|
| 1 | `SearchInput` | Selalu pertama. `onClear` wajib. Placeholder: "Cari <apa saja yang dicari>…". Lebar `w-full sm:w-80`. |
| 2 | `FilterSelect` | Filter dengan banyak opsi / opsi dari server (batch, kelas, mentor). Label singkat 1 kata. Opsi kosong = "Semua". Lebar `w-full sm:w-auto`. |
| 2 | `SegmentedControl` | Filter 2–4 opsi tetap (status). Label opsi 1 kata. |
| kanan | `actions` | "Reset filter" (ghost) hanya saat ada filter aktif; aksi sekunder (Export) di sini. |

Mobile: search & FilterSelect selebar layar (bertumpuk), SegmentedControl bisa digeser.

## 3. Tabs
`Tabs` untuk berpindah **bagian/isi** halaman yang berbeda (mis. Detail Booster: Peserta, Kelompok, Mentor). Bukan untuk filter data yang sama → pakai `SegmentedControl`. Tampilkan `count` bila tersedia.

## 4. Dropdown
| Kebutuhan | Komponen |
|---|---|
| Pilih nilai di form | `Field` + `Select` (≤ ~15 opsi) atau `react-select` + `reactSelectStyles` (banyak opsi / cari / multi) |
| Filter daftar | `FilterSelect` |
| Ubah status langsung di baris tabel (Open/Hold/Close) | `StatusSelect` — pil berwarna, `options: [{ value, label, tone: success/warning/danger/neutral }]`, `onChange(e)` → `e.target.value`; perubahan tetap lewat `confirm()` bila berdampak |
| Daftar aksi (Export, Cetak, Hapus massal) | `DropdownMenu` (aksi berbahaya `tone: "danger"` di paling bawah) |
| Pilih bulan/periode (`YYYY-MM`) | `MonthPicker` — ‹ Bulan Tahun › + panel grid 12 bulan & "Bulan ini"; `onChange(e)` → `e.target.value`. Jangan `<input type="month">` |
| Tanggal (form & filter 1 hari) | `DatePicker` — gaya Input (`variant="field"`) atau pil toolbar (`variant="pill"`); kalender sama dengan rentang; `onChange(e)` → `e.target.name/value`; `required` tetap divalidasi form. Jangan `<input type="date">` |
| Jam (`HH:MM`) | `TimePicker` — bisa diketik (`0830`, `8.30`, `13:30`; Enter/blur menyimpan, salah → kembali ke nilai lama) atau panel kolom Jam + Menit (ikon jam / ↓) (`step` default 5, check-out `step={1}`); `onChange(e)` → `e.target.name/value`. Jangan `<input type="time">` |
| Filter rentang tanggal | `DateRangePicker` — pil + kalender (klik awal lalu akhir) + preset; `onChange(start, end)`, "" saat dihapus. Jangan 2 `<input type="date">` |

Semua dropdown (`Select`, `FilterSelect`, `DropdownMenu`) memakai panel yang sama: kartu putih membulat polos (tanpa garis/aksen warna), opsi di-hover tersorot `surface`, opsi terpilih teks tebal `fg` + ✓ `accent-dark`. **Merah tidak dipakai untuk status aktif/terpilih** (merah = error/bahaya); filter aktif = `accent-50` + border kuning. Panel muncul lewat portal (tidak terpotong kartu), membuka ke atas bila ruang bawah sempit, > 8 opsi otomatis ada kolom cari. Keyboard: ↑ ↓ Enter Esc. Jangan pakai `<select>` bawaan browser di halaman yang sudah dimigrasi.

## 5. Tabel — `DataTable` (wajib untuk semua daftar)
Kolom didefinisikan sebagai array `columns`:
| Kolom | Aturan |
|---|---|
| No | pertama, `numeric`, `muted` |
| Nama/identitas utama | kedua, `nowrap`, `className: "font-semibold"` |
| Teks sekunder (email) | `muted` |
| Angka/uang/tanggal/no HP | `numeric` atau `className: "tabular-nums"`, rata kanan untuk angka & uang |
| Kategori/status/paket | `Badge` (paket: `paketTone()`) |
| Data sensitif (token) | disamarkan (`blur-sm`), klik untuk salin |
| Kosong | tampilkan `-` |
| Aksi | terakhir, `align: "right"`, `IconButton` dengan `label` (Edit lalu Hapus, Hapus `tone="danger"`) |
- Header: huruf kapital kecil, menempel saat scroll. Kolom bisa urut → `sortable: true` + `sort`/`onSort`.
- Status otomatis: `loading` → LoadingState, `error` → Alert, data kosong → EmptyState (isi `empty.title` + saran).
- `minWidth` sesuai jumlah kolom (7 kolom ≈ 860, 10 kolom ≈ 960); di layar sempit tabel digeser horizontal.
- `Pagination` lewat prop `pagination` (`unit` = nama data: "peserta", "mentor").
- Baris yang perlu dibedakan (mis. jadwal selesai) → prop `rowClassName={(row) => …}` (berlaku di tabel & kartu).

## 6. Tombol
- `primary` (kuning) = aksi utama, satu per area. `secondary` = Batal/aksi biasa. `ghost` = reset/aksi ringan. `danger` = hapus (hanya di dialog konfirmasi). `brand` = jarang, aksi bertema merah.
- Ikon saja → `IconButton` dengan `label` (jadi tooltip + aksesibel). Di baris tabel ukuran default (32px); di toolbar `size="md"` (40px bulat, mis. "Muat ulang").

## 7. Form & modal
- `Field` (label di atas, `hint`/`error` di bawah, `required`) + `Input`/`Select`/`Textarea`/`FileInput`/`Checkbox`/`Radio`/`Switch`.
- Modal baru: `Modal` (judul, isi, footer kanan: Batal secondary + aksi primary). Form lama yang punya judul sendiri: `ModalShell`.
- Hapus/aksi tak bisa dibatalkan: `ConfirmDialog` (halaman lama masih `ConfirmToast` sampai dimigrasi).

### 7a. Modal — aturan wajib
Contoh hidup: `jadwal/modal/` (Reschedule, SwitchMentor, EditGroup, Lampiran, GroupKelas).

| Aspek | Aturan |
|---|---|
| Kerangka | `Modal` (`open`, `onClose`, `title`, `description`, `footer`) untuk modal baru. Form ber-`FormHeader` → `ModalShell` (`size`, `nested`; `bare` bila isi punya header lengket / scroll sendiri / tombol tutup sendiri). Keduanya portal + Esc hanya menutup lapisan teratas. Tidak membuat overlay `fixed inset-0` sendiri. |
| Kepala (satu gaya) | Wajib sama dengan `FormHeader`: kotak ikon kuning + eyebrow (konteks, mis. "Group jadwal") + judul tebal. `Modal` → `icon={<FiX/>} eyebrow="…"`; `ModalShell` → `<FormHeader icon eyebrow title>`. Judul = kata kerja + objek ("Edit Jadwal"); `description` = 1 kalimat dampak. Pengecualian tanpa ikon: `confirm()` saja. |
| Ukuran | `sm` konfirmasi singkat · `md` (default) form ≤ 4 field · `lg` form dengan ringkasan/daftar/pencarian · `xl` tabel lebar / detail berisi banyak bagian · `2xl` detail penuh (Detail Kelompok). |
| Isi | `space-y-4`. Urutan: ringkasan konteks (`JadwalTicket`/`GroupJadwalInfo`) → field (`Field` + input) → catatan dampak (`Alert tone="warning"`). Isi yang panjang → scroll di dalam modal (otomatis). |
| Footer form | Kanan: `Button variant="secondary"` "Batal" lalu `Button` primary (label kata kerja: "Simpan Perubahan", "Tukar Mentor"). Submit via `<form id="form-x">` + `<Button type="submit" form="form-x" loading={…}>`. Teks saat proses: "Menyimpan…". |
| Footer info | Modal yang hanya menampilkan data: satu `Button variant="secondary"` "Tutup". |
| Tutup | Klik latar/Esc/× menutup; saat menyimpan yang tak boleh terputus → `dismissible={!isSubmitting}`. |
| Ringkasan | Jadwal → `JadwalTicket` (blok tanggal + jam + mentor + chip kelas); hasil cari jadwal → `JadwalOption` (DateChip). Data lain → `InfoList rows`. Item terpilih/tujuan → `tone="accent"`. Jangan kotak biru/kuning lepas. |
| Pencarian di modal | `SearchInput` + daftar hasil **inline** (bukan dropdown absolut, agar tak terpotong scroll). Memuat → `SkeletonText`; kosong → teks + saran. |
| Aksi per baris | `IconButton` (Hapus `tone="danger"`); hapus/nonaktif lewat `confirm()` — jangan buat modal hapus sendiri. |
| Pilihan 2–3 opsi | `SegmentedControl`, bukan radio bergaya sendiri. |
| react-select | `styles={{ ...reactSelectStyles, menuPortal: (b) => ({ ...b, zIndex: 80 }) }}` + `menuPortalTarget={document.body}`. |

**Lapisan (z-index) — tetap:** `Modal` z-60 · form/modal yang dibuka dari dalam modal z-70 (`<Modal nested>`) · menu dropdown & preview gambar/peta z-80 · `confirm()`/toast di atas semuanya. Jangan pakai z-[999]/z-[9999].

## 8. Teks & bahasa
Bahasa Indonesia, kalimat pendek. Tombol = kata kerja ("Tambah Peserta", "Simpan"). Pesan kosong = apa yang terjadi + saran ("Coba ubah kata kunci…").

## 9. Responsive (breakpoint tetap)
| Lebar | Perangkat | Navigasi | Daftar data |
|---|---|---|---|
| < 768 | HP | bar atas + drawer | kartu 1 kolom (judul = kolom utama, aksi di pojok, detail label:nilai) |
| 768–1023 | tablet tegak / iPad | bar atas + drawer | kartu 2 kolom |
| 1024–1279 | tablet mendatar / laptop kecil | bar atas + drawer | tabel; padding sel rapat; kolom Aksi menempel kanan saat digeser |
| ≥ 1280 | desktop | sidebar tetap 252px | tabel penuh |
- Semua otomatis dari `AdminPage` + `DataTable`; kolom bisa disembunyikan di kartu dengan `mobile: false`, judul kartu ditentukan `primary: true`.
- Tinggi halaman = layar di semua perangkat; yang scroll hanya daftar (tabel/kartu).
- Target sentuh minimal 32px (IconButton, pagination), kontrol form 40px.

## Loading
- Memuat data/daftar → **skeleton** berbentuk konten (`DataTable` otomatis; tabel manual `TableSkeleton` dengan header asli; teks `SkeletonText`; blok `Skeleton`). `Spinner`/`LoadingState` hanya untuk tombol & aksi singkat.

## Notifikasi & konfirmasi
- `toast.success/error/warning/info(pesan, { autoClose, toastId })` dari `components/ui` (Notify.jsx). Baris kedua (`\n`) = keterangan kecil. Jangan pakai react-toastify / `window.alert`.
- Konfirmasi: `await confirm({ title, message, confirmLabel, tone: "danger"|"warning"|"primary", onConfirm })` → true/false; `onConfirm` async → tombol loading otomatis. Pemanggil lama `ConfirmToast(pesan, onConfirm)` tetap jalan (pakai dialog ini). Jangan pakai `window.confirm`.
- Di file yang punya variabel lokal `confirm`, impor sebagai `confirm as confirmDialog`.
