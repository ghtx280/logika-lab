#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="${1:-all}"
case "$TARGET" in
  all) TARGETS=(linux-x64 win-x64) ;;
  linux-x64|win-x64) TARGETS=("$TARGET") ;;
  *) echo "Usage: bash scripts/release.sh [all|linux-x64|win-x64]" >&2; exit 2 ;;
esac
STAMP="$(date +%y%m%d%H%M)"
VERSION="0.0.$STAMP"
APP_URL="${LOGIKA_LAB_URL:-https://logika-lab-d3249d.vercel.app}"
echo "[release] version=$VERSION targets=${TARGETS[*]} url=$APP_URL"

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

for t in "${TARGETS[@]}"; do
  if [ "$t" = "win-x64" ] && [ ! -d resources/python/win32-x64 ] && [ ! -d ../logika-offline/resources/python/win32-x64 ]; then
    node scripts/fetch-python.mjs --target=win32-x64
  fi
  runtime_target="$t"
  [ "$t" = "win-x64" ] && runtime_target="win32-x64"
  node scripts/build-runtime.mjs --target="$runtime_target"
done
npm run check
npm run build
mkdir -p dist/releases

if [[ " ${TARGETS[*]} " == *" linux-x64 "* ]]; then
  (cd src-tauri && LOGIKA_LAB_URL="$APP_URL" cargo build --release)
  OUT="dist/releases/LogikaLab-$STAMP-linux-x64"
  cp src-tauri/target/release/logika-lab "$OUT"
  chmod +x "$OUT"
  SIZE=$(stat -c%s "$OUT")
  HASH=$(sha256sum "$OUT" | awk '{print $1}')
  echo "$HASH  LogikaLab-$STAMP-linux-x64" > "$OUT.sha256"
  echo "[release] built $OUT (${SIZE} bytes) sha256=$HASH"
fi

if [[ " ${TARGETS[*]} " == *" win-x64 "* ]]; then
  CROSS_HOME="${LOGIKA_CROSS_HOME:-$HOME/.local/share/logika-lab-cross}"
  if [ ! -x "$CROSS_HOME/cargo/bin/cargo" ] || [ ! -x "$CROSS_HOME/bin/cargo-xwin" ] || [ ! -x "$CROSS_HOME/llvm/usr/lib64/llvm21/bin/clang-cl" ]; then
    echo "[release] Немає кроскомпіляційного тулчейну в $CROSS_HOME." >&2
    echo "[release] Запусти: bash scripts/setup-cross-win-linux.sh" >&2
    exit 1
  fi
  export CARGO_HOME="$CROSS_HOME/cargo"
  export RUSTUP_HOME="$CROSS_HOME/rustup"
  export XWIN_CACHE_DIR="$CROSS_HOME/xwin-cache"
  export LD_LIBRARY_PATH="$CROSS_HOME/llvm/usr/lib64${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
  export PATH="$CROSS_HOME/llvm/usr/lib64/llvm21/bin:$CROSS_HOME/cargo/bin:$CROSS_HOME/bin:$PATH"
  (cd src-tauri && LOGIKA_LAB_URL="$APP_URL" cargo xwin build --release --target x86_64-pc-windows-msvc)
  OUT="dist/releases/LogikaLab-$STAMP-win-x64.exe"
  cp src-tauri/target/x86_64-pc-windows-msvc/release/logika-lab.exe "$OUT"
  SIZE=$(stat -c%s "$OUT")
  HASH=$(sha256sum "$OUT" | awk '{print $1}')
  echo "$HASH  LogikaLab-$STAMP-win-x64.exe" > "$OUT.sha256"
  echo "[release] built $OUT (${SIZE} bytes) sha256=$HASH"
fi
