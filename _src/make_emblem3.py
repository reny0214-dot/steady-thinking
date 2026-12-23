# Steady Thinking 엠블럼 v3: 실제 돌처럼 불규칙한 돌탑.
# - 돌마다 윤곽에 낮은 주파수 굴곡(2~5차)을 넣고, 닿는 면(윗면·아랫면)은 눌러 납작하게.
# - 아래 돌의 윗면에 다음 돌의 아랫면이 실제로 얹히도록 자동으로 쌓는다.
# - 각 돌의 무게중심을 한 축(x=32)에 맞춘다 = 흔들림 없이.
import math, sys, random
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

def raw_stone(rx, ry, rot, seed, flat_top=.55, flat_bot=.45, skew=0.0, N=160):
    rnd = random.Random(seed)
    harm = [(k, rnd.uniform(.05, .10) / (k ** .7), rnd.uniform(0, 2 * math.pi)) for k in (2, 3, 4, 5)]
    pts = []
    for i in range(N):
        t = 2 * math.pi * i / N
        r = 1 + sum(a * math.cos(k * t + ph) for k, a, ph in harm)
        x = rx * math.cos(t) * r
        y = ry * math.sin(t) * r
        # 닿는 면 납작하게 (위: y<0, 아래: y>0)
        if y < -ry * flat_top: y = -ry * flat_top + (y + ry * flat_top) * .55
        if y > ry * flat_bot: y = ry * flat_bot + (y - ry * flat_bot) * .4
        y += skew * (x / rx) * ry
        c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        pts.append((x * c - y * s, x * s + y * c))
    return pts

def centroid(p):
    A = cx = cy = 0
    for (x0, y0), (x1, y1) in zip(p, p[1:] + p[:1]):
        cr = x0 * y1 - x1 * y0; A += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr
    A /= 2; return cx / (6 * A), cy / (6 * A)

def edge(p, x0, half, top):
    ys = [y for x, y in p if abs(x - x0) <= half]
    return min(ys) if top else max(ys)

def build(spec, gap=1.4, axis=32, base_y=60):
    stones = []; prev = None
    for (rx, ry, rot, seed, ft, fb, sk, dx) in spec:
        p = raw_stone(rx, ry, rot, seed, ft, fb, sk)
        cx, _ = centroid(p)
        p = [(x - cx + axis + dx, y) for x, y in p]
        if prev is None:
            off = base_y - max(y for _, y in p)
        else:
            half = min(rx, prev[1]) * .55
            off = edge(prev[0], axis, half, True) - gap - edge(p, axis, half, False)
        p = [(x, y + off) for x, y in p]
        stones.append(p); prev = (p, rx)
    ys = [y for st in stones for _, y in st]; sh = 32 - (min(ys) + max(ys)) / 2
    return [[(x, y + sh) for x, y in st] for st in stones]

def path(stones):
    return ' '.join('M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in s) + 'Z' for s in stones)

# (rx, ry, 기울기, 모양 seed, 윗면 납작, 아랫면 납작, 비틀림, 축에서 살짝 비킴)
VARIANTS = {
 'A': [(23, 10.0, -2.0, 11, .72, .58, .05, 0), (17, 9.2, 4.0, 23, .72, .6, -.08, .6), (12.5, 8.4, -5.0, 37, .75, .6, .06, -.5), (8.0, 6.8, 7, 41, .8, .62, -.05, .3)],
 'B': [(24, 8.4, 1.5, 5, .7, .55, -.04, 0), (16.5, 8.5, -3.5, 17, .74, .6, .10, -.5), (12, 7.1, 5.0, 29, .74, .6, -.06, .6), (7.6, 6.3, -8, 53, .8, .65, .08, -.2)],
 'C': [(24, 9.0, -1.0, 71, .72, .56, .07, 0), (16, 10.0, 3.0, 83, .7, .6, -.05, .4), (13, 7.6, -6.5, 97, .75, .6, .09, -.6), (7.4, 7.2, 5, 101, .8, .65, -.04, .2)],
}
INK = '#1a1816'
out = []
for k, spec in VARIANTS.items():
    st = build(spec)
    ys = [y for s in st for _, y in s]
    out.append((k, path(st), min(ys), max(ys)))
if len(sys.argv) > 1 and sys.argv[1] == 'sheet':
    cells = ''.join(f'<figure style="margin:0;text-align:center"><svg viewBox="0 0 64 64" width="220"><path fill="{INK}" d="{d}"/></svg><div style="display:flex;gap:16px;justify-content:center;align-items:center"><svg viewBox="0 0 64 64" width="40"><path fill="{INK}" d="{d}"/></svg><svg viewBox="0 0 64 64" width="20"><path fill="{INK}" d="{d}"/></svg></div><figcaption style="font:600 20px sans-serif;margin-top:8px">{k} · y {y0:.1f}~{y1:.1f}</figcaption></figure>' for k, d, y0, y1 in out)
    open('_src/emblem3-sheet.html', 'w', encoding='utf-8').write(f'<!doctype html><body style="margin:0;background:#f7f7f5;display:flex;gap:48px;padding:40px;justify-content:center">{cells}</body>')
    print('sheet')

# 최종: B안을 고르고, 위아래 여백이 생기도록 높이 52 안팎으로 맞춰 mark-path.txt로 내보낸다.
st = build(VARIANTS['B'])
ys = [y for t in st for _, y in t]; xs = [x for t in st for x, _ in t]
k = min(52 / (max(ys) - min(ys)), 58 / (max(xs) - min(xs)))
st = [[(32 + (x - 32) * k, 32 + (y - 32) * k) for x, y in t] for t in st]
open('_src/mark-path.txt', 'w', encoding='utf-8').write(path(st))
print('final scale', round(k, 3))
