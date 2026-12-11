#!/bin/bash
# Ajoute la musique de fond (synthétisée, libre de droits) sous la voix, avec baisse automatique quand il parle.
set -e
cd "$(dirname "$0")"
V=livrable/produit-digi-jumota-4k.mp4
ffmpeg -v error -y -i $V -i audio/musique.wav -filter_complex "
[0:a]asplit=2[voix][cle];
[1:a]aresample=48000,volume=0.32,afade=t=out:st=40.8:d=2[m];
[m][cle]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=300[md];
[voix][md]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart livrable/produit-digi-jumota-4k-musique.mp4
