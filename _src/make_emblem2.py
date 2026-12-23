# Steady Thinking 엠블럼 v2: 돌탑(케언).
# 돌을 하나씩 쌓아 올림 = 꾸준히 / 네 돌의 중심이 한 축(x=32)에 정확히 놓임 = 흔들림 없이.
import math, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

def stone(cx, cy, rx, ry, rot, n=2.5, flat=.10, N=72):
    pts = []
    for k in range(N):
        t = 2 * math.pi * k / N
        ct, st = math.cos(t), math.sin(t)
        x = rx * math.copysign(abs(ct) ** (2 / n), ct)
        y = ry * math.copysign(abs(st) ** (2 / n), st)
        if y > 0: y *= (1 - flat)          # 아랫면을 살짝 눌러 놓인 느낌
        r = math.radians(rot)
        pts.append((cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)))
    return 'M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + 'Z'

STONES = [(32, 50.5, 21, 8.2, -1.5, 2.4), (32, 35.4, 14.5, 6.6, 2.5, 2.2), (32, 22.9, 10, 5.6, -3, 2.1), (32, 12.4, 6, 4.4, 4, 2.0)]
MARK = ' '.join(stone(*s[:5], n=s[5]) for s in STONES)
import os
if os.path.exists('_src/mark-path.txt'):  # v3 불규칙 돌탑 마크가 있으면 그것을 쓴다
    MARK = open('_src/mark-path.txt', encoding='utf-8').read()

f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm; hm = f['hmtx']
def text_path(txt, size, x0, base, track=0.0):
    s = size / upm; out = []; cur = x0
    for ch in txt:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (s, 0, 0, -s, cur, base)))
        out.append(pen.getCommands()); cur += hm[g][0] * s * (1.45 if ch == ' ' else 1) + track
    return ' '.join(out), cur - track

INK = '#1a1816'
def svg(vb, body, label='Steady Thinking'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{label}">{body}</svg>\n'

# 1) 마크만
open('assets/img/emblem.svg', 'w', encoding='utf-8').write(svg('0 0 64 64', f'<path fill="{INK}" d="{MARK}"/>'))
# 2) 가로 조합: 마크 + 워드마크
wm, wend = text_path('Steady Thinking', 30, 78, 43, -0.6)
open('assets/img/emblem-lockup.svg', 'w', encoding='utf-8').write(svg(f'0 0 {math.ceil(wend) + 4} 64', f'<path fill="{INK}" d="{MARK}"/><path fill="{INK}" d="{wm}"/>'))
# 3) 세로 배지: 마크 위, 아래에 이름과 한 줄
name, nend = text_path('STEADY THINKING', 13, 0, 0, 2.2)
tag, tend = text_path('꾸준히, 흔들림 없이', 11, 0, 0, 0.4)
W = 200
badge = (f'<g transform="translate({(W - 96) / 2} 8) scale(1.5)"><path fill="{INK}" d="{MARK}"/></g>'
         f'<g transform="translate({(W - nend) / 2:.2f} 128)"><path fill="{INK}" d="{name}"/></g>'
         f'<path d="M{W/2 - 14} 142 H{W/2 + 14}" stroke="{INK}" stroke-width="1"/>'
         f'<g transform="translate({(W - tend) / 2:.2f} 162)"><path fill="#6b6661" d="{tag}"/></g>')
open('assets/img/emblem-badge.svg', 'w', encoding='utf-8').write(svg(f'0 0 {W} 172', badge, 'Steady Thinking · 꾸준히, 흔들림 없이'))
# 4) 파비콘: 바탕 위 돌탑
open('assets/img/favicon.svg', 'w', encoding='utf-8').write(svg('0 0 64 64', f'<rect width="64" height="64" rx="14" fill="#f7f7f5"/><g transform="translate(6.4 5.6) scale(.8)"><path fill="{INK}" d="{MARK}"/></g>'))
# 사이트 안에 넣을 마크 경로
print('ok', round(wend))
