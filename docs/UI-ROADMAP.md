# Roadmap Perbaikan UI/UX — web-ukai-syndrome (admin)

Prinsip: **hanya style**. Tidak mengubah handler, state, API call, route, validasi, atau urutan alur. Setiap fase bisa dirilis sendiri dan dicek visual per halaman.

Acuan (pola yang sudah teruji di sistem enterprise, bukan selera):
- IBM Carbon & Atlassian Design System — tabel data padat, hierarki tombol, navigasi samping berkelompok.
- Shopify Polaris — warna berdasarkan makna (critical/warning/success), satu aksi utama per halaman.
- GOV.UK Design System — label jelas, pesan error di dekat field, teks bahasa sederhana.
- WCAG 2.2 AA — kontras 4.5:1, fokus keyboard terlihat, target klik ≥ 24px, ikon wajib punya label.

## Kondisi sekarang (temuan)
| # | Masalah | Bukti |
|---|---------|-------|
| 1 | 18 menu tombol di header, membungkus 2 baris | `components/layout/Header.jsx` |
| 2 | Warna tanpa makna: kuning = menu aktif & tombol tambah; latar merah bentrok dengan tombol hapus merah | screenshot /peserta |
| 3 | Token brand di `tailwind.config.js` ada tapi hampir tak dipakai (1–5×) | grep |
| 4 | 6 variasi radius, font Poppins didefinisikan tapi body pakai font sistem | grep, `index.css` |
| 5 | Fokus keyboard dimatikan global (`:focus { outline: none !important }`) | `src/styles/index.css` |
| 6 | Tombol aksi tabel hanya ikon, tanpa label/tooltip | /peserta |
| 7 | 2 library toast (toastify 69 file, hot-toast 7 file) → notifikasi beda rupa | grep |
| 8 | ~79 file modal ditulis manual, tampilan tidak seragam | grep `fixed inset-0` |
| 9 | 52 tabel, tidak ada header lengket / angka rata kanan / state kosong yang konsisten | grep `<table` |

## Fase 0 — Fondasi (risiko sangat rendah, 1 hari)
- ~~Hapus `user-select: none`~~ — batal: itu anti-salin konten peserta (fungsional), admin sudah dikecualikan lewat `.admin-page`.
- [x] Fokus keyboard terlihat di admin (`.admin-page :focus-visible`).
- [x] Font Plus Jakarta Sans (Google Fonts, `public/index.html`), sama dengan v2-landing, dipakai di `.admin-page`.
- [x] Token warna semantik `primary/danger/warning/success` (+`soft`) di `tailwind.config.js` (aditif, belum dipakai).
- [ ] Skala radius/bayangan: ditetapkan di Fase 2 lewat komponen (default Tailwind tidak diubah agar tampilan lama aman).
- Hasil: tidak ada halaman berubah perilaku; tampilan baru otomatis di bagian yang memakai token.

## Fase 1 — Kerangka & navigasi ✅ (2026-12-10)
- [x] `Header.jsx` → sidebar tetap kiri (≥1280px) + bar atas & drawer (<1280px). Data menu, filter hak akses (`menuByNickname`), menu aktif, logout: tidak berubah.
- [x] Menu dikelompokkan (Pengguna, Akademik, Konten, Jadwal & Kehadiran, Keuangan & Laporan; menu baru tanpa grup → "Lainnya").
- [x] Logo SVG dari v2-landing (`src/assets/logo-syndrome.svg`) + watermark logo di bingkai.
- [x] Latar 24 halaman admin: gradien → `bg-brand` datar. Geser konten via `body.has-admin-sidebar .admin-page` (index.css).
- [x] `ProfileDropdown` prop `variant="sidebar"` (default lama tetap untuk HomeAdmin).
- [ ] Pita hero + lembaran kerja per halaman → dikerjakan bersama Fase 3/4 (butuh ubah markup tiap halaman).

## Fase 2 — Komponen dasar ✅ dibuat (2026-12-10), belum dipakai halaman lama
Lokasi: `src/components/ui/` (import dari `../../components/ui`). Katalog hidup: **/komponen-ui** (superadmin).
- Button (primary/secondary/ghost/brand/danger, sm/md, loading), IconButton (label wajib).
- Form: Field (label/hint/error/required), Input, Textarea, Select, SearchInput (ikon + hapus), FilterSelect (pil berlabel), SegmentedControl, Checkbox, Radio, Switch, FileInput, `reactSelectStyles`.
- Feedback: Badge + `paketTone()`, Alert, Spinner, LoadingState, EmptyState, Skeleton.
- Layout: PageHero, PageSheet, Card, CardHeader, Toolbar, Tabs, StatCard.
- Table: Table, Th, Td (numeric), Tr, Pagination.
- Overlay: Modal (Esc/latar/X, footer kanan), ConfirmDialog (pengganti confirm toast untuk hapus).
- Inventaris pola lama (dasar kebutuhan): 47 file tabel, 48 modal, 41 select, 11 react-select, 16 date, 11 time, 12 upload, 54 spinner, 43 empty state, 22 konfirmasi.
- [ ] Migrasi halaman lama ke komponen ini → Fase 3/4, per halaman, perilaku tidak berubah.

