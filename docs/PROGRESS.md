# Progres — web-ukai-syndrome (admin)

## Sekarang
- **2026-12-11: booster tanpa mentor & tanpa kelompok** — tab Mentor & Kelompok di Detail Booster dihapus (`KelompokTab.jsx` dihapus), form jadwal target Booster saja (ONLINE/OFFLINE, semua mentor), label `BOOSTER_KELOMPOK` dihapus dari helper target/payroll/absen/tukar. Lint OK. Di-commit & push 2026-12-11; uji browser dilakukan user.
- **Live 2026-12-11:** admin.ukaisyndrome.id (clone `web-ukai-admin` di VPS), versi lama tetap di tmp.ukaisyndrome.id. Update pakai `./deploy.sh` (lihat `docs/DEPLOY.md`). **Branch:** `main` = admin (versi baru), `legacy` = tmp (versi lama, dari `de5cad2`); perbaikan tidak menyeberang otomatis.
- **Checkpoint 2026-12-11 (terbaru)** — di `origin/main` commit `1bd9f5d`: pemilih Bulan/Tanggal/Rentang/Jam seragam (`components/ui/MonthPicker.jsx`, `DatePicker.jsx`), Payroll rapi, login admin baru (gaya v2-landing, satu layar), `alert()` → toast. Login sungguhan sudah dicoba user: berhasil.
- Logout sesi habis (`Api.jsx`: `/login?sesi=habis`, tanpa `alert()`, hanya hapus token+user; token rusak 422 `{msg}` juga logout) sudah di-commit **tanpa** URL lokal. ⚠️ Working tree `Api.jsx` tetap `http://127.0.0.1:5001` untuk dev → jangan di-commit.
- **Langkah berikutnya:** (1) uji simpan Jadwal & Check-out pakai `__T` (sekalian 422 validasi tidak memicu logout) lalu hapus sampai 0; (2) deploy manual (`docs/DEPLOY.md`).
- Belum diuji simpan dengan pemilih tanggal/jam baru: form Jadwal, Check-out, Batch, Materi, Tryout (format kirim tetap `YYYY-MM-DD` / `HH:MM`).
- **Gaya terkunci:** `docs/UI-STYLE.md` + `UI-STANDARD.md` (termasuk aturan MonthPicker/DatePicker/DateRangePicker/TimePicker). Jangan buat variasi baru.
- Cara uji: lint per file; Chrome 1440 & 1280 (+ ≤500px); **tanpa simpan** di data real kecuali pakai `__T`.

## Todo
### Migrasi UI (lanjutan)
- [ ] Uji simpan Jadwal pakai `__T`: Tambah manual, Import bulk + rollback, Edit satuan, Edit Group, Reschedule ×2, Switch ×2, Lampiran (lampirkan/lepas/buat)
- [x] Keuangan & Laporan: Payroll, Laporan (2026-12-11)
- [x] `window.confirm`/`alert` di halaman aktif sudah habis (2026-12-11); sisa hanya di 5 file tak diimpor di bawah
- [x] Spinner lama → skeleton (Payroll, Laporan) 2026-12-11
- [ ] Halaman booster belum ber-font admin (payroll sudah di `isAdminRoute`)
- [x] `public/mockup-*` dikeluarkan dari repo 2026-12-11 (backup di scratchpad `backup_mockup/`)

### Belum diuji (menulis DB / unduh)
- [ ] Simpan soal lewat editor `RichText` (pakai `__T`); upload gambar soal; assign kelas tryout
- [ ] Ubah status kehadiran peserta, check-out admin (tunggal & grup), export PDF absensi
- [ ] Form check-out grup belum dilihat di browser (tak ada data pending saat uji)
- [ ] Cek /komponen-ui setelah update, Akun Publik & Edit Mentor di 390px
- [ ] Lihat langsung: Edit Group & Daftar Kelas dengan tiket baru, Switch group (asal+tujuan), Tukar Jadwal dengan >6 kelas & alasan terisi, pratinjau kelompok booster terisi
- [ ] Overlay preview foto/peta Absensi (z-80) belum ikut aturan Esc lapisan atas
- [ ] Bulk upload peserta/jadwal booster; tampilan booster di Tukar Jadwal, Payroll

