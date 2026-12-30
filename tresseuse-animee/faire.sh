#!/bin/bash
# Usage : SK=<motion-reel> tresseuse-animee/faire.sh <fiche>   (depuis la racine du dépôt). Accord écrit de la tresseuse obligatoire.
set -e; N=$1; A=tresseuse-animee; [ -f $A/fiches/$N/fiche.json ] || { echo "Fiche introuvable : $N"; exit 1; }
echo "{\"fiche\":\"$N\"}" > $A/courante.json; DUREE=$(python3 -c "import json;print(json.load(open('$A/fiches/$N/fiche.json')).get('duree',22))"); export DUREE; sed -i -E "s/\"duration\": [0-9]+/\"duration\": $DUREE/" $A/film.json
MOTION_REEL_SKILL=$SK uv run $A/audio/score.py
node $SK/scripts/render.mjs --film $A --format 9x16 --fps 30 --video-only | tail -1; node $SK/scripts/mix.mjs $A | tail -2
mkdir -p $A/livrable; cp out/$A/final.mp4 $A/livrable/$N.mp4
