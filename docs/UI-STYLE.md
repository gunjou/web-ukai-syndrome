# Style Guide Admin — Syndrome Ukai (untuk handoff model berikutnya)

Baca ini + `docs/UI-STANDARD.md` (aturan pakai komponen) sebelum menyentuh UI. Roadmap & status: `docs/UI-ROADMAP.md`.

## Prinsip (keputusan user, jangan dilanggar)
- **Restyle saja** — logika, handler, API, state tidak boleh berubah. Cara: bungkus/ganti markup, pertahankan API (`value`, `onChange(e)`, `<option>`).
- **Tanpa AI slop**: tidak ada gradien dekoratif, garis aksen warna (atas/samping), glow, emoji, ikon berlebihan. Polos, rapi, enterprise.
- **Merah ≠ status aktif/terpilih** (merah terkesan error). Aktif/terpilih = teks gelap tebal, sorot `surface`, kuning lembut (`accent-50` + border kuning), ✓ `accent-dark`.
- Gaya App Store & gold-premium **ditolak**. Yang dipakai: **Style 2 "bingkai brand"**.

## Identitas
- Font: **Plus Jakarta Sans** 400–800 (Google Fonts di `public/index.html`, kelas `.admin-page`).
- Logo: `src/assets/logo-syndrome.svg` (dari v2-landing, `fill=currentColor`), polos tanpa tile. Nama brand: **"Syndrome Ukai"** (urutan ini).
- Watermark logo putih opacity .07 di pojok sidebar/hero — user suka, pertahankan.

## Palet (tailwind.config.js, sumber: `../v2-landing-ukaisyndrome/src/styles/index.css`, flat)
| Token | Hex | Pakai |
|---|---|---|
| brand / brand-dark | #a11d1d / #531d1d | sidebar, hero, identitas — bukan status |
| brand-100 / brand-50 | #f9dede / #fdf3f3 | jarang |
| accent / hover / dark / 50 | #eab308 / #facc15 / #a16207 / #fefbe8 | tombol primary, menu aktif, filter aktif, ✓ |
| ink / fg | #1f1a1a | teks utama, teks di atas kuning |
| fg-muted / fg-subtle | #5f5755 / #736b68 | teks sekunder / label |
| surface / line | #f7f6f5 / #e9e6e3 | latar sheet, hover / border |
| success / info / danger / warning (+50) | #16a34a / #2673c0 / #d02a3a / #c9690c | status & Badge |
- Teks di atas merah: `#f3dada`/putih. **Teks putih di atas kuning dilarang** (kontras 1.9:1).
- Focus ring global: outline 2px `#1c80f0` (`src/styles/index.css`).

## Layout "bingkai brand"
- Sidebar merah 252px + hero merah = satu bingkai berbentuk L; sheet terang (`surface`, sudut kiri-atas membulat) dengan kartu yang menimpa hero (`-mt-12`).
- Kategori menu sidebar: label kecil kapital pudar, jelas tidak bisa diklik. Menu aktif: pill kuning teks gelap, hover tetap kuning.
- Halaman = tinggi layar (`h-[100dvh]`), hanya daftar yang scroll.
- CSS penting (`src/styles/index.css`): `body.has-admin-sidebar` (diset Header), padding-left 252px ≥1280px pada `#root > div`, `:where(...)` flow-root (spesifisitas 0 — jangan diubah, memperbaiki margin-collapse).
- Halaman baru admin wajib masuk `isAdminRoute` di `src/app/App.js` (font + kelas `.admin-page`).

## Breakpoint
<768 HP: bar atas + drawer, data kartu 1 kolom · 768–1023 tablet tegak: kartu 2 kolom · 1024–1279: drawer, tabel rapat, kolom Aksi sticky kanan · ≥1280: sidebar tetap, tabel penuh. Semua otomatis lewat `AdminPage` + `DataTable`.

## Komponen (`src/components/ui`, katalog hidup `/komponen-ui`)
- `Layout.jsx`: AdminPage, PageHero, PageSheet, Card, CardHeader, Toolbar, Tabs, StatCard
- `Form.jsx`: Field, Input, Textarea, **Select** (listbox custom), SearchInput, **FilterSelect** (pil), SegmentedControl, Checkbox, Radio, Switch, FileInput, reactSelectStyles
- `Dropdown.jsx`: Listbox (portal, flip ke atas, cari otomatis >8 opsi, keyboard ↑↓ Enter Esc) — dasar Select/FilterSelect
- `Table.jsx`: **DataTable** (kolom deklaratif, loading/error/empty, kartu di mobile, sort, pagination), Table/Th/Td/Tr, Pagination
- `DatePicker.jsx` (DatePicker, DateRangePicker, TimePicker) & `MonthPicker.jsx`: satu kalender/panel portal untuk semua isian waktu; tidak ada lagi `<input type="date|time|month">`.
- `Button.jsx`, `Feedback.jsx` (Badge, paketTone, Alert, Spinner, LoadingState, EmptyState, Skeleton), `Overlay.jsx` (Modal `icon/eyebrow/nested`, ConfirmDialog, ModalShell `nested/bare`, DropdownMenu); kartu jadwal di `features/jadwal/components/GroupJadwalInfo.jsx` (JadwalTicket, JadwalOption, DateChip, TargetChips)
- Panel dropdown standar: kartu putih polos, `rounded-2xl`, bayangan netral, hover `surface`, terpilih tebal + ✓ `accent-dark`.

