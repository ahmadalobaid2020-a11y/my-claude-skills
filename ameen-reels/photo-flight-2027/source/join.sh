while pgrep -f "ease2.py" >/dev/null; do sleep 1; done
python3 ease2.py 0 1 R            # fills any gap
for a in 0 1 2 3; do python3 fly.py $a 4 V3 & done; wait
[ $(ls R | wc -l) = 252 ] && [ $(ls V3 | wc -l) = 456 ] || { echo MISSING $(ls R | wc -l) $(ls V3 | wc -l); exit 1; }
ffmpeg -v error -y -framerate 48 -i V3/%04d.png -framerate 48 -start_number 24 -i R/%04d.png -i ../ny/out.mp4 -i full3.wav -filter_complex "[0:v]format=yuv420p,setsar=1,settb=1/48[a];[1:v]format=yuv420p,setsar=1,settb=1/48[o];[2:v]fps=48,format=yuv420p,setsar=1,settb=1/48[b];[a][o][b]concat=n=3:v=1[v]" -map "[v]" -map 3:a -r 48 -c:v libx264 -preset fast -crf 17 -c:a aac -b:a 192k -movflags +faststart f3_tmp.mp4 && mv f3_tmp.mp4 final3.mp4 && echo DONE
