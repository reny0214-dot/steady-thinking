# Steady Thinking 엠블럼: 북극성과 수평선.
# 밤새 자리를 지키는 북극성 = 흔들리지 않는 기준 / 그 별을 보며 꾸준히 가는 길(수평선과 물에 비친 빛).
# 쓰는 법: python _src/make_emblem_final.py <Paperlogy-5Medium.ttf 경로>
import math, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
INK = '#1a1816'

def star(cx, cy, up, down, side, w):
    """네 갈래 별. up/down/side = 위·아래·옆 끝까지 길이, w = 허리 굵기."""
    return (f'M{cx} {cy - up} C{cx + w * .35} {cy - w * .9} {cx + w * .9} {cy - w * .35} {cx + side} {cy} '
            f'C{cx + w * .9} {cy + w * .35} {cx + w * .35} {cy + w * .9} {cx} {cy + down} '
            f'C{cx - w * .35} {cy + w * .9} {cx - w * .9} {cy + w * .35} {cx - side} {cy} '
            f'C{cx - w * .9} {cy - w * .35} {cx - w * .35} {cy - w * .9} {cx} {cy - up}Z')
def lines(rows):
    return '<g stroke="currentColor" stroke-linecap="round" fill="none">' + ''.join(f'<path d="M{x0} {y} H{x1}" stroke-width="{sw}"/>' for y, x0, x1, sw in rows) + '</g>'

# 기본 마크: 별 + 수평선 + 물에 비친 빛 두 줄
MARK = f'<path d="{star(32, 24, 20, 16, 12, 4.2)}" fill="currentColor"/>' + lines([(50, 10, 54, 2), (56, 22, 42, 1.6), (61, 28, 36, 1.4)])
# 작게 쓸 때(홈 화면 아이콘): 별 허리를 굵게, 선은 두 줄로 줄이고 굵게
MARK_SMALL = f'<path d="{star(32, 23, 21, 16, 13.5, 5.6)}" fill="currentColor"/>' + lines([(50, 8, 56, 3.4), (59, 21, 43, 3)])
# 글자와 나란히 쓸 때(머리말·바닥글): 수평선을 글자 밑선(BASE)에 맞춰 글자가 수평선 위에 놓이게 한다
BASE = 46
MARK_LOCKUP = f'<path d="{star(32, BASE - 25, 18, 15, 13.5, 5.6)}" fill="currentColor"/>' + lines([(BASE, 8, 56, 3.4), (BASE + 9, 21, 43, 3)])
# 아주 작게(16px 파비콘): 별 + 수평선 한 줄
MARK_TINY = f'<path d="{star(32, 25, 23, 17, 15, 6.6)}" fill="currentColor"/>' + lines([(54, 9, 55, 4.6)])

def svg(vb, body, label='Steady Thinking'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{label}" style="color:{INK}">{body}</svg>\n'
def w(p, s): open(p, 'w', encoding='utf-8').write(s)

if __name__ == '__main__':
    f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm; hm = f['hmtx']
    def text_path(txt, size, x0, base, track=0.0):
        s = size / upm; out = []; cur = x0
        for ch in txt:
            g = cmap[ord(ch)]
            pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (s, 0, 0, -s, cur, base)))
            out.append(pen.getCommands()); cur += hm[g][0] * s * (1.45 if ch == ' ' else 1) + track
        return ' '.join(out), cur - track
    w('assets/img/emblem.svg', svg('0 0 64 64', MARK))
    wm, wend = text_path('Steady Thinking', 30, 74, BASE, -0.6)
    w('assets/img/emblem-lockup.svg', svg(f'0 0 {math.ceil(wend) + 4} 64', MARK_LOCKUP + f'<path fill="currentColor" d="{wm}"/>'))
    name, nend = text_path('STEADY THINKING', 13, 0, 0, 2.2)
    tag, tend = text_path('꾸준히, 흔들림 없이', 11, 0, 0, 0.4)
    W = 200
    w('assets/img/emblem-badge.svg', svg(f'0 0 {W} 172',
      f'<g transform="translate({(W - 96) / 2} 8) scale(1.5)">{MARK}</g>'
      f'<g transform="translate({(W - nend) / 2:.2f} 128)"><path fill="currentColor" d="{name}"/></g>'
      f'<path d="M{W/2 - 14} 142 H{W/2 + 14}" stroke="currentColor" stroke-width="1"/>'
      f'<g transform="translate({(W - tend) / 2:.2f} 162)"><path fill="#6b6661" d="{tag}"/></g>', 'Steady Thinking · 꾸준히, 흔들림 없이'))
    # 파비콘: 밝은 둥근 사각 위에 올려 어두운 탭에서도 보이게
    w('assets/img/favicon.svg', svg('0 0 64 64', f'<rect width="64" height="64" rx="14" fill="#f7f7f5"/><g transform="translate(8 8) scale(.75)">{MARK_TINY}</g>'))
    # 홈 화면 아이콘(iOS 등)용: 모서리를 기기가 깎으므로 꽉 찬 사각 바탕
    w('_src/icon-touch.svg', svg('0 0 64 64', f'<rect width="64" height="64" fill="#f7f7f5"/><g transform="translate(11.2 11.2) scale(.65)">{MARK_SMALL}</g>'))
    print('ok')
