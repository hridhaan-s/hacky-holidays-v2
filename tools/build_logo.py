import math
import random
import sys

import pathops
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

FONT = sys.argv[1]
OUT = sys.argv[2]

rng = random.Random(4)
font = TTFont(FONT)
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
upm = font["head"].unitsPerEm

INK = "#16205a"
LETTER = "#f2f9ff"
WAVE = "#7cc4f5"
EDGE = "#9fd3fa"
PILL = "#16205a"
PILL_TEXT = "#f2f9ff"
ACCENT = "#ffcf5c"


def union(paths):
    out = pathops.Path()
    for p in paths:
        out = pathops.op(out, p, pathops.PathOp.UNION)
    return out


def inter(a, b):
    return pathops.op(a, b, pathops.PathOp.INTERSECTION)


def rotate_glyph(ch, size, x, y, rot):
    name = cmap[ord(ch)]
    g = glyphs[name]
    s = size / upm
    w = g.width * s
    p = pathops.Path()
    g.draw(TransformPen(p.getPen(), (s, 0, 0, -s, 0, 0)))
    cx, cy = w / 2, -size * .36
    a = math.radians(rot)
    ca, sa = math.cos(a), math.sin(a)
    q = pathops.Path()
    pen = q.getPen()
    tp = TransformPen(pen, (ca, sa, -sa, ca, x + cx - (cx * ca - cy * sa), y + cy - (cx * sa + cy * ca)))
    p.draw(tp)
    q.simplify()
    return q, w


def word(text, size, x, y, track, tilts, bobs):
    parts = []
    cx = x
    for i, ch in enumerate(text):
        p, w = rotate_glyph(ch, size, cx, y + bobs[i % len(bobs)], tilts[i % len(tilts)])
        parts.append(p)
        cx += w + track
    return parts


def from_svg(d, transform=(1, 0, 0, 1, 0, 0), closed=True):
    p = pathops.Path()
    parse_path(d, TransformPen(p.getPen(), transform))
    if closed:
        p.simplify()
    return p


