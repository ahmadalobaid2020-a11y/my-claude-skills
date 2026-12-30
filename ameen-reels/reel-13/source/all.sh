for k in 0 1 2 3; do python3 scene.py $k 4 & done; wait
ffmpeg -v error -y -f concat -i l.txt -c copy hf/assets/scene.mp4
cd hf && HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_BROWSER_PATH=/opt/pw-browsers/chromium HYPERFRAMES_CHROME_SANDBOX=0 ../../../reallife/tools/node_modules/.bin/hyperframes render -w 4 -f 30 -o ../raw5.mp4 --quiet >../r.log 2>&1
cd .. && ffmpeg -v error -y -i raw5.mp4 -i ../in.mp4 -map 0:v -map 1:a -c copy -movflags +faststart ameen-reel-13-where-does-this-go-v5.mp4; ls -la *v5.mp4
