G="eq=contrast=1.08:saturation=1.12:gamma=0.97,colorbalance=rs=-0.03:bs=0.04:rh=0.05:bh=-0.05:rm=0.02:bm=-0.02,curves=master='0/0.02 0.25/0.22 0.75/0.8 1/0.97',unsharp=5:5:0.4"
k=0; > list.txt
while read n id ss fr sp cx; do
 k=$((k+1)); if [ $((k%2)) = 0 ]; then Z="1.10-0.06*n/$fr"; else Z="1.04+0.06*n/$fr"; fi
 ffmpeg -nostdin -v error -y -ss $ss -i ../real/src/$id.mp4 -an -vf "setpts=PTS/$sp,fps=30,scale=-2:'1920*($Z)':eval=frame,crop=1080:1920:x='max(0,min(iw-1080,iw*$cx-540))':y='(ih-1920)/2',$G,format=yuv420p" -frames:v $fr -c:v libx264 -preset fast -crf 12 shots/$n.mp4
 echo "file 'shots/$n.mp4'" >> list.txt
 echo "$n $(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 shots/$n.mp4)/$fr"
done < shots.txt
ffmpeg -nostdin -v error -y -f lavfi -i color=white:s=1080x1920:r=30 -frames:v 191 -pix_fmt yuv420p -c:v libx264 -crf 12 shots/W.mp4; echo "file 'shots/W.mp4'" >> list.txt
ffmpeg -nostdin -v error -y -f concat -safe 0 -i list.txt -c copy base.mp4
ffprobe -v error -count_frames -show_entries stream=nb_read_frames -of csv=p=0 base.mp4
