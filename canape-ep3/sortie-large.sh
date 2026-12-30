# version YouTube 16:9 : bash sortie-large.sh <dossier de travail>
set -e; T=$1; cd "$(dirname "$0")"; mkdir -p livrable
LARGE=1 node rendu.cjs 2 video $T/maitre-large.mp4
A="-i audio/mix.wav -map 0:v -map 1:a -c:a aac -shortest -movflags +faststart"
ffmpeg -v error -y -i $T/maitre-large.mp4 $A -b:a 160k -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset medium -crf 22 -maxrate 3500k -bufsize 7M -pix_fmt yuv420p livrable/canape-youtube-1080p.mp4
ffmpeg -v error -y -i $T/maitre-large.mp4 $A -b:a 256k -c:v libx265 -preset fast -b:v 6200k -maxrate 14M -bufsize 20M -x265-params log-level=error:pools=4 -tag:v hvc1 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 livrable/canape-youtube-4K.mp4
echo SORTI; ls -la livrable
