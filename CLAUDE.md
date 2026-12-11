# web-ukai-syndrome — frontend admin (React CRA)

Panel admin UKAI Syndrome (**khusus admin**): batch, kelas, kelompok, **booster**, jadwal, absensi, tukar jadwal, tryout, payroll, laporan. Mentor & peserta punya aplikasi sendiri (`../web-ukai-mentor`, `../web-ukai-peserta`); login akun non-admin ditolak di sini. Login (`features/auth/pages/LoginPage.jsx`) khusus admin; sesi habis → `/login?sesi=habis`. Tanpa halaman beranda: setelah login → menu pertama (`adminHomePath` di `src/app/RedirectByRole.jsx`: nickname `tryout` → `/tryout`, lainnya → `/peserta`).

## Arsitektur
- React 19 + CRA (`react-scripts`), react-router-dom 7, axios (`src/services/Api.jsx`), Tailwind. Notifikasi/konfirmasi buatan sendiri: `src/components/ui/Notify.jsx` (`toast.*`, `confirm()`, `<Toaster/>` di App) — react-toastify tidak dipakai lagi. Tidak ada `alert()`/`confirm()` bawaan browser. Isian waktu: `DatePicker`/`DateRangePicker`/`TimePicker`/`MonthPicker` (`components/ui`).
- Backend: Flask `../api-ukai-syndrome` (lihat CLAUDE.md & `docs/BOOSTER.md` di sana untuk endpoint).
- Route & guard: `src/app/App.js` (lazy route, `ProtectedRoute allow={[...]}`), menu: `src/components/layout/Header.jsx`.
- **UI: wajib ikut `docs/UI-STYLE.md` (gaya & keputusan) + `docs/UI-STANDARD.md` (aturan komponen)**; komponen `src/components/ui`, katalog `/komponen-ui`, status `docs/UI-ROADMAP.md`.
- Struktur `src/` (feature-based):
  - `app/` App + routes, guard (`ProtectedRoute`, `RedirectByRole`) · `components/ui/` komponen desain · `components/layout/` Header, ProfileDropdown
  - `features/<fitur>/pages|components` — fitur = grup menu: `auth`, `pengguna`, `akademik`, `booster`, `konten`, `jadwal`, `keuangan`, `laporan`, `dev`. Helper khusus fitur di akar fiturnya (mis. `features/jadwal/jadwalTarget.js`, `features/keuangan/formatPayroll.js`).
  - `services/` klien API (`Api.jsx`, `ApiExternal.jsx`, `ApiUpload.js`, `videoR2.js`) · `hooks/` · `utils/` helper umum (`format.js`: `initials`) · `styles/index.css` · `assets/`
  - Halaman baru: taruh di fitur yang sesuai grup menunya; komponen dipakai ≥2 fitur → `components/`.

## Aturan kerja (wajib)
- **Konfirmasi dulu** sebelum apa pun yang mengubah kode/alur/data (edit, commit, uji yang menulis DB). Membaca file boleh.
- Fitur yang sudah jalan tidak boleh berubah perilaku; perubahan baru dibuat sebagai fallback/cabang tambahan.
- Jangan salin kode antar aplikasi (web-ukai-syndrome ↔ web-ukai-mentor ↔ web-ukai-peserta); memanggil API boleh.
- Tidak menambah dependency tanpa persetujuan. Jangan tampilkan isi `.env`.
- Data uji (prefix `__T…`) wajib dihapus permanen setelah uji (sisa 0).
- Respons singkat, Bahasa Indonesia, **setiap respons diakhiri opsi langkah berikutnya** (1/2/3).
- Setelah tiap tugas: perbarui `docs/PROGRESS.md` (Sekarang + Todo).

## Branch & deploy
- `main` → admin.ukaisyndrome.id (versi baru). `legacy` → tmp.ukaisyndrome.id (versi lama, sebelum restyle). Kerja default di `main`; sentuh `legacy` hanya bila diminta. Rincian: `docs/DEPLOY.md`.

## Perintah
- Jalan: `npm start` (port 3000). Lint file: `npx eslint --no-eslintrc --parser-options=ecmaVersion:2022,sourceType:module,ecmaFeatures:{jsx:true} -c node_modules/eslint-config-react-app/index.js <file>`.

## Urutan baca
1. File ini. 2. `docs/PROGRESS.md`. 3. Kerja UI: `docs/UI-STYLE.md` → `docs/UI-STANDARD.md`. 4. Status bersama fitur booster: `../api-ukai-syndrome/docs/PROGRESS.md`.
