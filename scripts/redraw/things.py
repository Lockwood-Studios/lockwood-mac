"""Redraws the race car (above, side), the foam rocket's icon, the slide's leaves, mud and heart, and the bottom
strip of the race and memory pictures. Everything comes from the game's own pixels but the mud, which starts from
PixelLab asset AS-0085.

    python scripts/redraw/things.py <public/assets of main> <AS-0085 png> <output folder>
"""
import sys
import numpy as np
from scipy import ndimage
from px import *

SRC, MUD, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
C = {'K': (0, 0, 0), 'O': (229, 84, 28), 'H': (250, 140, 58), 'S': (160, 46, 18), 'W': (252, 246, 234), 'G': (206, 200, 196),
     'N': (30, 42, 78), 'B': (109, 166, 190), 'T': (58, 56, 68), 'L': (120, 120, 134), 'Y': (255, 214, 92), 'R': (190, 30, 30)}


def art(rows):
    a = blank(max(map(len, rows)), len(rows))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in C:
                a[y, x] = (*C[c], 255)
    return a


CAR_TOP = [
    '................................',
    '................................',
    '....KKKKKKK.........KKKKKKK.....',
    '....KTLLLTK.........KTLLLTK.....',
    '..KKKKKKKKKKKKKKKKKKKKKKKKKKK...',
    '.KHHHHHHHHHHHHHHHHHHHHHHHHHHHKK.',
    '.KOOOOOOKKKKKKKKKKKKOOOOOOOOYYK.',
    '.KROOOOKNBBNHHHHHNBBKOOOOOOOYWK.',
    '.KROOOOKNNBNOOOOONNBKOOOOOOOOOK.',
    '.KWWWWWKNNNNWWWWWNNNKWWWWWWWWWWK',
    '.KWWWWWKNNNNWWWWWNNNKWWWWWWWWWWK',
    '.KGGGGGKNNNNGGGGGNNNKGGGGGGGGGGK',
    '.KROOOOKNNNNOOOOONNNKOOOOOOOOOK.',
    '.KROOOOKNNNNOOOOONNNKOOOOOOOYWK.',
    '.KSOOOOOKKKKKKKKKKKKOOOOOOOOYYK.',
    '.KSSSSSSSSSSSSSSSSSSSSSSSSSSSKK.',
    '..KKKKKKKKKKKKKKKKKKKKKKKKKKK...',
    '....KTTTTTK.........KTTTTTK.....',
    '....KKKKKKK.........KKKKKKK.....',
    '................................',
]
CAR_SIDE = [
    '................................',
    '................................',
    '...........KKKKKKKKK............',
    '.........KKWWWWWWWWWKK..........',
    '........KHGGGGGGGGGGGHK.........',
    '.......KHNBBNNKKNBBNNNHK........',
    '......KHNBBNNNKONBBNNNNHK.......',
    '..KKKKHNNNNNNNKONNNNNNNNHKKKK...',
    '.KWWWWHHHHHHHHHOHHHHHHHHHWWWWKK.',
    '.KROOOOOOOOOOOOKOOOOOOOOOOOOOYYK',
    '.KROOOOOOOOOOOOKKOOOOOOOOOOOOYYK',
    '.KWWWWWWWWWWWWWKWWWWWWWWWWWWWWWK',
    '.KSOOKKKKKOOOOOKOOOOOKKKKKOOOOSK',
    '.KSSKTTTTTKSSSSKSSSSKTTTTTKSSSSK',
    '..KKKTLLLTKKKKKKKKKKKTLLLTKKKKK.',
    '....KTLWLTK.........KTLWLTK.....',
    '....KTLLLTK.........KTLLLTK.....',
    '.....KTTTK...........KTTTK......',
    '......KKK.............KKK.......',
    '................................',
]
F = {'O': (255, 148, 66), 'H': (255, 184, 112), 'S': (214, 96, 32), 'W': (252, 252, 252), 'G': (204, 204, 210), 'B': (44, 104, 176)}
ROCKET = [
    '...........KK...........',
    '..........KWWK..........',
    '.........KWWWGK.........',
    '.........KWWWGK.........',
    '.........KBBBBK.........',
    '.........KBBBBK.........',
    '.........KWWWGK.........',
    '.........KKKKKK.........',
    '.........KHOOSK.........',
    '.........KHOOSK.........',
    '.........KHOOSK.........',
    '.........KHOOSK.........',
    '.........KHOOSK.........',
    '........KKHOOSKK........',
    '.......KWKHOOSKGK.......',
    '......KWWKHOOSKGGK......',
    '.....KWWWKHWGSKGGGK.....',
    '....KWWWWKHWGSKGGGGK....',
    '....KWWWWKHWGSKGGGGK....',
    '....KWWKKKHWGSKKKGGK....',
    '....KKKK.KKWGKK.KKKK....',
    '..........KWGK..........',
    '..........KKKK..........',
    '........................',
]