### Butuh backend / persetujuan
- [ ] List tryout: field `total_soal` (`api/query/q_tryout.py`) → tandai tryout tanpa soal / "kunci lengkap"
- [ ] Monitoring Materi: ringkasan & filter hanya halaman aktif → butuh agregat dari backend
- [ ] Pencarian tryout: `_` jadi wildcard, hasil kurang relevan (backend lama)
- [ ] Edit Kelas: wali kelas tak terisi (list tanpa `id_user`)
- [ ] Editor soal pakai `execCommand` (deprecated) → TipTap bila bermasalah (dependency baru)
- [ ] HTML soal dirender tanpa sanitasi (konten admin, perilaku lama)

### Ditunda (belum pasti kapan)
- [ ] Statistik & Leaderboard Laporan bergantung pada Go v2 via `ApiExternal` (`/api/v2/tryout/:id/statistics|distribution|questions|leaderboard`, `/question/:id/choices`). Opsi: (1) tetap Go — isi `REACT_APP_EXTERNAL_API_URL`; (2) pindah ke Flask — tambah endpoint distribusi, analisis soal, pilihan jawaban (Flask baru punya leaderboard attempt-pertama & statistik ringkas, format beda); (3) campuran. Belum diuji berisi data.

### Rilis
- [x] Commit & push 2026-12-10
- [x] Commit 2026-12-11 di branch `refactor/admin-only` (`4341f8c`, `4df0c1b`)
- [x] Merge ke main + push 2026-12-11 (`c8fda67`)
- [x] Deploy ke admin.ukaisyndrome.id 2026-12-11; `deploy.sh` dibuat & sudah dijalankan OK (`6041f39`); branch `legacy` untuk tmp + deploy.sh VPS diperbarui ke `origin/legacy`
- [ ] Ditunda, hanya bila client minta: tunggakan tryout booster, laporan/rekap tryout booster

