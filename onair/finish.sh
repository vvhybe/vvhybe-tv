#!/bin/sh
# finish.sh <rendered films> <mixes> <out> <films…>: each film with its sound, as the channel serves it: H.264 (High),
# small enough to stream, a key frame each second so it can be joined in its middle, in the colours of high definition,
# which many televisions take for granted. Whole, at 60 frames a second; and in <out>/light at 30, for the televisions of
# before 2021, which are only promised level 4.1. Beside it, the still that stands for it (the second its logo stands whole).
set -eu
films=$1 mixes=$2 out=$3
shift 3
mkdir -p "$out/light"

# encode <to> <frames a second> <level> <crf> <most, in Mbit/s>
encode() {
  ffmpeg -nostdin -v error -y -i "$films/$name.mp4" -i "$mixes/$name.wav" -map 0:v -map 1:a \
    -vf "fps=$2,scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv" \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
    -c:v libx264 -preset slow -crf "$4" -maxrate "$5M" -bufsize "$5M" -profile:v high -level "$3" -pix_fmt yuv420p -g "$2" \
    -threads 4 -c:a aac -b:a 192k -movflags +faststart "$1/$name.mp4"
  echo "$1/$name $(($(stat -c %s "$1/$name.mp4") / 1000)) kB"
}

for name in "$@"; do
  case $name in opening) still=25 ;; leave | enter) still=7.2 ;; *) still=7.6 ;; esac
  encode "$out" 60 4.2 23 9
  encode "$out/light" 30 4.0 26 4
  ffmpeg -nostdin -v error -y -ss "$still" -i "$films/$name.mp4" -frames:v 1 -vf scale=1280:-1 -q:v 4 "$out/$name.jpg"
done
