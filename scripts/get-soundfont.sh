#!/usr/bin/env bash
# Fetch the MuseScore General soundfont (MIT, about 40 MB) into assets/ for audio/compose.py.
# Any General MIDI .sf2/.sf3 works instead: set SOUNDFONT=<path>.
set -euo pipefail
cd "$(dirname "$0")/.." && mkdir -p assets
curl -fL https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3 -o assets/MuseScore_General.sf3
echo "assets/MuseScore_General.sf3"
