"""Redraws Theo and Lucy from behind (the ending, the slide) and Theo's shot, from the game's own frames.

    python scripts/redraw/children.py <folder with the original characters/*.png> <output folder>
"""
import sys
import numpy as np
from scipy import ndimage
from px import *

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])

# --- One hair colour each: the shadow at the nape comes up to a sandy brown and the dark spot on the crown goes.
THEO_HAIR = [((111, 62, 45), (150, 106, 72)), ((120, 74, 54), (150, 106, 72)), ((131, 84, 61), (172, 135, 95)), ((144, 102, 72), (187, 150, 107))]
LUCY_HAIR = [((126, 57, 23), (190, 142, 78)), ((141, 66, 29), (190, 142, 78)), ((177, 99, 63), (209, 166, 98)), ((162, 97, 50), (209, 166, 98))]


def clean_hair(f, region, shade):
    """Stray red pixels inside the hair take the shade of the hair round them."""
    rgb = f[..., :3].astype(int)
    m = region & (f[..., 3] > 0) & (rgb[..., 0] > 60) & (rgb[..., 0] - rgb[..., 1] > 58)
    for y, x in zip(*np.nonzero(m)):
        a = f[max(0, y - 2):y + 3, max(0, x - 2):x + 3].reshape(-1, 4).astype(int)
        ok = a[(a[:, 3] > 0) & (a[:, 0] > 120) & (a[:, 0] - a[:, 1] <= 58)]
        f[y, x, :3] = np.median(ok[:, :3], 0) if len(ok) else shade
    return f


def theo_head(f):
    """Hair of one back-view frame (64x96), everything above the neck."""
    top = box(f, 0, 0, 64, 20)
    swap(f, [((131, 84, 61), (207, 172, 123)), ((141, 98, 72), (207, 172, 123)), ((144, 102, 72), (207, 172, 123)), ((172, 135, 95), (207, 172, 123)), ((187, 150, 107), (214, 181, 130))], top & (np.indices((96, 64))[1] > 20) & (np.indices((96, 64))[1] < 45), 16)
    swap(f, THEO_HAIR, box(f, 0, 0, 64, 46), 12)
    y, x = np.indices((96, 64))
    return clean_hair(f, ((x - 32) / 17.5) ** 2 + ((y - 25) / 17.5) ** 2 < 1, THEO_HAIR[0][1])


def lucy_head(f):
    swap(f, LUCY_HAIR, box(f, 0, 0, 48, 39), 13)
    y, x = np.indices((72, 48))
    xs = np.nonzero(f[18, :, 3])[0]
    half = np.minimum((xs[-1] - xs[0]) / 2 - 2, 15.5 - np.maximum(0, y - 24) * .6)
    return clean_hair(f, (np.abs(x - (xs[0] + xs[-1]) / 2) < half) & (y > 10) & (y < 36), LUCY_HAIR[0][1])


def skin_over(f, flat, region, tones=SKIN):
    """A limb left one flat brown gets the skin's three tones: light inside, shade at the right and below."""
    rgb = f[..., :3].astype(int)
    m = region & (f[..., 3] > 0) & np.any([np.abs(rgb - c).max(-1) <= 22 for c in flat], axis=0)
    ink = (f[..., 3] > 0) & (rgb.max(-1) < 50)
    f[m, :3] = tones[1]
    right = np.roll(ink, -1, 1) | np.roll(ink, -1, 0)
    left = np.roll(ink, 2, 1) & ~np.roll(ink, 1, 1)
    f[m & left, :3] = tones[0]
    f[m & np.roll(right, -1, 1), :3] = tones[2]
    f[m & right, :3] = tones[2]
    return f


def shoe_sole(f):
    """The lifted shoe's sole was a black hole: a pale rubber sole with two tread bars."""
    ink = (f[..., 3] > 0) & (f[..., :3].max(-1) < 12) & box(f, 0, 74, 64, 90)
    core = ndimage.binary_erosion(ink, np.ones((3, 3)))
    lab, n = ndimage.label(core)
    for i in range(1, n + 1):
        if (lab == i).sum() < 14:
            continue
        m = near(near(lab == i)) & ink
        m = near(ndimage.binary_erosion(ndimage.binary_fill_holes(near(m)), iterations=2)) & ink & box(f, 0, 77, 64, 88)
        ys, xs = np.nonzero(m)
        f[m, :3] = (214, 224, 232)
        f[m & np.isin(np.indices(m.shape)[0], (ys.min() + 2, ys.min() + 5)), :3] = (142, 160, 184)
        f[ys.max(), xs[ys == ys.max()], :3] = (170, 184, 204)
    return f


