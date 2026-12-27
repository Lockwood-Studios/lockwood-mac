"""Before and after sheets from two audit captures (scripts/audit), one row each, then whole screens in pairs.

    python scripts/redraw/compare.py <captures before> <captures after> <output folder>
Files that are missing stop the run, so a sheet never shows a guess.
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

B, A, OUT = map(Path, sys.argv[1:4])
BG, INK, DIM = (32, 30, 38), (255, 244, 220), (190, 180, 165)
F = lambda n: ImageFont.load_default(size=n)
f = lambda clip, n: f'frames/{clip}/{n:05d}.png'
SLIDE, END, HOOP, RACE, WALK, ROCK = 'A30_slide_full_win', 'A38_ending_foyer', 'A27_hoops_short_long_made_win', 'A21_race_full_win', 'A31_theo_and_lucy_walk_right', 'A28_rocket_first_launch'
TEA, MEM, LAMP, SWING, HOUSE = 'A25_tea_party', 'A26_memory_boxes', 'A18_garage_ambient_lamp_moth', 'A24_playground_ambient_swing', 'A19_playhouse_ambient'

SHEETS = {
    '1-slide-and-ending': [
        ('1. The riders: two children, not one', 3, [(f(SLIDE, 100), (200, 262, 350, 362)), (f(SLIDE, 200), (200, 262, 350, 362)), (f(SLIDE, 690), (245, 262, 395, 362))]),
        ('2. Leaves and mud: they were stacked boxes and a plank', 3, [(f(SLIDE, 520), (290, 260, 440, 350)), (f(SLIDE, 600), (290, 260, 440, 350)), (f(SLIDE, 100), (285, 290, 435, 380))]),
        ('2. Hearts left: three, then after bumps', 3, [(f(SLIDE, 520), (225, 440, 375, 475)), (f('A29_slide_bumps_and_restart', 200), (225, 440, 375, 475)), (f('A29_slide_bumps_and_restart', 300), (225, 440, 375, 475))]),
        ('3. The ending from behind, and the jump', 3, [(f(END, 51), (275, 265, 385, 375)), (f(END, 113), (255, 245, 420, 385)), (f(END, 119), (255, 245, 420, 385))]),
    ],
    '2-race': [
        ('The black ring in the loop is gone', 2.5, [(f(RACE, 264), (210, 5, 390, 175)), (f(RACE, 276), (210, 5, 390, 175)), (f(RACE, 312), (210, 5, 390, 175))]),
        ('4. One race car everywhere. 9. A track with no steps in it', 2.5, [(f(RACE, 215), (270, 290, 450, 370)), (f(RACE, 215), (110, 120, 290, 200)), (f(RACE, 215), (400, 290, 580, 370))]),
        ('9. The booster button shows the booster. 8. No white strip', 2.5, [(f(RACE, 215), (360, 375, 540, 480)), ('stills/S22_memory.png', (0, 320, 180, 425))]),
    ],
    '3-children': [
        ('7. The shot: your old picture, enlarged to the right size', 3, [(f(HOOP, 90), (225, 245, 335, 350)), (f(HOOP, 100), (225, 245, 335, 350)), (f(HOOP, 520), (256, 235, 366, 340))]),
        ('10. The stomp: a jump and a landing', 3, [(f(ROCK, 326), (440, 220, 570, 385)), (f(ROCK, 334), (440, 220, 570, 385)), (f(ROCK, 339), (440, 255, 570, 420))]),
        ('6. Lucy walking. 12. Theo\'s glasses from the side', 4, [(f(WALK, 84), (40, 245, 130, 345)), (f(WALK, 96), (85, 245, 175, 345)), (f(WALK, 108), (127, 245, 217, 345))]),
    ],
    '4-toys-and-rooms': [
        ('5. The rocket you carry and its mouse pointer. 14. The silver key and the spoon', 3, [('stills/U_detail_stomp_rocket.png', (108, 402, 236, 442)), ('stills/U_detail_spoon.png', (68, 402, 148, 442)), ('stills/cursor_rocket.png', (0, 0, 50, 30))]),
        # No frame given: hammer() finds it.
        ('13. The hammer in the memory boxes', 3, [(None, None)]),
        ('11. The tea message sits over the cup. The playhouse set is pink too', 1.5, [(f(TEA, 160), (0, 190, 580, 400)), (f(HOUSE, 100), (0, 200, 320, 400))]),
        ('14. The garage lamp, and the swing\'s line that never moved', 3, [(f(LAMP, 100), (370, 0, 470, 90)), (f(SWING, 45), (370, 110, 440, 250))]),
    ],
}


def hammer(root):
    """The first open hammer in this capture: the boxes are shuffled every time, so it is never in the same place twice."""
    for n, sprites in enumerate(json.loads((root / f'pos/{MEM}.json').read_text())):
        for key, _, x, y, w, *_ in sprites:
            if key == 'mem_hammer' and w > 60:
                return f(MEM, n + 8), (x - 45, y - 45, x + 45, y + 35)
    raise SystemExit(f'no hammer in {root}')


def cell(root, item, s):
    if item[0] is None:
        item = hammer(root)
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


# Whole screens as the player sees them, old beside new, three rows of two pairs.
SCREENS = {
    'screens-1-games': [('The slide', f(SLIDE, 200)), ('The race', f(RACE, 276)), ('Basketball', f(HOOP, 100)), ('The rocket stomp', f(ROCK, 339)), ('The tea party', f(TEA, 160)), ('The memory boxes', None)],
    'screens-2-rooms': [('The ending', f(END, 113)), ('Walking', f(WALK, 108)), ('The playhouse', f(HOUSE, 100)), ('The garage', f(LAMP, 100)), ('The playground', f(SWING, 45)), ('The backpack', 'stills/S30_backpack_full_b.png')],
}
for name, screens in SCREENS.items():
    im = Image.new('RGB', (4 * 650 + 30, 3 * 530 + 10), BG)
    d = ImageDraw.Draw(im)
    for i, (title, file) in enumerate(screens):
        x, y = 10 + (i % 2) * 1320, 10 + (i // 2) * 530
        for dx, label, root in ((0, 'Before', B), (650, 'After', A)):
            d.text((x + dx, y), f'{title}: {label.lower()}', fill=INK if root == A else DIM, font=F(26))
            im.paste(Image.open(root / (file or hammer(root)[0])).convert('RGB'), (x + dx, y + 38))
    im.save(OUT / f'{name}.png', optimize=True)
    print(name, im.size)
