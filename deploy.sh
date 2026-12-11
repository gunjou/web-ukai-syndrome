#!/usr/bin/env bash
# Deploy admin.ukaisyndrome.id — jalankan di VPS: ~/Project/ukai-syndrome/web-ukai-admin/deploy.sh
# Build ke build-new dulu lalu ditukar, agar situs tidak kosong/rusak selama build.
set -euo pipefail
cd "$(dirname "$0")"

[ -f .env ] || { echo "✗ .env tidak ada"; exit 1; }
for v in REACT_APP_API_URL REACT_APP_CDN_ASSET_URL; do
  grep -q "^$v=" .env || { echo "✗ $v belum ada di .env"; exit 1; }
done

echo "→ git pull"
git checkout main
git pull --ff-only

echo "→ npm ci"
npm ci

echo "→ build"
rm -rf build-new
BUILD_PATH=build-new npm run build

if grep -rq "127.0.0.1:5001" build-new/; then
  echo "✗ URL lokal ikut ter-build, deploy dibatalkan (build lama tetap jalan)"
  rm -rf build-new
  exit 1
fi

rm -rf build-old
[ -d build ] && mv build build-old
mv build-new build
echo "✓ selesai: $(git log -1 --oneline). Rollback: mv build build-new && mv build-old build"
