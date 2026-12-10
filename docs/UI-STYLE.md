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

## Palet (tailwind.config.js, sumber: `../v2-landing-ukaisyndrome/src/index.css`, flat)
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
- Focus ring global: outline 2px `#1c80f0` (`src/index.css`).

## Layout "bingkai brand"
- Sidebar merah 252px + hero merah = satu bingkai berbentuk L; sheet terang (`surface`, sudut kiri-atas membulat) dengan kartu yang menimpa hero (`-mt-12`).
- Kategori menu sidebar: label kecil kapital pudar, jelas tidak bisa diklik. Menu aktif: pill kuning teks gelap, hover tetap kuning.
- Halaman = tinggi layar (`h-[100dvh]`), hanya daftar yang scroll.
- CSS penting (`src/index.css`): `body.has-admin-sidebar` (diset Header), padding-left 252px ≥1280px pada `#root > div`, `:where(...)` flow-root (spesifisitas 0 — jangan diubah, memperbaiki margin-collapse).
- Halaman baru admin wajib masuk `isAdminRoute` di `src/App.js` (font + kelas `.admin-page`).

## Breakpoint
<768 HP: bar atas + drawer, data kartu 1 kolom · 768–1023 tablet tegak: kartu 2 kolom · 1024–1279: drawer, tabel rapat, kolom Aksi sticky kanan · ≥1280: sidebar tetap, tabel penuh. Semua otomatis lewat `AdminPage` + `DataTable`.

## Komponen (`src/components/ui`, katalog hidup `/komponen-ui`)
- `Layout.jsx`: AdminPage, PageHero, PageSheet, Card, CardHeader, Toolbar, Tabs, StatCard
- `Form.jsx`: Field, Input, Textarea, **Select** (listbox custom), SearchInput, **FilterSelect** (pil), SegmentedControl, Checkbox, Radio, Switch, FileInput, reactSelectStyles
- `Dropdown.jsx`: Listbox (portal, flip ke atas, cari otomatis >8 opsi, keyboard ↑↓ Enter Esc) — dasar Select/FilterSelect
- `Table.jsx`: **DataTable** (kolom deklaratif, loading/error/empty, kartu di mobile, sort, pagination), Table/Th/Td/Tr, Pagination
- `Button.jsx`, `Feedback.jsx` (Badge, paketTone, Alert, Spinner, LoadingState, EmptyState, Skeleton), `Overlay.jsx` (Modal, ConfirmDialog, ModalShell untuk form lama, DropdownMenu)
- Panel dropdown standar: kartu putih polos, `rounded-2xl`, bayangan netral, hover `surface`, terpilih tebal + ✓ `accent-dark`.

## Cara migrasi satu halaman (resep)
1. Bungkus: `AdminPage > Header + PageHero + PageSheet > Card fill > Toolbar + DataTable` (lihat `DaftarPeserta.jsx` sebagai contoh acuan).
2. Pindahkan judul/aksi lama ke PageHero; ringkasan dari data yang sudah ada.
3. Ganti tabel manual → `columns` DataTable; render sel lama dipindah ke `render` apa adanya.
4. Ganti `<select>`/input pencarian → FilterSelect/SearchInput (API sama).
5. Modal lama → `ModalShell` (perilaku tutup sama).
6. Cek di Chrome 1440 & ~820 & ~606 (jendela tidak bisa lebih kecil; HP asli via DevTools). Lint: `npx eslint` (config react-app).

## Jebakan yang pernah terjadi
- Kunci warna duplikat di tailwind.config menimpa token baru.
- `w-full` bawaan controlClass menang → pakai `!w-auto` bila perlu kontrol sempit.
- Card `overflow-hidden` memotong dropdown → Listbox pakai portal.
- Hot reload CSS kadang basi — reload penuh halaman.