## Gaya modal & kartu jadwal (DIKUNCI 2026-12-11 — jangan buat variasi)
- **Kepala modal:** kotak ikon 48px `rounded-2xl bg-accent-50 text-accent-dark` + eyebrow `11px bold uppercase tracking-[.14em] text-fg-subtle` + judul `text-xl font-extrabold` + deskripsi `13px text-fg-muted`. `Modal icon={<Fi… />} eyebrow="…"`; form lama: `ModalShell` + `FormHeader` (tampilan sama). Ikon dari `react-icons/fi`.
- **Eyebrow = konteks**, judul = aksi: "Group jadwal / Reschedule Jadwal", "Tukar jadwal / Request #84".
- **Rangka:** padding 24px (`px-6`), footer kanan: Batal (secondary) + aksi utama (primary, kuning); info saja → "Tutup". Lapisan: 60 / 70 (`nested`) / 80.
- **Kartu jadwal (`JadwalTicket`):** blok tanggal kiri (hari kecil `accent-dark`, tanggal besar extrabold, bulan+tahun) dipisah garis putus-putus; kanan: jam besar + badge tipe (ONLINE biru `info`, OFFLINE merah `brand`), avatar inisial `bg-brand-dark text-[#f3dada]`, label eyebrow + chip kelas. Tujuan/terpilih: `tone="accent"` (latar kuning lembut). Pratinjau form: `preview` (teks "belum dipilih", avatar putus-putus).
- **Baris hasil cari:** `JadwalOption` = `DateChip` (44px, tgl + bulan) + nama tebal + ringkasan kecil.
- **Dua sisi (tukar):** dua kartu berdampingan, ikon tukar bulat kuning di tengah (diputar vertikal di HP); sisi tujuan beraksen.
- **Riwayat/log:** timeline vertikal (garis `border-line`, titik warna = makna status) — bukan tabel.
- **Chip:** `rounded-full border-line bg-white text-xs`; maksimal 6 + tombol teks "+N lainnya" (`accent-dark`).
- **Catatan/alasan:** blok `rounded-2xl bg-surface` + eyebrow ber-ikon; kosong → "Tidak ada" (abu).
- **Avatar inisial:** buang gelar depan (apt./dr.), 2 huruf.

## Cara migrasi satu halaman (resep)
1. Bungkus: `AdminPage > Header + PageHero + PageSheet > Card fill > Toolbar + DataTable` (lihat `DaftarPeserta.jsx` sebagai contoh acuan).
2. Pindahkan judul/aksi lama ke PageHero; ringkasan dari data yang sudah ada.
3. Ganti tabel manual → `columns` DataTable; render sel lama dipindah ke `render` apa adanya.
4. Ganti `<select>`/input pencarian → FilterSelect/SearchInput (API sama).
5. Modal → `Modal` dengan `icon`/`eyebrow` (atau `ModalShell` + `FormHeader`), ikuti § Gaya modal.
6. Cek di Chrome 1440 & ~820 & ~606 (jendela tidak bisa lebih kecil; HP asli via DevTools). Lint: `npx eslint` (config react-app).

## Jebakan yang pernah terjadi
- Kunci warna duplikat di tailwind.config menimpa token baru.
- `w-full` bawaan controlClass menang → pakai `!w-auto` bila perlu kontrol sempit.
- Card `overflow-hidden` memotong dropdown → Listbox pakai portal.
- Hot reload CSS kadang basi — reload penuh halaman.

## Halaman login
- Mengikuti gaya v2-landing (gaya saja, kode tidak disalin): latar `brand` + pola titik memudar, logo + "Syndrome Ukai", kartu putih `rounded-xl` berkepala "etiket" (label kecil kapital `accent-dark` + garis putus), tombol kuning `rounded-lg`. Satu layar tanpa scroll (`h-dvh`).
- Isian email+password = satu grup bertumpuk; fokus = cincin kuning pada bingkai + label/ikon baris aktif `accent-dark`. **Tanpa** garis aksen di samping, tanpa jam/hiasan. Font Plus Jakarta Sans dipasang langsung (login di luar `.admin-page`). Copyright: "Outlook Project".
