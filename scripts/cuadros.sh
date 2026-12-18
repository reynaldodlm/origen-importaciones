#!/usr/bin/env bash
# Parte un clip en cuadros webp para la secuencia que avanza con el scroll.
# Uso: scripts/cuadros.sh clip.mp4 public/visuales/video/travesia [cuadros_por_segundo]
set -euo pipefail
in="$1"; out="$2"; fps="${3:-24}"
mkdir -p "$out/d" "$out/m"
ffmpeg -loglevel error -y -i "$in" -an -vf "fps=$fps,scale=1600:-2:flags=lanczos" -c:v libwebp -quality 72 "$out/d/frame-%04d.webp"
ffmpeg -loglevel error -y -i "$in" -an -vf "fps=$((fps/2)),scale=800:-2:flags=lanczos" -c:v libwebp -quality 66 "$out/m/frame-%04d.webp"
echo "escritorio: $(ls "$out/d" | wc -l) cuadros · celular: $(ls "$out/m" | wc -l) cuadros"
# Fondos en bucle: versión ligera sin audio
# ffmpeg -i clip.mp4 -an -vf scale=1920:-2 -c:v libx264 -crf 26 -preset slow -movflags +faststart fondo.mp4
# ffmpeg -i clip.mp4 -an -vf scale=720:-2 -c:v libx264 -crf 30 -preset slow -movflags +faststart fondo-720.mp4
