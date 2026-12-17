#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! bash "$(dirname "$0")/start.sh"; then
  read -r -p "Tekan Enter untuk keluar..."
  exit 1
fi
