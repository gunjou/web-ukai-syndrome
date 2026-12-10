# Progres — web-ukai-syndrome (admin)

## Sekarang
- Status: **checkpoint UI 2026-12-10** — restyle admin (style saja). Selesai: sidebar Style 2, library komponen + `/komponen-ui`, kategori Pengguna (Akun Publik, Peserta, Mentor) pakai DataTable, dropdown custom, responsive HP/tablet/desktop. Lolos lint; dicek di Chrome 1440/1100/820/606.
- Panduan untuk model berikutnya: `docs/UI-STYLE.md` (gaya, palet, keputusan, resep migrasi) + `docs/UI-STANDARD.md` (aturan komponen).
- ⚠️ `src/utils/Api.jsx` diubah ke `http://127.0.0.1:5001` untuk dev lokal — **jangan ikut di-commit/deploy**.
- Langkah persis berikutnya: pilih — tab aktif merah→netral/kuning, rapikan modal form Peserta/Mentor, atau migrasi kategori Akademik.

## Todo
- [ ] UI/UX admin (style saja) — `docs/UI-ROADMAP.md`. ✅ Fase 0, 1 (sidebar), 2 (komponen + /komponen-ui + DataTable/Listbox/DropdownMenu), 3a (Pengguna), responsive.
  - [ ] Tab aktif (`Tabs`, tab modal Tambah Peserta) masih merah → ubah ke gelap/kuning (aturan: merah ≠ aktif)
  - [ ] Modal form Peserta/Mentor → Field/Input/Select + reactSelectStyles; cek di HP
  - [ ] Cek /komponen-ui setelah update, DropdownMenu terbuka, kartu Akun Publik/Mentor di mobile, HP asli 390px (DevTools)
  - [ ] Fase 3b kategori Akademik: Batch, Kelompok, Kelas, Private, Booster; lalu Konten, Jadwal & Kehadiran, Keuangan & Laporan
  - [ ] Halaman booster/payroll/video-r2 belum ber-font admin (belum di `isAdminRoute`)
  - [ ] Hapus `public/mockup-*.html` & `public/mockup-logo.svg` sebelum deploy
- [x] Commit 2026-12-10
- [x] Push 2026-12-10
- [ ] Deploy (manual oleh user)
- [ ] Belum diuji di UI (risiko minor): bulk upload peserta/jadwal booster; tampilan booster di Daftar Absen, Tukar Jadwal, Payroll
- [ ] Ditunda, hanya bila client minta: Monitoring Materi & tunggakan tryout booster, laporan/rekap tryout booster

## Selesai
- 2026-12-10 UI checkpoint: palet & font landing, sidebar bingkai brand, `src/components/ui`, `/komponen-ui`, Pengguna → DataTable, dropdown custom tanpa aksen, responsive (drawer <1280, kartu <1024)
- 2026-12-09 1a+1b: menu Booster, `DaftarBooster.jsx`, `booster/` (DetailBooster: Peserta, Kelompok, Mentor, Modul, Tryout), import peserta via `ImportKelompokModal` prop `resource` (+fix template CSV `format`)
- 2026-12-09 1c: `jadwalTarget.js` kenal booster; `BoosterTargetFields.jsx` di Tambah/Edit jadwal; filter booster `b:<id>` di Daftar Jadwal
- 2026-12-10 1d: cari booster di Daftar Absen; nama booster di Tukar Jadwal; badge & nama booster di Detail Payroll

## Keputusan
- Nama booster hanya fallback setelah nama kelas/kelompok → tampilan data lama identik.
- Kelompok booster hanya untuk jadwal OFFLINE; mentor jadwal booster disaring ke mentor booster.
