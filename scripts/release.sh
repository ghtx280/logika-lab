#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="${1:-linux-x64}"
STAMP="$(date +%y%m%d%H%M)"
VERSION="0.0.$STAMP"
APP_URL="${LOGIKA_LAB_URL:-https://logika-lab-d3249d.vercel.app}"
echo "[release] version=$VERSION target=$TARGET url=$APP_URL"

node -e '
const fs=require("fs");
const version=process.argv[1];
for (const file of ["package.json", "src-tauri/tauri.conf.json"]) {
  const data=JSON.parse(fs.readFileSync(file,"utf8"));
  data.version=version;
  fs.writeFileSync(file, JSON.stringify(data,null,2)+"\n");
}
const lock=JSON.parse(fs.readFileSync("package-lock.json","utf8"));
lock.version=version;
if (lock.packages && lock.packages[""]) lock.packages[""].version=version;
fs.writeFileSync("package-lock.json", JSON.stringify(lock,null,2)+"\n");
' "$VERSION"

node scripts/build-runtime.mjs --target="$TARGET"
npm run check
npm run build

if [ "$TARGET" = "linux-x64" ]; then
  (cd src-tauri && LOGIKA_LAB_URL="$APP_URL" cargo build --release)
  mkdir -p dist/releases
  OUT="dist/releases/LogikaLab-$STAMP-linux-x64"
  cp src-tauri/target/release/logika-lab "$OUT"
  chmod +x "$OUT"
  SIZE=$(stat -c%s "$OUT")
  HASH=$(sha256sum "$OUT" | awk '{print $1}')
  echo "$HASH  LogikaLab-$STAMP-linux-x64" > "$OUT.sha256"
  echo "[release] built $OUT (${SIZE} bytes) sha256=$HASH"
else
  echo "[release] target $TARGET: збірка .exe виконується на Windows-машині (cargo build --release у src-tauri)"
fi