def raised(w, h, shoulder, wrist, side, sleeve=None, r=(3.4, 2.7), palm=None):
    """A bare arm lifted up and out, with a short sleeve at the shoulder when the figure has one.
    The open hand is the one from the old arms-up slide frame."""
    skin = shaded(capsule(w, h, shoulder, wrist, *r), SKIN)
    p = palm if side < 0 else palm[:, ::-1]
    paste(skin, p, round(wrist[0] - p.shape[1] / 2 + .5), wrist[1] - p.shape[0] + 2)
    if sleeve:
        t = .3
        elbow = (shoulder[0] + (wrist[0] - shoulder[0]) * t, shoulder[1] + (wrist[1] - shoulder[1]) * t)
        paste(skin, shaded(capsule(w, h, shoulder, elbow, 4.6, 5), sleeve))
    return skin


THEO_PALM = load(SRC / 'theo_slide.png', (72, 22, 81, 31))
LUCY_PALM = load(SRC / 'lucy_slide.png', (52, 15, 60, 23))
SHOE = load(SRC / 'theo_slide.png', (72, 48, 80, 58))


def theo_back():
    s = load(SRC / 'theo_back.png')
    fr = [s[:, i * 64:(i + 1) * 64].copy() for i in range(9)]
    for i, f in enumerate(fr):
        theo_head(f)
        if 1 <= i <= 6:
            skin_over(f, [(131, 84, 61), (111, 62, 45), (133, 60, 43), (150, 64, 43)], box(f, 0, 54, 24, 76) | box(f, 43, 54, 64, 76))
            shoe_sole(f)
    # The jump: arms up in a cheer, not thumbs out to the side.
    for i, (lift, sy) in {7: (6, 53), 8: (0, 55)}.items():
        f = fr[i]
        body = f.copy()
        body[box(f, 0, 42, 18, 72) | box(f, 46, 42, 64, 72)] = 0
        o = blank(64, 96)
        for side, sx, wx in ((-1, 18, 6), (1, 45, 57)):
            paste(o, raised(64, 96, (sx, sy), (wx, 28 + lift), side, SHIRT, palm=THEO_PALM))
        fr[i] = paste(o, body)
    return np.concatenate(fr, 1), fr


def lucy_back():
    s = load(SRC / 'lucy_back.png')
    fr = [s[:, i * 48:(i + 1) * 48].copy() for i in range(9)]
    for i, f in enumerate(fr):
        lucy_head(f)
        if 1 <= i <= 6:
            skin_over(f, [(126, 57, 23), (141, 66, 29)], box(f, 0, 55, 48, 72))
    f = fr[8]
    body = f.copy()
    body[(box(f, 0, 33, 15, 48) | box(f, 34, 33, 48, 48))] = 0
    o = blank(48, 72)
    for side, sx, wx in ((-1, 16, 4), (1, 33, 43)):
        paste(o, raised(48, 72, (sx, 42), (wx, 25), side, None, (2.7, 2.2), LUCY_PALM))
    fr[8] = paste(o, body)
    return np.concatenate(fr, 1), fr


def theo_slide(back):
    """Seated, at the size he is everywhere else, so his head and arms show past Lucy."""
    b = back[0]
    out = []
    for up in (False, True):
        o = blank(64, 72)
        legs = blank(64, 72)
        for side in (-1, 1):
            cx = 31.5
            hip, knee, toe = (cx + side * 12, 66), (cx + side * 19, 64), (cx + side * 25, 62)
            paste(legs, shaded(capsule(64, 72, hip, toe, 3.2, 2.8), SKIN))
            shoe = np.pad(SHOE, ((0, 1), (0, 0), (0, 0)))
            shoe[8:10, 2:7] = (49, 66, 118, 255)
            shoe[8:10, 1] = shoe[8:10, 7] = shoe[10, 2:7] = (0, 0, 0, 255)
            paste(legs, shoe if side < 0 else shoe[:, ::-1], 0 if side < 0 else 56, 57)
            paste(legs, shaded(capsule(64, 72, hip, knee, 4.4, 4.0), DENIM))
        paste(o, legs)
        if up:
            for side, sx, wx in ((-1, 18, 7), (1, 45, 56)):
                paste(o, raised(64, 72, (sx, 49), (wx, 22), side, SHIRT, palm=THEO_PALM))
        seat = shaded(capsule(64, 72, (23, 65), (40, 65), 5.6), DENIM)
        seat[60:71, 31:33] = (*DENIM[3], 255)
        paste(o, seat)
        torso = np.zeros((96, 64), bool)
        torso[:67] = True
        if up:
            torso[48:67, :19] = False
            torso[48:67, 45:] = False
        else:
            torso |= box(b, 0, 48, 20, 78) | box(b, 43, 48, 64, 78)
        paste(o, b, 0, -5, torso)
        out.append(o)
    return np.concatenate(out, 1), out


