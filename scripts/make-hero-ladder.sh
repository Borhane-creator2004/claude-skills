#!/usr/bin/env bash
# Builds the hero film ladder from one master (ideally 4K, 24 fps, 8-12 s loop).
#   AV1 (Chrome, Firefox, newer Safari): 1080 / 1440 / 2160, tiny files.
#   H.264 fallback (most Safari): 1080 / 1440 only, capped bitrate.
#   Phone portrait crop: the centre strip a phone actually shows, H.264.
#   Poster: one JPEG frame (the first paint; preload it with fetchPriority high).
# Usage: make-hero-ladder.sh master.mp4 out-dir name-prefix [crop-width-at-2160]
# Version the prefix (hero-v6-...) whenever a film changes: media is cached for a year.
set -euo pipefail
IN="$1"; OUT="$2"; P="$3"; CROPW="${4:-1800}"
mkdir -p "$OUT"
x264() { ffmpeg -v error -y -i "$IN" -vf "$1" -c:v libx264 -preset slow -tune film -crf 21 -maxrate "$2" -bufsize "$3" \
  -profile:v high -level "$4" -pix_fmt yuv420p -g 48 -an -movflags +faststart "$5"; }
av1() { ffmpeg -v error -y -i "$IN" -vf "$1" -c:v libsvtav1 -preset 6 -crf "$2" -pix_fmt yuv420p10le -g 48 -an -movflags +faststart "$3"; }

av1 "scale=1920:1080:flags=lanczos" 34 "$OUT/$P-1080.av1.mp4" &
av1 "scale=2560:1440:flags=lanczos" 34 "$OUT/$P-1440.av1.mp4" &
av1 "scale=3840:2160:flags=lanczos" 32 "$OUT/$P-2160.av1.mp4" &
wait
x264 "scale=1920:1080:flags=lanczos" 3M 6M 4.1 "$OUT/$P-1080.mp4" &
x264 "scale=2560:1440:flags=lanczos" 4.5M 9M 5.0 "$OUT/$P-1440.mp4" &
x264 "crop=$CROPW:2160:(iw-$CROPW)/2:0,scale=900:1080:flags=lanczos" 1.6M 3.2M 4.0 "$OUT/$P-phone.mp4" &
wait
ffmpeg -v error -y -ss 0.5 -i "$IN" -vf "scale=1920:-2" -frames:v 1 -q:v 3 "$OUT/$P-poster.jpg"
ls -la "$OUT" | grep "$P"
echo "Check quality: ffmpeg -i new.mp4 -i master.mp4 -lavfi '[0:v]scale=3840:2160[a];[a][1:v]ssim' -f null - (aim for SSIM > 0.98)"
