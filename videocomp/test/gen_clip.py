# Generate the e2e fixture with the PC's ffmpeg: a fat, high-bitrate clip
# (testsrc2 1280x720@30, 6s, ~8 Mbps video + sine audio, about 6 MB) so the
# free quality compression and the Pro 1 MB target run both have room to
# land measurably smaller than the input.
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FF = r"D:\Muse\bin\ffmpeg.exe"
OUT = os.path.join(HERE, "_clip.mp4")
cmd = [FF, "-y", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30:duration=6",
       "-f", "lavfi", "-i", "sine=frequency=440:duration=6",
       "-c:v", "libx264", "-pix_fmt", "yuv420p", "-b:v", "8M", "-c:a", "aac", "-b:a", "128k",
       "-shortest", OUT]
r = subprocess.run(cmd, capture_output=True, text=True)
if r.returncode != 0:
    print("ffmpeg failed:", r.stderr[-500:]); sys.exit(1)
print("clip:", OUT, os.path.getsize(OUT), "bytes")
