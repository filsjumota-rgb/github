#!/bin/bash
# Assemble « Produit digi » : vidéo + calque animé + voix nettoyée + effets sonores, vitesse x1,2.
set -e
cd "$(dirname "$0")"
[ -f audio/calque.mov ] || python3 build.py
mkdir -p livrable
ffmpeg -v error -y -i in/produit-digi.mov -i audio/calque.mov -i audio/sfx.wav -filter_complex "
[0:v]fps=30,scale=1080:1920,setsar=1,split[a][b];
[b]crop=1080:960:0:500,pad=1080:1920:0:960[bas];
[a][bas]overlay=0:0:enable='gte(t,4.25)'[base];
[base][1:v]overlay=0:0:shortest=1,setpts=PTS/1.2[v];
[0:a]highpass=f=90,lowpass=f=11000,afftdn=nf=-28:tn=1,agate=threshold=0.012:ratio=3:attack=5:release=120,acompressor=threshold=0.1:ratio=3:attack=10:release=150,volume=1.6[voix];
[2:a]aresample=48000,volume=0.9[s];
[voix]aresample=48000[voix2];
[voix2][s]amix=inputs=2:normalize=0:duration=first,atempo=1.2,loudnorm=I=-14:TP=-1.5[aout]" \
  -map "[v]" -map "[aout]" -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart livrable/produit-digi-jumota.mp4
ffmpeg -v error -y -ss 18 -i livrable/produit-digi-jumota.mp4 -frames:v 1 livrable/couverture.png
ffprobe -v error -show_entries format=duration -of csv=p=0 livrable/produit-digi-jumota.mp4
