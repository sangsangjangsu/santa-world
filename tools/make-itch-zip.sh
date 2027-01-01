#!/bin/sh
# itch.io 업로드용 zip 만들기: 저장소 맨 위에서  sh tools/make-itch-zip.sh  →  santa-world-itch.zip
# (index.html 이 zip 맨 위에 오고, Vercel 전용 파일(api)·NFT·문서는 뺍니다)
set -e
OUT="${1:-santa-world-itch.zip}"
rm -f "$OUT"
zip -qr -9 "$OUT" index.html daily.js dino-home.js seasons.js snow-letter.js snow-steps.js bingsu.js season-station.js season-cat.js bombom.js summer.js autumn.js carousel.js manifest.webmanifest icons lib models audio textures video gallery \
  -x '*.md' '*/.DS_Store'
unzip -l "$OUT" | tail -1