def lucy_slide(back):
    s = load(SRC / 'lucy_slide.png')
    out = []
    for up in (False, True):
        o = blank(48, 56)
        f = s[:, 48:].copy() if up else s[:, :48].copy()
        if up:
            for side, sx, wx in ((-1, 15, 4), (1, 32, 43)):
                paste(o, raised(48, 56, (sx, 41), (wx, 21), side, None, (2.7, 2.2), LUCY_PALM))
            keep = box(f, 0, 38, 48, 56) | box(f, 16, 31, 32, 56)
            paste(o, f, 0, 4, keep)
        else:
            paste(o, f, 0, 4, box(f, 0, 30, 48, 56))
        head = np.zeros((72, 48), bool)
        head[:38] = True
        paste(o, back[0], 0, -1, head)
        out.append(o)
    return np.concatenate(out, 1), out


def theo_shoot():
    """The follow-through is the held-ball frame with the ball gone, so his head and height do not change."""
    s = load(SRC / 'theo_shoot.png')
    a, b = s[:, :64].copy(), s[:, 64:].copy()
    y, x = np.indices((96, 64))
    rgb = a[..., :3].astype(int)
    ball = (rgb[..., 0] - rgb[..., 2] > 100) & (rgb[..., 1] < 135) & (rgb[..., 2] < 50) & (x > 35)
    keep = (x <= 35) | (y >= 41) & (x <= 41) | (y >= 52) | (y >= 21) & (y <= 33) & (x <= 40) | (y > 33) & (y < 41) & (x <= 38)
    body = a.copy()
    body[~keep | ball & (y < 34)] = 0
    m = body[..., 3] > 0
    body[near(m) & ~m & (y < 44) & (x > 30) & (x < 44)] = (0, 0, 0, 255)
    # The arm reaches as high as the ball was held, with the old follow-through's open hand.
    skin = b[..., :3].astype(int)
    arm = shaded(capsule(64, 96, (41, 45), (49, 26), 3.0, 2.3), SKIN)
    palm = blank(64, 96)
    paste(palm, b, 0, 0, (x >= 43) & (y < 26) & (y > 18) & (skin[..., 0] > 90) & (skin[..., 0] - skin[..., 2] > 40))
    paste(arm, outlined(palm), 2, 2)
    arm[24:27, 48:51] = (*SKIN[1], 255)
    o = blank(64, 96)
    paste(o, arm)
    paste(o, body)
    return np.concatenate([a, o], 1)


def lucy_walk():
    """Her walk: the back of her hair as blonde as the front, and her far leg in skin, not black."""
    s = load(SRC / 'lucy.png')
    for i in range(2, 6):
        f = s[:, i * 48:(i + 1) * 48]
        y, x = np.indices((72, 48))
        swap(f, [((126, 57, 23), (190, 142, 78)), ((147, 52, 20), (190, 142, 78)), ((141, 66, 29), (190, 142, 78)), ((176, 107, 48), (209, 166, 98)), ((200, 140, 62), (228, 196, 126))],
             (y < 38) & (x < 22), 18)
        ink = (f[..., 3] > 0) & (f[..., :3].max(-1) < 40) & (y > 58)
        core = ink & np.roll(ink, 1, 0) & np.roll(ink, -1, 0) & np.roll(ink, 1, 1) & np.roll(ink, -1, 1)
        f[core, :3] = SKIN[3]
    return s


if __name__ == '__main__':
    tb, tf = theo_back(); save(tb, OUT / 'theo_back.png')
    lb, lf = lucy_back(); save(lb, OUT / 'lucy_back.png')
    save(theo_slide(tf)[0], OUT / 'theo_slide.png')
    save(lucy_slide(lf)[0], OUT / 'lucy_slide.png')
    save(theo_shoot(), OUT / 'theo_shoot.png')
    save(lucy_walk(), OUT / 'lucy.png')
