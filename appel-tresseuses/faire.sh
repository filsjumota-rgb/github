#!/bin/bash
# Usage : SK=<motion-reel> appel-tresseuses/faire.sh 3d|anime   (depuis la racine du dépôt)
set -e; V=$1; F=appel-tresseuses; echo "{\"version\":\"$V\"}" > $F/version.json
[ -f $F/audio/music.wav ] || MOTION_REEL_SKILL=$SK uv run $F/audio/score.py
cp $F/audio/sfx-$V.wav $F/audio/sfx.wav
node $SK/scripts/render.mjs --film $F --format 9x16 --fps 30 --video-only | tail -2
node $SK/scripts/mix.mjs $F | tail -3
mkdir -p $F/livrable; cp out/$F/final.mp4 $F/livrable/appel-tresseuse-du-jour-$V.mp4