## Selesai
- 2026-12-11 `alert()` terakhir (gagal buka video R2, `services/videoR2.js`) → `toast.error` standar. Kode admin kini tanpa alert/confirm bawaan browser: notifikasi = `toast.*`, konfirmasi = `confirm()`, sesi habis = Alert di login.
- 2026-12-11 Sesi habis (401 dari API) tidak lagi `alert()` + `localStorage.clear()`: hanya token & user dihapus (email yang diingat tetap), lalu ke `/login?sesi=habis` yang menampilkan Alert "Sesi berakhir" di kartu login. Token rusak (422 JWT berisi `{msg}` saja) juga diarahkan ke login dengan pesan yang sama; 422 validasi aplikasi (punya status/message) tidak terpengaruh. Perubahan ini ada di `Api.jsx` → saat commit stage hunk ini saja, jangan URL lokal.
- 2026-12-11 Login admin mengikuti gaya v2-landing-ukaisyndrome (gaya saja, kode tidak disalin): latar merah brand + pola titik memudar, logo + nama di atas, kartu putih rounded-xl dengan kepala "etiket" (label kecil kapital kuning tua + garis putus), tombol kuning rounded-lg. Jam dihapus. UX tetap: Caps Lock, fokus ke password bila email diingat, password dikosongkan saat gagal, /login mengalihkan admin yang masih login, non-admin ditolak. Update: satu layar penuh tanpa scroll (h-dvh; konten sendiri yang bergulir bila layar sangat pendek), isian email+password jadi satu grup bertumpuk (label kecil di dalam baris, ikon; fokus = cincin kuning pada bingkai + label & ikon baris aktif berubah kuning tua, tanpa garis samping), font Plus Jakarta Sans (standar admin; login bukan .admin-page jadi dipasang langsung), copyright "Outlook Project".
- 2026-12-11 `TimePicker` bisa diketik langsung (`parseJam`, tes `DatePicker.test.js`); panel lewat ikon jam / panah bawah.
- 2026-12-11 `TimePicker` (di `components/ui/DatePicker.jsx`): kolom Jam & Menit, menit lama non-kelipatan tetap tampil. Semua `<input type="time">` diganti: Jadwal tambah/edit/edit grup/reschedule, Check-out mentor & grup (step 1 menit), Materi terjeda, Periode Tryout, katalog UI.
- 2026-12-11 Pemilih tanggal seragam: `components/ui/DatePicker.jsx` berisi `DatePicker` + `DateRangePicker` (kalender, navigasi bulan/tahun, titik hari ini, panel portal z-80 buka ke sisi yang lega). Semua `<input type="date">` diganti: Absen (pil), Batch tambah/edit, Jadwal tambah/edit/edit grup/reschedule, Materi, Periode Tryout, katalog UI.
- 2026-12-11 `DateRangePicker` (components/ui): pil rentang + kalender Senin-awal + preset (Hari ini, 7 hari, Bulan ini, Bulan lalu) + hapus. Dipakai di Jadwal (mode Rentang), Tukar Jadwal (Riwayat & Permintaan), Filter Laporan. Absen tetap 1 tanggal (date bawaan).
- 2026-12-11 Filter bulan Jadwal pakai `MonthPicker` (satu-satunya `type="month"` lain; filter rentang tanggal tetap date). Kartu ringkasan Payroll tidak turun baris di 1280px (ukuran angka responsif, nowrap).
- 2026-12-11 Tabel Payroll muat tanpa geser di 1280 & 1440px: kolom Jam jadwal + Jam dibayar digabung ("Jam dibayar" + "dari … jadwal"), Sesi/kelas ditumpuk, nama mentor dibatasi lebar (+ tooltip nama lengkap), chip status dibatasi lebar.
- 2026-12-11 `MonthPicker` (components/ui) menggantikan `<input type="month">` di Payroll & Detail Payroll: panah bulan ±1, panel 12 bulan + navigasi tahun + "Bulan ini", titik = bulan berjalan; portal z-80, Esc hanya menutup panel.
- 2026-12-11 Profil admin (sidebar): kartu avatar inisial + nama + label peran; menu Ubah Password & Logout (tombol Logout terpisah dihapus). Modal Ubah Password → `Modal` (lihat/sembunyikan, cek kecocokan live, pesan error dari server). Fix: klik di dalam modal dulu ikut menutup modal. `initials()` pindah ke `src/utils/format.js`. Belum diuji simpan password.
- 2026-12-11 Hapus beranda `/admin-home` (`HomeAdmin`): login/root/logo → menu pertama per nickname (`adminHomePath`); `/admin-home` lama dialihkan. Login tetap khusus role admin.
- 2026-12-11 Admin-only: hapus `User.js`, `Mentor.js`, `pages/users|mentor`, `components/users|mentor`, 5 halaman lama, `EditJadwalForm.jsx`, util/CSS mati; ProtectedRoute/RedirectByRole/Login khusus admin; struktur `app/ components/ features/ services/ hooks/ styles/`; dependency 39→14.
- 2026-12-11 Uji unduh OK: Laporan Excel (2 sheet, 13 baris) & PDF, Payroll rekap XLSX & slip PDF. Fix ringkasan export Laporan: rata-rata/tertinggi/terendah tanpa pengerjaan ongoing.
- 2026-12-11 Fix Laporan: tanggal akhir inklusif (kirim `23:59:59`), Filter pakai draf (berlaku saat Terapkan), Reset lengkap + tutup modal, export & ringkasan ikut pencarian, Rekap ambil peserta dari data halaman (dulu muat semua ±192rb baris), Statistik/Leaderboard otomatis pilih tryout dari filter.
- 2026-12-11 **Keuangan & Laporan**: Payroll (StatCard honor, DataTable, avatar inisial, footer total) + Detail Payroll → `Modal` 2xl (DateChip, Badge status dari `STATUS_SESI.tone`); Laporan (DataTable, menu "Lainnya", badge jumlah filter, `confirm()`/toast ganti `window.confirm`/`alert`) + 4 modal → `Modal` (Filter, Rekap, Leaderboard tanpa emoji/gradien/framer-motion, Statistik + modal pilihan jawaban `nested`, warna grafik dari token). Dicek 1440 & 390px.
- 2026-12-11 **Jadwal & Kehadiran 4/4 + standar modal** (rinci per rilis: lihat git/riwayat chat):
  - Halaman: Monitoring Materi, Absensi (+ check-out `ModalShell nested`), Tukar Jadwal (Tabs, DataTable; detail didesain ulang: 2 kartu Pengaju↔Tujuan + timeline), Daftar Jadwal.
  - 12 modal Jadwal → `Modal` (GroupKelas, Reschedule ×2, Switch ×2, EditGroup, Lampiran, EditV2, ImportHistory + rollback nested, Tambah manual/bulk). `BoosterTargetFields` → Field/Select + `onLabel`.
  - Komponen: `Modal` prop `icon`/`eyebrow`/`nested`; `ModalShell` portal + `nested`/`bare`; ukuran `2xl`; Esc hanya lapisan teratas (`data-overlay`); `FormFooter` tombol bisa turun baris; `IconButton size="md"`; `DataTable rowClassName`.
  - Kartu jadwal: `JadwalTicket` (ringkasan & pratinjau live form), `JadwalOption`/`DateChip` (hasil cari), `TargetChips` (6 + "+N lainnya").
  - Grup B modal lama → `ModalShell` (Kelompok, Import, Assign Kelas/Mentor/Modul, Booster). Hapus halaman tak terpakai MentorKelas/PesertaKelas/UserBatch & `DeleteSoalTryoutModal` (→ `confirm()`).
  - Sidebar: menu aktif digeser ke tengah saat pindah halaman. Semua modal dicek 1440 & 390px (tanpa simpan).