def leaves():
    """A heap of the same leaves that drift through the playground, large enough to be told apart."""
    s = load(SRC / 'ambient/leaf.png')
    kinds = [s[:, i * 16:(i + 1) * 16] for i in range(3)]
    tint = {'red': (1.0, .62, .8), 'gold': (1.02, 1.12, .9), 'orange': (1.12, 1.05, 1.0), 'brown': (.78, .74, .9)}
    o = blank(52, 32)
    # x, y, which leaf, quarter turns, mirrored, tint: the back of the heap first
    for x, y, k, turn, flip, t in [
        (18, 1, 1, 0, 0, 'brown'), (8, 6, 0, 1, 0, 'orange'), (29, 4, 2, 1, 1, 'gold'), (19, 6, 2, 0, 0, 'red'),
        (1, 13, 1, 1, 0, 'gold'), (35, 11, 0, 0, 1, 'red'), (11, 13, 2, 3, 0, 'brown'), (27, 12, 1, 3, 1, 'orange'),
        (19, 15, 0, 0, 0, 'gold'), (3, 16, 2, 2, 0, 'red'), (35, 16, 1, 2, 0, 'gold'), (11, 16, 1, 0, 1, 'orange'), (27, 16, 2, 0, 1, 'red')]:
        p = np.rot90(kinds[k], turn).copy()
        if flip:
            p = p[:, ::-1].copy()
        dark = p[..., :3].max(-1) < 95
        p[..., :3] = np.clip(p[..., :3] * np.array(tint[t]) * 1.08, 0, 255).astype(np.uint8)
        p[dark & (p[..., 3] > 0), :3] = (58, 24, 10)
        paste(o, p, x, y)
    m = ndimage.binary_fill_holes(o[..., 3] > 0)
    o[m & (o[..., 3] == 0)] = (92, 40, 16, 255)
    return outlined(o)


def mud():
    """The splat seen flat on the slide: AS-0085 pressed to 60x26, with a clean outline and a wet shine."""
    im = Image.open(MUD).convert('RGBA')
    im = im.crop(im.getbbox())
    a = np.array(im)
    m = a[..., 3] > 0
    m &= ~((a[..., 0] > 140) & (a[..., 0] < 180) & (a[..., 1] > 100) & (a[..., 1] < 130))  # its soft shadow
    m = ndimage.binary_fill_holes(m)
    small = np.array(Image.fromarray((m * 255).astype(np.uint8)).resize((58, 24), Image.BOX)) > 120
    small = np.pad(small, 1)
    inner = small & ~near(~small)
    o = blank(60, 26)
    o[small] = (24, 10, 4, 255)
    o[inner] = (112, 62, 30, 255)
    up = np.pad(inner, ((1, 0), (0, 0)))[:-1]
    down = np.pad(inner, ((0, 1), (0, 0)))[1:]
    down2 = np.pad(inner, ((0, 2), (0, 0)))[2:]
    o[inner & ~up] = (178, 118, 66, 255)
    o[inner & ~down2] = (82, 42, 20, 255)
    o[inner & ~down] = (62, 28, 14, 255)
    for x0, x1, y in [(15, 23, 9), (17, 20, 10), (33, 38, 8), (36, 45, 14)]:
        for x in range(x0, x1):
            if inner[y, x]:
                o[y, x] = (214, 162, 104, 255) if x0 < x < x1 - 1 else (150, 92, 48, 255)
    return o


def heart():
    """A heart to be counted on brown: bright red, a cream rim, an ink line."""
    rows = ['...KKK....KKK...', '..KCCCK..KCCCK..', '.KCRRRCKKCRRRCK.', 'KCRPPRRCCRRRRRCK', 'KCRPRRRRRRRRRRCK', 'KCRRRRRRRRRRRRCK', 'KCRRRRRRRRRRRDCK',
            '.KCRRRRRRRRRDCK.', '..KCRRRRRRRDCK..', '...KCRRRRRDCK...', '....KCRRRDCK....', '.....KCRDCK.....', '......KCCK......', '.......KK.......']
    col = {'K': (0, 0, 0), 'C': (255, 240, 214), 'R': (232, 48, 52), 'P': (255, 166, 158), 'D': (176, 24, 40)}
    a = blank(16, 14)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in col:
                a[y, x] = (*col[c], 255)
    return a


