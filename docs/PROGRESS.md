# Progres — web-ukai-syndrome (admin)

## Sekarang
- **2026-12-11 (branch legacy → tmp.ukaisyndrome.id): booster tanpa mentor & tanpa kelompok**, sama dengan `main`. Tab Mentor & Kelompok di Detail Booster dihapus (`KelompokTab.jsx` dihapus), form jadwal: target Booster saja (ONLINE/OFFLINE), semua mentor; label kelompok booster dihapus (jadwalTarget, absen, tukar, payroll, import). Dikerjakan di worktree `../web-ukai-syndrome-legacy`. Lint OK. Di-commit & push 2026-12-11; uji browser dilakukan user.
- Status: **dukungan Booster selesai** & lolos uji browser (2026-12-09/10). Data uji 0.
- Di-commit 2026-12-10 (sudah di-push ke origin/main 2026-12-10). File yang sengaja tidak di-commit user tetap dibiarkan.
- ⚠️ `src/utils/Api.jsx` diubah ke `http://127.0.0.1:5001` untuk dev lokal — **jangan ikut di-commit/deploy**.
- Langkah persis berikutnya: deploy manual oleh user setelah backend.

## Todo
- [x] Commit 2026-12-10
- [x] Push 2026-12-10
- [ ] Deploy (manual oleh user)
- [ ] Belum diuji di UI (risiko minor): bulk upload peserta/jadwal booster; tampilan booster di Daftar Absen, Tukar Jadwal, Payroll
- [ ] Ditunda, hanya bila client minta: Monitoring Materi & tunggakan tryout booster, laporan/rekap tryout booster

## Selesai
- 2026-12-09 1a+1b: menu Booster, `DaftarBooster.jsx`, `booster/` (DetailBooster: Peserta, Kelompok, Mentor, Modul, Tryout), import peserta via `ImportKelompokModal` prop `resource` (+fix template CSV `format`)
- 2026-12-09 1c: `jadwalTarget.js` kenal booster; `BoosterTargetFields.jsx` di Tambah/Edit jadwal; filter booster `b:<id>` di Daftar Jadwal
- 2026-12-10 1d: cari booster di Daftar Absen; nama booster di Tukar Jadwal; badge & nama booster di Detail Payroll

## Keputusan
- Nama booster hanya fallback setelah nama kelas/kelompok → tampilan data lama identik.
- Kelompok booster hanya untuk jadwal OFFLINE; mentor jadwal booster disaring ke mentor booster.
