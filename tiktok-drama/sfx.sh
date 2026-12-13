#!/usr/bin/env bash
# Bruitages téléphone pour la scène des écrans (seg 3) et la réception chez Aïcha (début seg 4).
# Sons synthétisés (aucun fichier externe). Sortie : audio/sfx.wav, calé sur la vidéo finale.
set -euo pipefail
cd "$(dirname "$0")"
A=audio; R=48000
mk() { ffmpeg -v error -y -f lavfi -i "aevalsrc='$2':s=$R:d=$3" -af "aformat=channel_layouts=stereo" "$A/$1.wav"; }
mk tap   "0.5*(random(0)*2-1)*exp(-t*260)+0.35*sin(2*PI*1800*t)*exp(-t*120)" 0.06
mk type  "0.35*(random(0)*2-1)*exp(-t*400)+0.2*sin(2*PI*2400*t)*exp(-t*200)" 0.04
mk pop   "0.5*sin(2*PI*(900+2200*t)*t)*exp(-t*28)" 0.18
mk sent  "0.45*sin(2*PI*(700+5000*t)*t)*exp(-t*14)*(1-exp(-t*300))" 0.32
mk ding  "0.45*(sin(2*PI*1318.5*t)*between(t,0,0.16)*exp(-t*9)+sin(2*PI*1760*(t-0.14))*gte(t,0.14)*exp(-(t-0.14)*7))+0.12*sin(2*PI*2637*t)*exp(-t*14)" 0.75
mk buzz  "0.35*sin(2*PI*170*t)*(0.5+0.5*sin(2*PI*28*t))*between(t,0,0.22)+0.35*sin(2*PI*170*t)*(0.5+0.5*sin(2*PI*28*t))*between(t,0.32,0.54)" 0.56
# Débuts des segments (s)
L() { ffprobe -v error -show_entries format=duration -of csv=p=0 "seg/$1.mp4"; }
S3=$(echo "$(L 1)+$(L 2)" | bc -l); S4=$(echo "$S3+$(L 3)" | bc -l)
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 seg/voix.mp4)
# événement : son  instant (s, absolu)  volume
EV=(
 "tap  $(echo "$S3+0.7"|bc -l)  0.8"
 "tap  $(echo "$S3+1.9"|bc -l)  0.8"
 "pop  $(echo "$S3+2.2"|bc -l)  0.7"
 "tap  $(echo "$S3+3.9"|bc -l)  0.8"
 "pop  $(echo "$S3+4.2"|bc -l)  0.7"
 "pop  $(echo "$S3+5.2"|bc -l)  0.5"
 "tap  $(echo "$S3+6.9"|bc -l)  0.8"
 "pop  $(echo "$S3+7.2"|bc -l)  0.7"
 "tap  $(echo "$S3+11.3"|bc -l) 0.9"
)
for k in 0 1 2 3 4 5 6 7; do EV+=("type $(echo "$S3+11.7+$k*0.09"|bc -l) 0.6"); done
EV+=("sent $(echo "$S3+12.8"|bc -l) 0.9" "buzz $(echo "$S4+0.15"|bc -l) 0.8" "ding $(echo "$S4+0.2"|bc -l) 1.0")
IN=(); F=""; n=0
for e in "${EV[@]}"; do read -r s t v <<<"$e"; IN+=(-i "$A/$s.wav"); ms=$(printf '%.0f' "$(echo "$t*1000"|bc -l)")
  F="$F[$n:a]volume=$v,adelay=$ms|$ms[e$n];"; n=$((n+1)); done
M=""; for ((i=0;i<n;i++)); do M="$M[e$i]"; done
ffmpeg -v error -y "${IN[@]}" -filter_complex "${F}${M}amix=inputs=$n:normalize=0,apad,atrim=0:$D[o]" -map "[o]" -ar $R "$A/sfx.wav"
echo "sfx ok : seg3 à $S3 s, seg4 à $S4 s"
