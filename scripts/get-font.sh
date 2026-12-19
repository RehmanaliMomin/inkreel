#!/usr/bin/env bash
# Fetch Kalam (SIL Open Font License; Latin + Devanagari handwriting) into engine/fonts/ so every machine renders the same.
# Without it the engine falls back to BRAND.font (Noteworthy on macOS, else a system cursive).
set -euo pipefail
cd "$(dirname "$0")/../engine" && mkdir -p fonts
base=https://github.com/google/fonts/raw/main/ofl/kalam
curl -fsSL "$base/Kalam-Regular.ttf" -o fonts/hand.ttf
curl -fsSL "$base/Kalam-Bold.ttf" -o fonts/hand-bold.ttf
curl -fsSL "$base/OFL.txt" -o fonts/OFL.txt
echo "engine/fonts: hand.ttf, hand-bold.ttf (Kalam, OFL)"
