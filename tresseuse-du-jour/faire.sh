#!/usr/bin/env bash
# Usage : MOTION_REEL_SKILL=<dossier du skill> tresseuse-du-jour/faire.sh <fiche>   (depuis la racine du dépôt)
# Fabrique livrable/<fiche>.mp4 et <fiche>-sans-son.mp4 à partir de fiches/<fiche>/. Accord écrit de la tresseuse obligatoire.
set -euo pipefail
N=$1; F=tresseuse-du-jour; K=${MOTION_REEL_SKILL:?}
[ -f "$F/fiches/$N/fiche.json" ] || { echo "Fiche introuvable : $N"; exit 1; }
printf '{"fiche":"%s"}\n' "$N" > $F/courante.json
node "$K/scripts/render.mjs" --film $F --format 9x16 --video-only
node "$K/scripts/sfx.mjs" $F
node "$K/scripts/mix.mjs" $F
mkdir -p $F/livrable
cp out/$F/final.mp4 "$F/livrable/$N.mp4"
ffmpeg -v error -y -i out/$F/video_9x16.mp4 -c copy -an "$F/livrable/$N-sans-son.mp4"