## Fase 3a — Kategori Pengguna ✅ (2026-12-10)
Akun Publik, Peserta, Mentor memakai komponen UI: `AdminPage` (tinggi = layar, halaman tidak scroll) → `PageHero` (judul + ringkasan dari data yang sudah ada + aksi utama) → `PageSheet` → `Card fill` → `Toolbar` → `Table fill` (hanya baris yang scroll, header menempel, geser horizontal di layar kecil) → `Pagination`. Modal lama dibungkus `ModalShell` (perilaku tutup sama). Logika fetch/sort/filter/hapus tidak diubah.
- Catatan: isi form di modal (TambahPesertaForm, dll.) masih gaya lama → migrasi terpisah.

## Checkpoint 2026-12-10 (tambahan setelah Fase 3a)
- [x] DataTable standar (kolom deklaratif, loading/error/empty, sort, pagination, Aksi sticky, kartu <1024px)
- [x] Listbox custom → Select/FilterSelect/Pagination (tanpa `<select>` bawaan), DropdownMenu; panel polos tanpa aksen
- [x] Aturan: merah bukan status aktif; filter aktif kuning lembut
- [x] Responsive: drawer <1280, kartu 1 kol <768, 2 kol 768–1023
- [x] Dokumen: `UI-STYLE.md` (gaya/keputusan/resep), `UI-STANDARD.md` (aturan komponen)
- Berikutnya: lihat Todo di `docs/PROGRESS.md`

## Status migrasi per kategori (checkpoint 2026-12-11)
| Kategori | Status |
|---|---|
| Pengguna (Akun Publik, Peserta, Mentor) | ✅ |
| Akademik (Batch, Kelas, Kelompok, Private, Booster) | ✅ |
| Konten (Modul, Materi, Video CDN, Tryout + modal soal) | ✅ |
| Jadwal & Kehadiran | ✅ 4/4 — ✅ Monitoring Materi, ✅ Absensi Mentor (+ form check-out) · ✅ Tukar Jadwal · ✅ Jadwal (halaman + 12 modal, 2026-12-11) |
| Keuangan & Laporan (Payroll, Laporan) | ⏳ |

## Inventaris modal (2026-12-11) — aturan: `UI-STANDARD.md` §7a
Sudah `Modal`/`ModalShell` (19 file): halaman Pengguna, Akademik (Batch/Kelas/Private), Konten (Modul/Materi/Tryout), Absensi, Tukar Jadwal, `jadwal/modal/` GroupKelas, Reschedule ×2, SwitchMentor ×2, EditGroup, Lampiran, EditV2, ImportHistory, TambahJadwal. (`EditJadwalForm.jsx` v1 tidak diimpor → kandidat hapus.)

**A. Lama — wajib migrasi** (bg-black, gray/blue lepas, z-50/999):
| File | Isi | Rilis |
|---|---|---|
| `DaftarPayroll.jsx` | detail payroll | Keuangan |
| `modal/laporan/` Filter, Rekap, Leaderboard, Statistik (+ modal dalam, z-10000) | laporan tryout | Keuangan & Laporan |
| `components/ProfileDropdown.jsx` | modal profil/akun | kecil, kapan saja |

**D. Tidak dipakai:** `MentorKelas.jsx`, `PesertaKelas.jsx`, `UserBatch.jsx` → ✅ dihapus 2026-12-11.

**B. Bertoken, kerangka sendiri:** ✅ semua dipindah ke `ModalShell`/`Modal` (2026-12-11): BoosterFormModal, AnggotaPanel (bare), KelompokTab, DetailKelompok (bare 2xl), ImportKelompok, AssignKelas (bare nested), KelasMentor/KelasModul assign (nested), form DaftarKelompok (nested), UploadSoal (Modal nested), DeleteSoal → `confirm()`.

**C. Sengaja khusus — biarkan:**
`modal/EditTryoutModal.jsx` & `LihatSoalModal.jsx` & `SoalEditorParts.jsx` (lembar ujian layar penuh di HP), `features/jadwal/pages/Daftarabsen.jsx` (form z-70 + preview foto/peta z-80, sudah sesuai aturan lapisan), overlay memuat di `DaftarMateri.jsx`/`DaftarModul.jsx` (bukan modal).

