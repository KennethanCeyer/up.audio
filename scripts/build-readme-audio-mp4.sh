#!/usr/bin/env bash
# Build compact playable MP4 audio previews from up.audio WAV demos and monochrome waveform SVGs.
# Upload the generated MP4 files via GitHub's README web editor (drag-and-drop) to obtain
# https://github.com/user-attachments/assets/<uuid> inline player URLs.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ASSETS_DIR="${ROOT}/docs/assets"
OUT_DIR="${ROOT}/docs/assets/mp4"
mkdir -p "${OUT_DIR}"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "error: ffmpeg is required (install via apt/brew)" >&2
  exit 1
fi

TRACKS=("fm_chords" "karplus_arp" "moog_synth")

for name in "${TRACKS[@]}"; do
  wav="${ASSETS_DIR}/${name}.wav"
  svg="${ASSETS_DIR}/${name}_wave.svg"
  png="${OUT_DIR}/${name}_wave.png"
  mp4="${OUT_DIR}/${name}.mp4"

  if [ ! -f "${wav}" ]; then
    echo "skip: missing ${wav}" >&2
    continue
  fi

  if command -v rsvg-convert >/dev/null 2>&1 && [ -f "${svg}" ]; then
    rsvg-convert -w 960 -h 220 --background-color="#000000" "${svg}" -o "${png}"
    ffmpeg -y -loop 1 -i "${png}" -i "${wav}" \
      -vf "scale=960:220:force_original_aspect_ratio=decrease,pad=960:220:(ow-iw)/2:(oh-ih)/2:color=black" \
      -c:v libx264 -tune stillimage -pix_fmt yuv420p -r 1 \
      -c:a aac -b:a 128k -shortest -movflags +faststart \
      "${mp4}"
    rm -f "${png}"
  else
    ffmpeg -y -i "${wav}" \
      -filter_complex "[0:a]showwavespic=s=960x220:colors=white,format=yuv420p[v]" \
      -map "[v]" -map "0:a" \
      -c:v libx264 -tune stillimage -pix_fmt yuv420p -r 1 \
      -c:a aac -b:a 128k -shortest -movflags +faststart \
      "${mp4}"
  fi

  echo "ok   built ${mp4}"
done
