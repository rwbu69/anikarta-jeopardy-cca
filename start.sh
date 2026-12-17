#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

install_node() {
  case "$(uname -s)" in
    Darwin)
      if ! command -v brew >/dev/null 2>&1; then
        echo "[ERROR] Homebrew tidak ditemukan. Pasang Homebrew dari https://brew.sh/ atau Node.js LTS dari https://nodejs.org/, lalu jalankan ulang." >&2
        exit 1
      fi
      echo "[INFO] Memasang Node.js LTS menggunakan Homebrew..."
      brew install node
      ;;
    Linux)
      run_as_root() {
        if [ "$(id -u)" -eq 0 ]; then
          "$@"
        elif command -v sudo >/dev/null 2>&1; then
          sudo "$@"
        else
          echo "[ERROR] Perintah sudo tidak ditemukan. Jalankan script sebagai root atau pasang Node.js LTS secara manual." >&2
          exit 1
        fi
      }

      if command -v apt-get >/dev/null 2>&1; then
        echo "[INFO] Memasang Node.js menggunakan apt..."
        run_as_root apt-get update
        run_as_root apt-get install -y nodejs npm
      elif command -v dnf >/dev/null 2>&1; then
        echo "[INFO] Memasang Node.js menggunakan dnf..."
        run_as_root dnf install -y nodejs npm
      elif command -v zypper >/dev/null 2>&1; then
        echo "[INFO] Memasang Node.js menggunakan zypper..."
        run_as_root zypper --non-interactive install nodejs npm
      elif command -v apk >/dev/null 2>&1; then
        echo "[INFO] Memasang Node.js menggunakan apk..."
        run_as_root apk add --no-cache nodejs npm
      else
        echo "[ERROR] Package manager Linux yang didukung tidak ditemukan (apt, dnf, zypper, atau apk)." >&2
        echo "Pasang Node.js LTS secara manual dari https://nodejs.org/, lalu jalankan ulang." >&2
        exit 1
      fi
      ;;
    *)
      echo "[ERROR] Sistem operasi ini tidak didukung oleh start script." >&2
      exit 1
      ;;
  esac
}

if ! command -v node >/dev/null 2>&1; then
  install_node
fi

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js belum tersedia setelah instalasi. Buka terminal baru lalu jalankan ulang." >&2
  exit 1
fi

if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit((major === 20 && minor >= 19) || major > 22 || (major === 22 && minor >= 12) ? 0 : 1)'; then
  echo "[ERROR] Versi Node.js $(node --version) tidak didukung. Gunakan Node.js ^20.19.0 atau >=22.12.0." >&2
  echo "Perbarui Node.js melalui package manager atau dari https://nodejs.org/, lalu jalankan ulang." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[ERROR] npm tidak ditemukan. Pasang ulang Node.js LTS dari https://nodejs.org/." >&2
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[INFO] Mengunduh dan memasang dependency project..."
  npm ci
fi

echo "[INFO] Menjalankan aplikasi di http://localhost:5173 ..."
npm run dev -- --open