def to_the_edge(name):
    """The last 12 rows were left white: carry the picture down by mirroring the rows above."""
    a = load(SRC / name)
    a[388:400] = a[376:388][::-1]
    return a


BOOSTER = [
    '........................',
    '..KKKKKKKKKKKKKKKKKKKK..',
    '..KLLLLLLLLLLLLLLLLLLK..',
    '..KUUUUUUUUUUUUUUUUUDK..',
    '..KUUUUUUUUUUUUUUUUUDK..',
    '..KDDDDDDDDDDDDDDDDDDK..',
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    'RRRRRRRRRRRRRRRRRRRRRRRR',
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    'OOOGHOOGHOOGHOOGHOOGHOOO',
    'OOOGHOOGHOOGHOOGHOOGHOOO',
    'PPPGHPPGHPPGHPPGHPPGHPPP',
    'OOOGHOOGHOOGHOOGHOOGHOOO',
    'OOOGHOOGHOOGHOOGHOOGHOOO',
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    'RRRRRRRRRRRRRRRRRRRRRRRR',
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    '..KLLLLLLLLLLLLKKKKLLK..',
    '..KUUUUUUUUUUUKeeggKUK..',
    '..KUUUUUUUUUUUKegggKUK..',
    '..KUUUUUUUUUUUKggggKDK..',
    '..KDDDDDDDDDDDDKKKKDDK..',
    '..KKKKKKKKKKKKKKKKKKKK..',
    '........................',
]
SPOON = [
    '........................', '........................',
    '...............KKKK.....', '.............KKWWGGK....', '............KWWGGGGSK...', '............KWGGGGGSK...', '...........KWGGGGGSDK...',
    '...........KWGGGGSSDK...', '...........KGGGGSSDK....', '...........KGSSSSDKK....', '...........KDSDDDKK.....', '..........KWGKKKK.......',
    '.........KWGDK..........', '........KWGDK...........', '.......KWGDK............', '......KWGDK.............', '.....KWGDK..............',
    '....KWGDK...............', '...KWGGK................', '..KWGGDK................', '..KGGDK.................', '...KKK..................',
    '........................', '........................',
]
KEY = [
    '........................', '........................',
    '............KKKKKKKKK...', '............KWWWWWWSK...', '............KWGGGGSDK...', '............KWGKKGSDK...', '............KWK..KSDK...',
    '............KWK..KSDK...', '............KWGKKSSDK...', '............KGGGSSSDK...', '...........KWGSDDDDDK...', '..........KWGDKKKKKK....',
    '.........KWGDK..........', '........KWGDK...........', '.......KWGDK............', '......KWGGDKK...........', '.....KWGDGSDK...........',
    '....KWGDKKDK............', '...KWGGDKKK.............', '...KGDGSDK..............', '...KKKKDK...............', '......KK................',
    '........................', '........................',
]
ROLLERS = {'K': (24, 14, 8), 'L': (110, 180, 250), 'U': (52, 130, 228), 'D': (30, 84, 170), 'R': (196, 78, 22), 'O': (247, 140, 46), 'P': (255, 170, 80),
           'G': (150, 150, 160), 'H': (90, 90, 100), 'g': (93, 255, 74), 'e': (216, 255, 208)}
SILVER = {'K': (0, 0, 0), 'W': (250, 252, 255), 'G': (206, 212, 224), 'S': (160, 168, 186), 'D': (112, 118, 140)}


def drawn(rows, col):
    a = blank(24, 24)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in col:
                a[y, x] = (*col[c], 255)
    return a


def hammer():
    """The handle was the cardboard's own brown with a brown outline: an ink outline and a light edge."""
    a = load(SRC / 'memory/hammer.png')
    y, x = np.indices(a.shape[:2])
    on = a[..., 3] > 0
    rim = on & near(~on)
    handle = on & (y - x > 1) & (y > 9)
    a[rim] = (0, 0, 0, 255)
    inner = handle & ~rim
    a[inner, :3] = (232, 150, 78)
    a[inner & np.roll(rim, 1, 1), :3] = (255, 226, 172)
    a[inner & np.roll(rim, -1, 1), :3] = (186, 96, 48)
    return a