def stroke(p, width):
    q = pathops.Path(p)
    q.stroke(width, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    q.convertConicsToQuads()
    q.simplify()
    return union([q, p])


def offset(p, dx, dy):
    q = pathops.Path()
    p.draw(TransformPen(q.getPen(), (1, 0, 0, 1, dx, dy)))
    return q


def svgd(p):
    d = []
    for verb, pts in p:
        if verb == pathops.PathVerb.MOVE:
            d.append("M%.1f %.1f" % pts[0])
        elif verb == pathops.PathVerb.LINE:
            d.append("L%.1f %.1f" % pts[0])
        elif verb == pathops.PathVerb.QUAD:
            d.append("Q%.1f %.1f %.1f %.1f" % (pts[0] + pts[1]))
        elif verb == pathops.PathVerb.CUBIC:
            d.append("C%.1f %.1f %.1f %.1f %.1f %.1f" % (pts[0] + pts[1] + pts[2]))
        elif verb == pathops.PathVerb.CLOSE:
            d.append("Z")
    return "".join(d)


def sparkle(cx, cy, r):
    k = r * .18
    return from_svg(
        f"M{cx} {cy - r} C{cx + k} {cy - k} {cx + k} {cy - k} {cx + r} {cy} "
        f"C{cx + k} {cy + k} {cx + k} {cy + k} {cx} {cy + r} "
        f"C{cx - k} {cy + k} {cx - k} {cy + k} {cx - r} {cy} "
        f"C{cx - k} {cy - k} {cx - k} {cy - k} {cx} {cy - r}Z"
    )


def snowflake(cx, cy, r, w):
    arms = pathops.Path()
    lines = []
    for i in range(6):
        a = math.radians(i * 60 - 90)
        ex, ey = cx + math.cos(a) * r, cy + math.sin(a) * r
        lines.append(f"M{cx} {cy}L{ex:.1f} {ey:.1f}")
        mx, my = cx + math.cos(a) * r * .58, cy + math.sin(a) * r * .58
        for side in (-1, 1):
            b = a + side * math.radians(42)
            lines.append(f"M{mx:.1f} {my:.1f}L{mx + math.cos(b) * r * .32:.1f} {my + math.sin(b) * r * .32:.1f}")
    p = from_svg("".join(lines), closed=False)
    q = pathops.Path(p)
    q.stroke(w, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    q.convertConicsToQuads()
    q.simplify()
    return q


def pill(text, size, x, y, padx, pady):
    parts = word(text, size, x + padx, y + size * .78 + pady, size * .02, [0], [0])
    t = union(parts)
    xmin, ymin, xmax, ymax = t.bounds
    w = (xmax - xmin) + padx * 2
    h = size + pady * 2
    r = h / 2
    rect = from_svg(f"M{x + r} {y}H{x + w - r}A{r} {r} 0 0 1 {x + w - r} {y + h}H{x + r}A{r} {r} 0 0 1 {x + r} {y}Z")
    return rect, t, (x, y, w, h)


def led(cx, cy, s):
    dome = from_svg(
        f"M{cx - s} {cy + s * .2}V{cy - s * .5}A{s} {s} 0 0 1 {cx + s} {cy - s * .5}V{cy + s * .2}Z"
    )
    rim = from_svg(f"M{cx - s * 1.25} {cy + s * .2}H{cx + s * 1.25}V{cy + s * .62}H{cx - s * 1.25}Z")
    legs = from_svg(f"M{cx - s * .45} {cy + s * .62}V{cy + s * 1.9}M{cx + s * .45} {cy + s * .62}V{cy + s * 1.6}", closed=False)
    lq = pathops.Path(legs)
    lq.stroke(s * .32, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    lq.convertConicsToQuads()
    return union([dome, rim, lq])


size = 210
l1 = word("hacky", size, 40, 230, -size * .06, [-7, 5, -4, 6, -5], [0, -10, 6, -6, 8])
l2 = word("holidays", size, 0, 420, -size * .07, [5, -5, 4, -6, 6, -4, 5, -6], [6, -8, 8, -4, 6, -8, 4, -6])
letters1 = union(l1)
letters2 = union(l2)
letters = union([letters1, letters2])

lb = letters.bounds

waves = []
for top, amp, length in ((.56, 14, 120), (.7, 12, 140)):
    for line_box in (letters1.bounds, letters2.bounds):
        x0, y0, x1, y1 = line_box
        ty = y0 + (y1 - y0) * top
        d = f"M{x0 - 60} {ty}"
        x = x0 - 60
        while x < x1 + 60:
            d += f" Q{x + length / 4} {ty - amp} {x + length / 2} {ty} T{x + length} {ty}"
            x += length
        d += f" V{y1 + 80} H{x0 - 60}Z"
        waves.append(inter(from_svg(d), letters))

hc_rect, hc_text, hc_box = pill("hack club", 34, letters1.bounds[2] - 60, letters1.bounds[1] + 10, 22, 10)
tag_rect, tag_text, tag_box = pill("design a pcb", 40, lb[0] + 40, lb[3] + 4, 26, 12)
gift_rect, gift_text, gift_box = pill("gift it", 40, tag_box[0] + tag_box[2] + 18, lb[3] + 4, 26, 12)

v2_r = 62
v2_cx = lb[2] + 20
v2_cy = (letters2.bounds[1] + letters2.bounds[3]) / 2 - 30
v2_circle = from_svg(f"M{v2_cx - v2_r} {v2_cy}A{v2_r} {v2_r} 0 1 1 {v2_cx + v2_r} {v2_cy}A{v2_r} {v2_r} 0 1 1 {v2_cx - v2_r} {v2_cy}Z")
v2_text = union(word("v2", 64, v2_cx - 38, v2_cy + 24, -4, [-8, 6], [0, -4]))

icons_fill = [
    sparkle(lb[0] + 110, lb[1] - 6, 22),
    sparkle(v2_cx + 70, v2_cy - 90, 22),
    sparkle(lb[2] - 40, lb[3] - 10, 18),
]
flake = snowflake(lb[0] + 6, lb[1] + 70, 48, 12)
bulb = led(lb[0] - 18, letters2.bounds[1] + 96, 24)

body = union([letters, hc_rect, tag_rect, gift_rect, v2_circle, flake, bulb] + icons_fill)
outline = stroke(body, 34)
edge = offset(stroke(body, 34), 9, 12)

xmin, ymin, xmax, ymax = union([outline, edge]).bounds
pad = 6
vb = (xmin - pad, ymin - pad, xmax - xmin + pad * 2, ymax - ymin + pad * 2)

layers = [
    (edge, EDGE, 1),
    (outline, INK, 1),
    (letters, LETTER, 1),
]
for w in waves[:2]:
    layers.append((w, WAVE, .4))
for w in waves[2:]:
    layers.append((w, WAVE, .6))
layers += [
    (hc_rect, "#ec3750", 1),
    (hc_text, "#ffffff", 1),
    (tag_rect, EDGE, 1),
    (tag_text, INK, 1),
    (gift_rect, ACCENT, 1),
    (gift_text, INK, 1),
    (v2_circle, ACCENT, 1),
    (v2_text, INK, 1),
    (flake, LETTER, 1),
    (bulb, ACCENT, 1),
]
for s in icons_fill:
    layers.append((s, ACCENT, 1))

body_svg = "\n".join(
    f'<path fill="{c}"{"" if o == 1 else f" fill-opacity=\"{o}\""} d="{svgd(p)}"/>' for p, c, o in layers
)
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb[0]:.0f} {vb[1]:.0f} {vb[2]:.0f} {vb[3]:.0f}" '
    f'width="{vb[2]:.0f}" height="{vb[3]:.0f}" role="img" aria-label="Hacky Holidays v2">\n{body_svg}\n</svg>\n'
)
open(OUT, "w").write(svg)
print(OUT, len(svg) // 1024, "KB", [round(v) for v in vb])
