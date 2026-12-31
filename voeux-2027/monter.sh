# assemblage final : bash monter.sh <jumota|tresseuses> <dossier out>
set -e; m=$1; O=$2; H=$(dirname $0); L=$O/$m.txt; : > $L
for s in table ciel ciel2 chambre souhaits fin; do for f in $(ls $O/plan/$m-$s/[0-9]*.jpg | grep -v tmp | sort); do echo "file '$(realpath $f)'" >> $L; echo "duration 0.0416667" >> $L; done; done
G="scale=1080:1920:flags=lanczos,eq=saturation=1.28:contrast=1.05,eq=gamma=1.22:contrast=1.06:saturation=1.1:enable='between(t,2.99,14.98)+gte(t,21.98)',unsharp=5:5:0.45"
S="acompressor=threshold=0.05:ratio=3:attack=15:release=250:makeup=2.5,loudnorm=I=-14:TP=-1.5:LRA=9"
ffmpeg -v error -y -r 24 -f concat -safe 0 -i $L -framerate 24 -i $O/tx-$m/%04d.png -i $H/audio/$m.wav -filter_complex "[0:v]setpts=N/24/TB,$G[a];[a][1:v]overlay=format=auto,format=yuv420p[v];[2:a]$S,aresample=48000[s]" -map "[v]" -map "[s]" -r 24 -c:v libx264 -preset slow -crf 20 -maxrate 9M -bufsize 18M -c:a aac -b:a 192k -movflags +faststart -t 40 $H/livrable/voeux-2027-$m.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of csv=p=0 $H/livrable/voeux-2027-$m.mp4; ls -la $H/livrable/voeux-2027-$m.mp4
