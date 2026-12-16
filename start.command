#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed. Please install Node.js LTS from https://nodejs.org/"
  read -r -p "Press Enter to exit..."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[INFO] Installing dependencies for the first time..."
  npm install
fi

echo "[INFO] Starting CCA ANIKARTA on http://localhost:5173 ..."
npm run dev -- --open
