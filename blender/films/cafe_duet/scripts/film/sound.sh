#!/usr/bin/env bash
# sound.sh <out.wav> [seconds]: their song as it is (only its level), and when its last note has gone, the lake: night insects (CC0, elmoustachio, freesound 528154) and small waves at the steps (CC0, guyburns, freesound 464798), very soft
cd "$(dirname "$0")/.."; L=audio/foley_tool/dl/foley/lake; D=${2:-80}; G=${GAIN:--1.5}
ffmpeg -y -v error -i audio/song.wav -ss 12 -t 24 -i $L/528154.ogg -ss 50 -t 24 -i $L/464798.ogg -filter_complex "
[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=${G}dB,apad=whole_dur=$D[song];
[1:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=160,volume=23dB,afade=t=in:st=0:d=8:curve=qsin,adelay=61000|61000[night];
[2:a]aresample=48000,pan=stereo|c0=.82*c0|c1=.62*c0,highpass=f=140,lowpass=f=5200,aecho=.8:.5:23|41:.18|.12,volume=6dB,alimiter=limit=.07:attack=2:release=60:level=0,afade=t=in:st=0:d=6:curve=qsin,adelay=62500|62500[lap];
[song][night][lap]amix=inputs=3:normalize=0:duration=longest,atrim=0:$D,afade=t=out:st=$(awk "BEGIN{print $D-2.2}"):d=2.2,alimiter=limit=.89:level=0,aformat=sample_fmts=s16[m]" -map "[m]" "$1" && ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"
