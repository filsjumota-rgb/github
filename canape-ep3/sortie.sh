# sortie 4K + 1080p : bash sortie.sh <dossier de travail>
set -e; T=$1; cd "$(dirname "$0")"; mkdir -p livrable
node rendu.cjs 2 video $T/maitre.mp4
A="-i audio/mix.wav -map 0:v -map 1:a -c:a aac -b:a 256k -shortest -movflags +faststart"
ffmpeg -v error -y -i $T/maitre.mp4 $A -c:v libx265 -preset fast -b:v 6200k -maxrate 14M -bufsize 20M -x265-params log-level=error:pools=4 -tag:v hvc1 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 livrable/transforme-un-canape-4K.mp4
ffmpeg -v error -y -i $T/maitre.mp4 $A -vf scale=1080:1920:flags=lanczos -c:v libx264 -preset slow -crf 19 -maxrate 9M -bufsize 18M -pix_fmt yuv420p livrable/transforme-un-canape-1080p.mp4
echo SORTI; ls -la livrable