## Fase 3 — Tabel data (dampak terbesar untuk admin, 3–5 hari)
Mulai dari halaman Peserta sebagai contoh, lalu ke tabel lain:
- Header lengket, baris zebra halus atau garis tipis, tinggi baris konsisten (40–44px).
- Angka & tanggal rata kanan, `tabular-nums`; kolom sensitif (Token) tetap disamarkan.
- Kolom aksi: tombol ikon + `aria-label` + tooltip; hapus pakai warna danger hanya saat hover.
- Toolbar di atas tabel: cari + filter kiri, aksi utama kanan; judul halaman pindah ke header.
- State kosong ("Belum ada peserta") dan state loading (skeleton) yang seragam.
- Pagination: tampilkan "1–20 dari 4.558", pilihan per halaman, posisi tetap di bawah.
- Layar kecil: tabel scroll horizontal dengan kolom nama dibekukan.

## Fase 4 — Halaman per modul (bertahap, per PR kecil)
Terapkan Fase 2–3 ke: Mentor → Batch/Kelas/Kelompok → Jadwal/Tukar Jadwal/Absen → Tryout/Soal → Payroll/Laporan → Booster. Satu modul per rilis, cek visual sebelum lanjut.

## Fase 5 — Pemolesan & QA
- Cek kontras (WCAG AA) dan navigasi keyboard di tiap halaman.
- Cek 3 lebar layar: 1440, 1280, 1024.
- Hapus class Tailwind mati / warna tak bertoken yang tersisa.

## Di luar cakupan
Dark mode, redesign UI mentor & peserta lama (`Mentor.js (dihapus 2026-12-11)`, `User.js (dihapus 2026-12-11)`), ganti library toast/modal, animasi baru.

## Cara verifikasi tiap fase
Screenshot sebelum/sesudah per halaman, klik semua aksi utama (tambah, edit, hapus-batal, filter, paginasi) untuk memastikan perilaku sama.

## Palet warna resmi (v3, 2026-12-10) — ikut v2-landing-ukaisyndrome
Sumber: `../v2-landing-ukaisyndrome/src/styles/index.css` (@theme) → disalin ke `tailwind.config.js` dengan nama token yang sama, supaya satu brand lintas layanan. Warna dipakai **datar** (tanpa gradien), seperti landing.

| Token | Hex | Pakai untuk |
|-------|-----|-------------|
| `brand` | #a11d1d | pita hero, aksen judul/breadcrumb |
| `brand-dark` | #531d1d | sidebar |
| `brand-100` / `brand-50` | #f9dede / #fdf3f3 | badge/latar merah lembut |
| `accent` | #eab308 | aksi utama, menu aktif, halaman aktif |
| `accent-hover` / `accent-dark` / `accent-50` | #facc15 / #a16207 / #fefbe8 | hover, teks kuning di latar terang, latar lembut |
| `ink` | #1f1a1a | teks di atas kuning (putih di atas kuning dilarang, 1.9:1) |
| `surface` / `line` | #f7f6f5 / #e9e6e3 | latar area kerja / garis |
| `fg` / `fg-muted` / `fg-subtle` | #1f1a1a / #5f5755 / #736b68 | teks utama / sekunder / redup |
| di area merah | #f3dada / #e8c4c4 | teks sekunder & kategori di sidebar/pita (tone-brand landing) |
| `success` | #16a34a | dari landing |
| `info` / `danger` / `warning` | #2673c0 / #d02a3a / #c9690c | tambahan admin; hue dijauhkan dari merah & kuning brand |

Logo: `src/assets/logo-syndrome.svg` (disalin dari landing, `fill=currentColor` → warnai lewat class, default kuning `accent`).

### Gaya visual terpilih: Style 2 (ditetapkan 2026-12-10)
Kombinasi gaya dari uistyleguide.com: **Minimalism & Swiss** (layout) + **Data-Dense Dashboard** (tabel) + **Dimensional Layering** (kartu menumpuk pita hero), dengan aturan **Accessible & Ethical**.
- Sidebar: gradien `brand-wine → brand-dark`, logo dalam tile `brand-maroon`, kategori `brand-salmon` huruf kapital, menu aktif pil `brand-yellow` + teks `brand-dark`.
- Pita hero tiap halaman: gradien `brand-red → brand-wine` (polos, tanpa nuansa App Store), berisi breadcrumb, judul, ringkasan, aksi utama.
- Area kerja: latar `brand-ivory`, kartu putih `brand-line`, menumpuk ±52px ke pita hero.
- Gaya App Store (gradien amber/coklat, kaca gelap) **tidak dipakai**; token `brand-amber`/`brand-brown` dicadangkan.
- Acuan visual: `public/mockup-style2.html` (sementara, hapus sebelum deploy).
