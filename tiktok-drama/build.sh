#!/usr/bin/env bash
# Montage « drama » : scènes IA (vidIQ + ElevenLabs) + vrais écrans du site + fin, sans dessin animé.
set -euo pipefail
cd "$(dirname "$0")"
CART=../out/tiktok-drama-ecrans/video_9x16.mp4
FD=fonts/display.ttf; FU=fonts/ui.ttf
V="scale=1080:1920:flags=lanczos,fps=30,format=yuv420p,setsar=1"
ENC="-c:v libx264 -crf 17 -preset medium -c:a aac -b:a 192k -ar 48000 -ac 2"
ia() { # $1 clip  $2 sous-titre  $3 out  $4 début (s)
  ffmpeg -v error -y -ss "${4:-0}" -i "clips/$1" -vf "$V,\
drawtext=fontfile=$FD:textfile=txt/$2:fontsize=66:fontcolor=white:line_spacing=10:x=(w-tw)/2:y=h-560:box=1:boxcolor=0x13281d@0.85:boxborderw=26:text_align=center" \
  -af "aresample=48000" $ENC "seg/$3"
}
iaw() { # clip paysage : $1 clip $2 sous-titre $3 out $4 expression du centre x (fraction)
  ffmpeg -v error -y -i "clips/$1" -vf "crop=ih*9/16:ih:x='clip(($4)*iw-ih*9/32,0,iw-ih*9/16)':y=0,$V,\
drawtext=fontfile=$FD:textfile=txt/$2:fontsize=66:fontcolor=white:line_spacing=10:x=(w-tw)/2:y=h-560:box=1:boxcolor=0x13281d@0.85:boxborderw=26:text_align=center" \
  -af "aresample=48000" $ENC "seg/$3"
}
cart() { # $1 début  $2 durée  $3 out
  ffmpeg -v error -y -ss "$1" -t "$2" -i "$CART" -f lavfi -t "$2" -i anullsrc=r=48000:cl=stereo -vf "$V" -map 0:v -map 1:a $ENC -shortest "seg/$3"
}
ia s1-miroir.mp4 s1.txt 1.mp4
ia s2-idee.mp4 s2.txt 2.mp4
./telephone.sh             # cliente qui tape (IA) + vrais écrans du site dans un téléphone
ia s3-aicha.mp4 s3.txt 4.mp4
iaw s5-vocal.mp4 s5.txt 5.mp4 0.5
iaw s6-tresses.mp4 s6.txt 6.mp4 "if(lt(t,2),0.66,if(lt(t,3.6),0.55,0.5))"
ia s7-merci.mp4 s7.txt 7.mp4 0.6
cart 55 5 8a.mp4          # fin : tresseuses237.com
ffmpeg -v error -y -i seg/8a.mp4 -vf "tpad=stop_mode=clone:stop_duration=3" -af "apad=pad_dur=3" $ENC seg/8.mp4
printf "file '%s.mp4'\n" 1 2 3 4 5 6 7 8 > seg/list.txt
ffmpeg -v error -y -f concat -safe 0 -i seg/list.txt -c copy seg/voix.mp4
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 seg/voix.mp4)
./sfx.sh                  # bruitages téléphone (audio/sfx.wav)
# offsets des scènes parlées pour baisser la musique
read -r -a L <<<"$(for i in 1 2 3 4 5 6 7 8; do ffprobe -v error -show_entries format=duration -of csv=p=0 seg/$i.mp4; done | tr '\n' ' ')"
o=0; EXPR=""; for i in 0 1 2 3 4 5 6 7; do e=$(echo "$o+${L[$i]}" | bc -l); if [[ $i == 0 || $i == 1 || $i == 3 || $i == 4 || $i == 6 ]]; then EXPR="$EXPR+between(t,$o,$e)"; fi; o=$e; done
# Version A : musique makossa (baissée pendant les dialogues) + voix
ffmpeg -v error -y -i seg/voix.mp4 -i ../tiktok-dessin-anime/audio/music.wav -i audio/sfx.wav -filter_complex \
 "[1:a]atrim=0:$D,volume='if(0$EXPR,0.28,0.9)':eval=frame,afade=t=out:st=$(echo "$D-1.5"|bc -l):d=1.5[m];[0:a]volume=1.6[v];[2:a]volume=1.4[s];[v][m][s]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k livrable/drama-avec-musique.mp4
# Version B : voix + bruitages, pour ajouter « O si tapa lambo » dans TikTok
ffmpeg -v error -y -i seg/voix.mp4 -i audio/sfx.wav -filter_complex "[0:a][1:a]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k livrable/drama-sans-musique-pour-tiktok.mp4
printf "Regardez ce qu'elle a trouvé" > txt/couv3.txt   # couverture : cliente + vrais écrans
ffmpeg -v error -y -ss 13 -i seg/3-fond.mp4 -ss 13 -i seg/3.mp4 -filter_complex "[1:v]crop=560:830:20:1070[p];[0:v][p]overlay=20:1070,\
drawtext=fontfile=$FD:text='Elle cherchait une':fontsize=96:fontcolor=white:x=(w-tw)/2:y=150:borderw=7:bordercolor=0x0e2a1c,\
drawtext=fontfile=$FD:text='bonne tresseuse...':fontsize=96:fontcolor=0xF2B632:x=(w-tw)/2:y=265:borderw=7:bordercolor=0x0e2a1c,\
drawtext=fontfile=$FD:textfile=txt/couv3.txt:fontsize=60:fontcolor=white:x=(w-tw)/2:y=405:box=1:boxcolor=0x13281d@0.9:boxborderw=22" -frames:v 1 -q:v 2 livrable/couverture.png
echo "durée: $D"
