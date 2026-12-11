# Checklist deploy — web-ukai-syndrome (admin)

## Produksi (VPS) — sejak 2026-12-11
- **admin.ukaisyndrome.id** = versi baru: clone terpisah `~/Project/ukai-syndrome/web-ukai-admin`, nginx `/etc/nginx/sites-available/ukai-admin` (root `web-ukai-admin/build`, SPA fallback, HTTPS certbot).
- **tmp.ukaisyndrome.id** = versi lama, **jangan disentuh**: folder `~/Project/ukai-syndrome/web-ukai-syndrome/build`, blok di file nginx `ukaisyndrome` (berisi juga landing & app).

### Dua branch, dua domain
| Domain | Folder VPS | Branch | Deploy |
|---|---|---|---|
| admin.ukaisyndrome.id | `web-ukai-admin` | `main` | `./deploy.sh` (di repo) |
| tmp.ukaisyndrome.id | `web-ukai-syndrome` | `legacy` (dibuat dari `de5cad2`, sebelum restyle besar) | `./deploy.sh` milik VPS (tidak di-git): `reset --hard origin/legacy`, build ke `build-new` lalu tukar |
- Perbaikan **tidak** otomatis menyeberang: bug di kedua versi → perbaiki di masing-masing branch (cherry-pick bila cocok).
- Jangan merge `main` ke `legacy` atau sebaliknya; jangan jalankan deploy legacy dengan `origin/main` (tmp akan berubah jadi versi baru).
- Keduanya memakai backend/DB yang sama. CORS Flask terbuka (`CORS(api)`), upload langsung ke domain API → nginx admin tidak perlu `client_max_body_size`.
- `.env` di `web-ukai-admin` disalin dari folder lama (tidak di-git).
- **Update:** `cd ~/Project/ukai-syndrome/web-ukai-admin && ./deploy.sh` (pull → npm ci → build ke `build-new` → cek URL lokal → tukar; nginx tidak perlu reload). Rollback: `mv build build-new && mv build-old build`.


Deploy manual (repo tidak punya Docker/CI). Hasil build = folder statis `build/`.

## 1. Sebelum build
- [ ] Di branch `main`, sama dengan `origin/main` (`git status` bersih kecuali `src/services/Api.jsx`).
- [ ] **`src/services/Api.jsx` harus versi commit** (`baseURL = process.env.REACT_APP_API_URL`), bukan `http://127.0.0.1:5001`.
      Cara aman: build dari clone/checkout bersih, atau `git stash push src/services/Api.jsx` → build → `git stash pop`.
- [ ] `.env` produksi berisi:
  - `REACT_APP_API_URL` — URL Flask `api-ukai-syndrome` (wajib)
  - `REACT_APP_CDN_ASSET_URL` — URL CDN aset (wajib)
  - `REACT_APP_EXTERNAL_API_URL` — URL Go `api-ukaisyndrome-v2` + `/api/v2` (opsional; tanpa ini Statistik & Leaderboard di Laporan tidak memuat data)
- [ ] `npm ci` (dependency berubah 2026-12-11: 39 → 14 paket; `node_modules` lama sebaiknya dibuang).

## 2. Build
- [ ] `npm run build` → harus "Compiled" (warning lint lama boleh).
- [ ] Cek URL lokal tidak ikut: `grep -r "127.0.0.1:5001" build/` → tidak ada hasil.

## 3. Upload & server
- [ ] Upload isi `build/` ke hosting.
- [ ] Server meneruskan semua path ke `index.html` (SPA fallback), mis. `/payroll`, `/booster/12`.

## 4. Setelah deploy (cek cepat)
- [ ] Login admin → langsung ke menu Peserta (nickname `tryout` → Tryout).
- [ ] Login akun mentor/peserta → ditolak ("Akun ini bukan akun admin").
- [ ] Buka tiap grup menu: Pengguna, Akademik, Konten, Jadwal & Kehadiran, Keuangan & Laporan.
- [ ] Payroll: Export XLSX & download slip. Laporan: Filter, Export Excel/PDF.
- [ ] Beri tahu mentor/peserta: URL lama `/mentor-home`, `/dashboard/*`, `/home` di aplikasi ini sudah tidak ada → pakai aplikasi mentor/peserta masing-masing.

## Urutan lintas repo (bila backend ikut berubah)
Skema DB → Flask → Go → FE admin/mentor/peserta. Perubahan 2026-12-11 di admin **tidak** butuh perubahan backend.
