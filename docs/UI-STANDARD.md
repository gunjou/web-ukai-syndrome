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
| Daftar aksi (Export, Cetak, Hapus massal) | `DropdownMenu` (aksi berbahaya `tone: "danger"` di paling bawah) |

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

## 6. Tombol
- `primary` (kuning) = aksi utama, satu per area. `secondary` = Batal/aksi biasa. `ghost` = reset/aksi ringan. `danger` = hapus (hanya di dialog konfirmasi). `brand` = jarang, aksi bertema merah.
- Ikon saja → `IconButton` dengan `label` (jadi tooltip + aksesibel).

## 7. Form & modal
- `Field` (label di atas, `hint`/`error` di bawah, `required`) + `Input`/`Select`/`Textarea`/`FileInput`/`Checkbox`/`Radio`/`Switch`.
- Modal baru: `Modal` (judul, isi, footer kanan: Batal secondary + aksi primary). Form lama yang punya judul sendiri: `ModalShell`.
- Hapus/aksi tak bisa dibatalkan: `ConfirmDialog` (halaman lama masih `ConfirmToast` sampai dimigrasi).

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