- 2026-12-10 Jadwal & Kehadiran 1/4: **Monitoring Materi** (FilterSelect kelas, SegmentedControl progress, strip ringkasan, DataTable + Pagination).
- 2026-12-10 "R2" → "CDN" di teks tampilan; route `/video-cdn`, `/video-r2` dialihkan.
- 2026-12-10 Editor soal `RichText` (tanpa dependency, nilai tetap HTML, tombol mode HTML).
- 2026-12-10 `StatusSelect` (pil status + dropdown kustom) di Tryout/Modul/Materi/Absensi; masuk `/komponen-ui` & `UI-STANDARD.md` §4. Fix `Listbox`: panel dijepit di dalam layar (semua dropdown).
- 2026-12-10 Tryout: redesign modal "Lembar Ujian" (LJK navigator, kunci bulatan, tiket ringkasan live, preset, drag-drop upload, pratinjau soal); kolom Soal + dot merah soal tanpa kunci. Uji tulis `__T` OK (sisa 0).
- 2026-12-10 Grup Konten (Modul, Materi, Video, Tryout) & Akademik (Batch, Kelas, Kelompok, Private, Booster + modal) dimigrasi; diuji 1440/390.
- 2026-12-10 Fondasi UI: palet & font landing, sidebar, `src/components/ui`, `/komponen-ui`, Pengguna → DataTable, dropdown custom, skeleton, Notify (toast/confirm buatan sendiri, react-toastify dicopot), responsive.
- 2026-12-09 1a+1b: menu Booster, `DaftarBooster.jsx`, `booster/` (DetailBooster: Peserta, Kelompok, Mentor, Modul, Tryout), import peserta via `ImportKelompokModal` prop `resource` (+fix template CSV `format`)
- 2026-12-09 1c: `jadwalTarget.js` kenal booster; `BoosterTargetFields.jsx` di Tambah/Edit jadwal; filter booster `b:<id>` di Daftar Jadwal
- 2026-12-10 1d: cari booster di Daftar Absen; nama booster di Tukar Jadwal; badge & nama booster di Detail Payroll


## Keputusan
- **Satu gaya kepala modal** (ikon kuning + eyebrow + judul tebal) untuk `Modal` & `ModalShell`; pengecualian hanya `confirm()`.
- Ringkasan jadwal di modal = `JadwalTicket` (bukan kotak label:nilai); form jadwal menampilkan tiket `preview` live.
- Daftar nama panjang (kelas/kelompok) = chip 6 dulu + "+N lainnya", bukan teks dipotong.
- Tombol "Muat ulang" di toolbar = `IconButton size="md"` (40px, ikon + tooltip), bukan Button berlabel — hemat ruang toolbar (Tukar Jadwal, Absensi Mentor, Monitoring Materi).
- Nama booster hanya fallback setelah nama kelas/kelompok → tampilan data lama identik.
- Kelompok booster hanya untuk jadwal OFFLINE; mentor jadwal booster disaring ke mentor booster.
- Istilah teknis tidak ditampilkan ke admin awam: "R2" → "CDN" (kode/nama file tetap).
- Ubah status langsung di tabel/daftar → `StatusSelect`, bukan `<select>` bawaan; perubahan berdampak tetap lewat `confirm()`.
- Editor soal tanpa dependency (`contentEditable`); data soal tetap string HTML agar kompatibel dengan alur gambar & aplikasi peserta.
- Form yang dibuka dari dalam `Modal` (portal z-60) dibungkus lapisan portal z-70; preview gambar/peta z-80.
- Desain visual: Claude memilih konsep sendiri (tanpa bertanya), tetap ikut UI-STYLE (merah = identitas, aktif = teks gelap + aksen kuning, tanpa gradien/emoji).
