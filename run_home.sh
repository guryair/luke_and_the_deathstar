#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
PORT="${1:-5500}"
exec python3 serve_lan.py "$PORT"
