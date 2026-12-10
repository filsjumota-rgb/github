#!/usr/bin/env bash
# Scène du téléphone : la cliente (clip IA) tape sur son téléphone, et en même temps
# on voit les VRAIS écrans du site dans un téléphone au premier plan (écrans non modifiés).
# Sortie : seg/3.mp4 (14 s) ; build.sh l'utilise ensuite.
set -euo pipefail
cd "$(dirname "$0")"
CART=../out/tiktok-drama-ecrans/video_9x16.mp4
BG=${1:-clips/s3b-telephone.mp4}
# clip IA de 6 s : aller, retour, aller -> 14 s sans coupure visible
ffmpeg -v error -y -i "$BG" -filter_complex "[0:v]fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,split=3[a][b][c];[b]reverse[r];[a][r][c]concat=n=3:v=1:a=0,trim=0:14,setpts=PTS-STARTPTS[v]" -map "[v]" -an -c:v libx264 -crf 16 -preset fast seg/3-fond.mp4
BG=seg/3-fond.mp4
FD=fonts/display.ttf
T="fontfile=$FD:fontsize=58:fontcolor=white:x=(w-tw)/2:y=150:box=1:boxcolor=0x13281d@0.88:boxborderw=24"
ffmpeg -v error -y -i "$BG" -ss 10 -t 14 -i "$CART" -i ref/masque-tel.png -i ref/ombre-tel.png \
 -f lavfi -t 14 -i anullsrc=r=48000:cl=stereo -filter_complex "\
[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setpts=PTS-STARTPTS,fps=30,trim=0:14,eq=brightness=-0.03[bg];\
[1:v]fps=30,crop=760:1132:158:418,format=rgba[tel];[2:v]format=gray[mk];[tel][mk]alphamerge,scale=-1:780[telm];\
[3:v]scale=-1:862[sh];\
[bg][sh]overlay=x=6:y=H-h-14[b1];[b1][telm]overlay=x=40:y=H-h-60,\
drawtext=$T:text='Elle choisit Douala':enable='lt(t,4)',\
drawtext=$T:text='… et voit les styles et les prix':enable='between(t,4,7)',\
drawtext=$T:text='Elle trouve Aïcha':enable='between(t,7,11)',\
drawtext=$T:text='Elle lui écrit sur WhatsApp':enable='gte(t,11)',format=yuv420p,setsar=1[v]" \
 -map "[v]" -map 4:a -t 14 -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 192k -ar 48000 -ac 2 seg/3.mp4
echo ok