def lamp():
    """Only the lamp: the scraps of ceiling and wall cut out with it go, and the bulb glows instead of being a blank."""
    a = load(SRC / 'garage/lamp.png')
    lab, n = ndimage.label(a[..., 3] > 0)
    sizes = ndimage.sum(np.ones(lab.shape), lab, range(1, n + 1))
    keep = np.zeros(lab.shape, bool)
    for i, size in enumerate(sizes, 1):
        rgb = a[lab == i][:, :3].mean(0)
        if size > 150 or rgb.min() > 200 or rgb.max() < 45:
            keep |= lab == i
    a[~keep] = 0
    bulb = keep & (a[..., :3].min(-1) > 200) & (np.indices(lab.shape)[0] > 40)
    ys, xs = np.nonzero(bulb)
    cx, cy = xs.mean(), ys.mean() + 1
    y, x = np.indices(lab.shape)
    d = np.hypot(x - cx, y - cy)
    a[bulb, :3] = (255, 214, 120)
    a[bulb & (d < 5), :3] = (255, 236, 170)
    a[bulb & (d < 3), :3] = (255, 252, 232)
    e = near(bulb) & (a[..., 3] == 0)
    a[e] = (150, 92, 46, 255)
    return a


def no_still_chain():
    """The old painted swing's chain hung still beside the moving one: the wall, porch and trees go on behind it."""
    a = load(SRC / 'playground/bg_0.png')
    a[128:225, 412] = a[128:225, 411]
    a[128:225, 413] = a[128:225, 414]
    return a


def pink_tea_set():
    """The tea set in the playhouse, in the pink of the one on the table in the game."""
    a = load(SRC / 'playhouse/bg_0.png')
    x0, y0, x1, y1 = 88, 238, 200, 298
    s = a[y0:y1, x0:x1]
    lab, _ = ndimage.label(s[..., :3].max(-1) > 40)
    ramp = [(0, (110, 40, 46)), (95, (182, 68, 64)), (125, (189, 82, 68)), (150, (214, 98, 88)), (172, (232, 115, 105)), (192, (243, 150, 136)), (222, (252, 208, 190)), (255, (255, 240, 230))]
    for seed in ((248, 149), (262, 152), (276, 112), (258, 162), (270, 180), (282, 145), (277, 180), (288, 146), (257, 168), (279, 157)):
        i = lab[seed[0] - y0, seed[1] - x0]
        if not i:
            continue
        m = lab == i
        assert m.sum() < 700, seed
        rgb = s[m][:, :3].astype(float)
        lum = rgb @ (.35, .5, .15)
        tea = (rgb[:, 0] < 160) & (rgb[:, 1] < 70)
        new = np.stack([np.interp(lum, [r[0] for r in ramp], [r[1][c] for r in ramp]) for c in range(3)], 1)
        new[tea] = rgb[tea]
        s[m, :3] = new.astype(np.uint8)
    return a


if __name__ == '__main__':
    save(art(CAR_TOP), OUT / 'race/car_top.png')
    save(art(CAR_SIDE), OUT / 'race/car_side.png')
    C.update(F)
    save(art(ROCKET), OUT / 'items/stomp_rocket.png')
    save(leaves(), OUT / 'slide/obstacle_leaf.png')
    save(mud(), OUT / 'slide/obstacle_mud.png')
    save(heart(), OUT / 'slide/heart.png')
    save(drawn(BOOSTER, ROLLERS), OUT / 'race/booster_icon.png')
    save(drawn(SPOON, SILVER), OUT / 'items/spoon.png')
    save(drawn(KEY, SILVER), OUT / 'items/garage_key.png')
    save(hammer(), OUT / 'memory/hammer.png')
    save(lamp(), OUT / 'garage/lamp.png')
    # The race picture and the loop's near rail come from scripts/race_track.py.
    for n, a in (('memory/bg_0.png', to_the_edge('memory/bg_0.png')), ('playground/bg_0.png', no_still_chain()), ('playhouse/bg_0.png', pink_tea_set())):
        im = Image.fromarray(a).convert('RGB')
        (OUT / n).parent.mkdir(parents=True, exist_ok=True)
        im.save(OUT / n, optimize=True)
