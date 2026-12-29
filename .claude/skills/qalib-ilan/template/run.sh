#!/usr/bin/env bash
# run.sh still 1.2,4,9   -> st/sheet.jpg to look at      run.sh full [out.mp4]  -> finished video
set -euo pipefail
[ -d node_modules/three ] || npm i --silent --no-audit --no-fund three@0.170 @fontsource/cairo
if [ "${1:-}" = still ]; then rm -rf st; node rend.js st "$2"; ffmpeg -v error -y -pattern_type glob -i 'st/s_*.jpg' -vf "scale=390:-1,tile=6x3" -frames:v 1 st/sheet.jpg; exit; fi
D=$(python3 -c "import json;print(json.load(open('ad.json'))['duration'])"); P=$(nproc)
for i in $(seq 0 $((P-1))); do node rend.js fr all 30 "$D" "$i/$P" & done; wait   # stops and resumes: finished frames are kept
[ "$(ls fr | wc -l)" = "$(python3 -c "print(round($D*30))")" ] || { echo "frames missing"; exit 1; }
[ -f sfx/flaps.wav ] || { mkdir -p sfx; python3 -I sfx.py; mv flaps.wav hoop.wav sfx/; }
python3 -I mix.py
ffmpeg -v error -y -framerate 30 -i fr/f%04d.jpg -i mix.wav -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "${2:-ad.mp4}"
