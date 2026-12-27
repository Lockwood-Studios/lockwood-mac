"""Before and after sheets from two audit captures (scripts/audit), one row each.

    python scripts/redraw/compare.py <captures before> <captures after> <output folder>
Files that are missing stop the run, so a sheet never shows a guess.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

B, A, OUT = map(Path, sys.argv[1:4])
BG, INK, DIM = (32, 30, 38), (255, 244, 220), (190, 180, 165)
F = lambda n: ImageFont.load_default(size=n)
f = lambda clip, n: f'frames/{clip}/{n:05d}.png'
SLIDE, END, HOOP, RACE, WALK, ROCK = 'A30_slide_full_win', 'A38_ending_foyer', 'A27_hoops_short_long_made_win', 'A21_race_full_win', 'A31_theo_and_lucy_walk_right', 'A28_rocket_first_launch'

SHEETS = {
    '1-slide': [
        ('1. The riders: two children, not one', 3, [(f(SLIDE, 100), (200, 262, 350, 362)), (f(SLIDE, 200), (200, 262, 350, 362)), (f(SLIDE, 690), (245, 262, 395, 362))]),
        ('2. Leaves and mud: they were stacked boxes and a plank', 3, [(f(SLIDE, 520), (290, 260, 440, 350)), (f(SLIDE, 600), (290, 260, 440, 350)), (f(SLIDE, 100), (285, 290, 435, 380))]),
        ('2. Hearts left on the status bar: three, then after bumps', 3, [(f(SLIDE, 520), (225, 440, 375, 475)), (f('A29_slide_bumps_and_restart', 200), (225, 440, 375, 475)), (f('A29_slide_bumps_and_restart', 300), (225, 440, 375, 475))]),
    ],
    '2-children': [
        ('3. The ending: brown limbs, crown spot and black shoe sole gone', 3, [(f(END, 38), (245, 290, 355, 400)), (f(END, 51), (275, 265, 385, 375)), (f(END, 51), (310, 290, 420, 400))]),
        ('3. The jump: arms up, not thumbs out', 3, [(f(END, 113), (255, 245, 420, 385)), (f(END, 119), (255, 245, 420, 385))]),
        ('6. Lucy walking: her far leg was black; one hair colour all round', 4, [(f(WALK, 84), (20, 265, 100, 350)), (f(WALK, 96), (68, 265, 148, 350)), (f(WALK, 108), (110, 265, 190, 350))]),
        ('7. The shot: he no longer shrinks when he lets go', 3, [(f(HOOP, 90), (225, 245, 335, 350)), (f(HOOP, 100), (225, 245, 335, 350)), (f(HOOP, 520), (256, 245, 366, 350))]),
    ],
    '3-toys': [
        ('4. One race car everywhere, and it shows on the track', 3, [(f(RACE, 215), (270, 300, 430, 375)), (f(RACE, 276), (220, 10, 380, 85)), ('stills/S20_race.png', (360, 400, 520, 475))]),
        ('5. The stomp rocket: the one you carry is the one that flies', 3, [('stills/U_detail_stomp_rocket.png', (60, 400, 300, 480)), (f(ROCK, 200), (430, 250, 600, 370))]),
        ('8. White strip under the race and memory pictures', 1.5, [('stills/S20_race.png', (0, 330, 320, 420)), ('stills/S22_memory.png', (0, 330, 320, 420))]),
    ],
}


def cell(root, item, s):
    im = Image.open(root / item[0]).convert('RGB').crop(item[1])
    return im.resize((round(im.width * s), round(im.height * s)), Image.NEAREST)


OUT.mkdir(parents=True, exist_ok=True)
for name, rows in SHEETS.items():
    blocks = [(t, [[cell(r, it, s) for it in items] for r in (B, A)]) for t, s, items in rows]
    w = max(sum(c.width + 10 for c in b[1][0]) for b in blocks) + 110
    h = sum(44 + 2 * (max(c.height for c in b[1][0]) + 8) + 12 for b in blocks) + 10
    im = Image.new('RGB', (w, h), BG)
    d = ImageDraw.Draw(im)
    y = 10
    for t, pair in blocks:
        d.text((14, y + 6), t, fill=INK, font=F(24))
        y += 44
        for label, cells in zip(('Before', 'After'), pair):
            d.text((14, y + 8), label, fill=INK if label == 'After' else DIM, font=F(22))
            x = 100
            for c in cells:
                im.paste(c, (x, y))
                x += c.width + 10
            y += max(c.height for c in cells) + 8
        y += 12
    im.save(OUT / f'{name}.png', optimize=True)
    print(name, im.size)
