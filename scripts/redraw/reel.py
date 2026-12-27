"""One video with old and new side by side. python scripts/redraw/reel.py <before> <after> <out.mp4>  (needs ffmpeg)"""
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

B, A, OUT = map(Path, sys.argv[1:4])
PARTS = [('1-2. The slide', 'A30_slide_full_win', 85, 385), ('2. Hearts after a bump', 'A29_slide_bumps_and_restart', 130, 330), ('3. The ending', 'A38_ending_foyer', 15, 190),
         ('4. The race car', 'A21_race_full_win', 195, 345), ('6. Lucy walking', 'A31_theo_and_lucy_walk_right', 68, 144),
         ('7. The shot', 'A27_hoops_short_long_made_win', 485, 600)]
p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1284x520', '-r', '30', '-i', '-',
                      '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(OUT)], stdin=subprocess.PIPE)
font = ImageFont.load_default(size=22)
for title, clip, a, b in PARTS:
    bar = Image.new('RGB', (1284, 520), (32, 30, 38))
    d = ImageDraw.Draw(bar)
    d.text((12, 6), f'Before    {title}', fill=(190, 180, 165), font=font)
    d.text((656, 6), 'After', fill=(255, 244, 220), font=font)
    for i in range(a, b):
        for x, r in ((0, B), (644, A)):
            bar.paste(Image.open(r / 'frames' / clip / f'{i:05d}.png').convert('RGB'), (x, 40))
        p.stdin.write(bar.tobytes())
p.stdin.close()
sys.exit(p.wait())
