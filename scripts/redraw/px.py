"""Small pixel helpers for the redraws: capsule limbs with an outline and three-tone shading, recolouring, outlines."""
from pathlib import Path
import numpy as np
from PIL import Image

ASSETS = Path(__file__).resolve().parents[2] / 'public' / 'assets'
SKIN = ((250, 206, 171), (245, 180, 133), (231, 138, 104), (190, 96, 66))
SHIRT = ((171, 226, 241), (155, 208, 223), (109, 166, 190), (71, 118, 147))
DENIM = ((109, 150, 175), (71, 112, 147), (49, 78, 120), (30, 42, 78))
INK = (0, 0, 0)


def load(path, box=None):
    im = Image.open(path).convert('RGBA')
    return np.array(im.crop(box) if box else im)


def blank(w, h):
    return np.zeros((h, w, 4), np.uint8)


def save(a, path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(a).save(path, optimize=True)


def paste(dst, src, dx=0, dy=0, mask=None):
    """Draw src's opaque pixels on dst, moved by (dx, dy); what falls outside is dropped."""
    ys, xs = np.nonzero((src[..., 3] > 0) & (mask if mask is not None else True))
    y, x = ys + dy, xs + dx
    ok = (y >= 0) & (y < dst.shape[0]) & (x >= 0) & (x < dst.shape[1])
    dst[y[ok], x[ok]] = src[ys[ok], xs[ok]]
    return dst


def near(m):
    """The mask grown by one pixel up, down, left and right."""
    o = m.copy()
    o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
    return o


def outlined(a, ink=INK):
    m = a[..., 3] > 0
    e = near(m) & ~m
    a[e] = (*ink, 255)
    return a


def shaded(mask, tones):
    """Fill a mask in four tones, lit from the upper left, with a black outline round it."""
    a = blank(mask.shape[1], mask.shape[0])
    a[mask] = (*tones[1], 255)
    def edge(dy, dx):
        s = np.zeros_like(mask)
        s[max(0, dy):mask.shape[0] + min(0, dy), max(0, dx):mask.shape[1] + min(0, dx)] = \
            mask[max(0, -dy):mask.shape[0] + min(0, -dy), max(0, -dx):mask.shape[1] + min(0, -dx)]
        return mask & ~s
    lit = edge(0, 2) & ~edge(0, 1)
    dark = edge(0, -1) | edge(-1, 0)
    a[lit] = (*tones[0], 255)
    a[edge(0, -2)] = (*tones[2], 255)
    a[dark] = (*tones[2], 255)
    a[edge(0, -1) & edge(-1, 0)] = (*tones[3], 255)
    return outlined(a)


def capsule(w, h, p, q, r0, r1=None):
    """A limb: the pixels within r0 (at p) to r1 (at q) of the line from p to q."""
    r1 = r0 if r1 is None else r1
    y, x = np.mgrid[0:h, 0:w]
    dx, dy = q[0] - p[0], q[1] - p[1]
    t = np.clip(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy), 0, 1)
    return np.hypot(x - p[0] - t * dx, y - p[1] - t * dy) <= r0 + (r1 - r0) * t


def swap(a, pairs, region=None, tol=14):
    """Change colours: every pixel within tol of a listed colour becomes its partner, inside region."""
    src = a[..., :3].astype(int).copy()
    on = a[..., 3] > 0
    if region is not None:
        on &= region
    for old, new in pairs:
        m = on & (np.abs(src - old).max(-1) <= tol)
        a[m, :3] = new
    return a


def box(a, x0, y0, x1, y1):
    m = np.zeros(a.shape[:2], bool)
    m[y0:y1, x0:x1] = True
    return m
