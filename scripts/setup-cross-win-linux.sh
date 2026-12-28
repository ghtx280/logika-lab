#!/usr/bin/env bash
# Готує користувацький кроскомпіляційний тулчейн для Windows .exe на Fedora/Linux (без sudo).
# Rust (x86_64-pc-windows-msvc) + cargo-xwin + LLVM/clang-cl/lld-link/llvm-rc + Windows SDK у кеші.
set -euo pipefail
CROSS_HOME="${LOGIKA_CROSS_HOME:-$HOME/.local/share/logika-lab-cross}"
TMP="$(mktemp -d /tmp/logika-cross-setup-XXXXXX)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$CROSS_HOME/bin" "$TMP/rpms" "$TMP/cargo-xwin"

if [ ! -x "$CROSS_HOME/llvm/usr/lib64/llvm21/bin/clang-cl" ]; then
  echo "[setup] Завантажую LLVM/clang/lld (Fedora RPM, x86_64)..."
  command -v dnf >/dev/null || { echo "Потрібен dnf (Fedora) або вже встановлений $CROSS_HOME/llvm" >&2; exit 1; }
  dnf download --destdir "$TMP/rpms" clang clang-libs clang-resource-filesystem lld lld-libs llvm
  mkdir -p "$CROSS_HOME/llvm"
  found=0
  for rpm in "$TMP"/rpms/*.x86_64.rpm; do
    [ -f "$rpm" ] || continue
    found=1
    rpm2cpio "$rpm" | (cd "$CROSS_HOME/llvm" && cpio -idmu --quiet 2>/dev/null) || true
  done
  [ "$found" = 1 ] || { echo "RPM не завантажено" >&2; exit 1; }
fi

if [ ! -x "$CROSS_HOME/cargo/bin/cargo" ]; then
  echo "[setup] Встановлюю Rust stable + target x86_64-pc-windows-msvc..."
  curl -sSfL https://static.rust-lang.org/rustup/dist/x86_64-unknown-linux-gnu/rustup-init -o "$TMP/rustup-init"
  chmod +x "$TMP/rustup-init"
  CARGO_HOME="$CROSS_HOME/cargo" RUSTUP_HOME="$CROSS_HOME/rustup" "$TMP/rustup-init" -y --no-modify-path --profile minimal --default-toolchain stable --target x86_64-pc-windows-msvc
fi

if [ ! -x "$CROSS_HOME/bin/cargo-xwin" ]; then
  echo "[setup] Завантажую cargo-xwin v0.25.0..."
  curl -sSfL https://github.com/rust-cross/cargo-xwin/releases/download/v0.25.0/cargo-xwin-v0.25.0.x86_64-unknown-linux-musl.tar.gz -o "$TMP/cargo-xwin.tgz"
  tar xzf "$TMP/cargo-xwin.tgz" -C "$TMP/cargo-xwin"
  install -m755 "$TMP/cargo-xwin/cargo-xwin" "$CROSS_HOME/bin/cargo-xwin"
fi

echo "[setup] Готово: $CROSS_HOME"
echo "[setup] Тепер: bash scripts/release.sh win-x64"
