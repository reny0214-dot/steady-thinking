# 히어로 v2: 수채화풍 고요한 호수. 산이 수면에 그대로 비친다(흔들림 없는 수면).
# 밝은 파스텔 톤, 붓 결 질감. 아래쪽은 CSS에서 바탕색으로 녹인다.
import numpy as np
from PIL import Image, ImageFilter
rng = np.random.default_rng(11)
W, H = 2560, 1440
def c(h): h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], float) / 255
def lerp(a, b, t): return a + (b - a) * t
def blur(a, r): 
    im = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)); return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), float) / 255
def field(scale, seed, aniso=1.0):
    r = np.random.default_rng(seed)
    small = r.random((max(2, int(H / scale)), max(2, int(W / scale * aniso))))
    im = Image.fromarray(np.uint8(small * 255)).resize((W, H), Image.BICUBIC)
    return np.asarray(im, float) / 255
def streak(seed, sx=40, sy=2):  # 가로 붓 결
    n = np.random.default_rng(seed).random((H, W))
    im = Image.fromarray(np.uint8(n * 255)).filter(ImageFilter.BoxBlur(1))
    im = im.resize((W // sx, H // sy), Image.BILINEAR).resize((W, H), Image.BICUBIC)
    return np.asarray(im, float) / 255 - .5

HZ = .56  # 수평선(수면) 높이
y = np.linspace(0, 1, H)[:, None]; x = np.linspace(0, 1, W)[None, :]
# 하늘
stops = [(0, '#a9bcc8'), (.18, '#c9cfd0'), (.34, '#efd2b4'), (.48, '#f6dcb8'), (HZ, '#f8e6c6')]
sky = np.zeros((H, W, 3))
yy = np.broadcast_to(y, (H, W))
for (y0, c0), (y1, c1) in zip(stops, stops[1:]):
    t = np.clip((yy - y0) / (y1 - y0), 0, 1)[..., None]
    m = ((yy >= y0) & (yy <= y1))[..., None]
    sky = np.where(m, lerp(c(c0), c(c1), t), sky)
# 구름: 큰 덩어리 + 가로 결
cl = field(160, 1, .35) * .6 + field(70, 2, .3) * .4
cl = np.clip((cl - .5) * 2.2, 0, 1) * np.clip(1 - yy / .40, 0, 1)
cl = blur(cl, 6)
cloud_col = lerp(c('#fbeedd'), c('#f3c3a0'), np.clip(field(300, 3), 0, 1)[..., None])
sky = lerp(sky, cloud_col, (cl * .85)[..., None])
# 해의 은은한 빛 (오른쪽 위)
d = np.sqrt(((x - .74) * W / H) ** 2 + (y - .30) ** 2)
sky += (np.exp(-(d / .22) ** 2) * .12)[..., None] * c('#fff4dc')

def ridge(base, amp, rough, seed):
    r = np.random.default_rng(seed); pts = np.zeros(2); s = amp
    while len(pts) < W:
        mids = (pts[:-1] + pts[1:]) / 2 + r.normal(0, s, len(pts) - 1)
        new = np.empty(len(pts) * 2 - 1); new[0::2] = pts; new[1::2] = mids; pts = new; s *= rough
    return base + np.interp(np.linspace(0, 1, W), np.linspace(0, 1, len(pts)), pts)

img = sky.copy()
# 산: 멀수록 옅은 라벤더, 가까울수록 따뜻한 장밋빛·황토
mts = [(.47, .05, .52, 4, '#bfb3c9', '#d9cdd6'),
       (.50, .07, .50, 8, '#c79fae', '#e0bfc0'),
       (.535, .035, .55, 15, '#cfa37f', '#e7c79f')]
peaks = [  # (x, 폭, 높이) 층별
    [(.18, .07, .06), (.40, .06, .08), (.80, .08, .07), (.95, .05, .04)],
    [(.30, .05, .05), (.50, .07, .13), (.66, .05, .06), (.12, .05, .04)],
    [(.08, .10, .03), (.60, .12, .025), (.88, .09, .035)],
]
for i, (b, a, rr, s, col, top) in enumerate(mts):
    ln = ridge(b, a * .35, rr, s)
    for (px, pw, ph) in peaks[i]:
        ln = ln - ph * np.exp(-((x[0] - px) / pw) ** 2) ** .8
    m = (yy >= ln[None, :]) & (yy <= HZ)
    t = np.clip((yy - ln[None, :]) / .08, 0, 1)[..., None]
    mc = lerp(c(top), c(col), t)
    img = np.where(m[..., None], mc, img)
# 붓 결 질감 (수면 위)
tex = streak(21, 30, 3) * .07 + streak(22, 80, 6) * .05
img = img + tex[..., None] * np.array([1, .95, .9])
# 수면: 위쪽을 뒤집어 비추고, 아주 약한 가로 물결만
above = img[:int(HZ * H)][::-1]
water_h = H - int(HZ * H)
refl = np.zeros((water_h, W, 3))
k = min(water_h, above.shape[0]); refl[:k] = above[:k]
if water_h > k: refl[k:] = above[-1]
wy = np.linspace(0, 1, water_h)[:, None]
shift = (np.sin(np.linspace(0, 90, water_h))[:, None] * 2).astype(int)
cols = np.clip(np.arange(W)[None, :] + shift, 0, W - 1)
refl = refl[np.arange(water_h)[:, None], cols]
refl = blur(refl, 2.5)
refl = lerp(refl, c('#e9eef0'), (.22 + wy * .25)[..., None])
img[int(HZ * H):] = refl
# 물가: 왼쪽·오른쪽 아래 초록 풀밭 (자연스러운 곡선)
shore = lambda cx, w, hgt: hgt * np.exp(-((x - cx) / w) ** 2)
grass_top = HZ + .05 - shore(0, .28, .10) * 0 + 0 * x
gl = HZ + .40 - shore(-.06, .22, .26)[0]
gr = HZ + .44 - shore(1.06, .18, .22)[0]
gt = np.minimum(gl, gr) + ridge(0, .012, .6, 31) 
gm = yy >= gt[None, :]
gcol = lerp(c('#d2c98c'), c('#a3b07e'), np.clip((yy - gt[None, :]) / .2, 0, 1)[..., None])
gcol = gcol + (streak(41, 6, 30) * .12)[..., None] * np.array([.8, 1, .6])
img = np.where(gm[..., None], gcol, img)
# 들꽃 몇 점
fl = rng.random((H, W)) > .9993
fl &= gm & (yy > gt[None, :] + .02)
fimg = blur(fl.astype(float), 1.6) * 6
img = lerp(img, np.broadcast_to(c('#f6d6dc'), img.shape), np.clip(fimg, 0, .9)[..., None])
# 전체 종이 질감 + 채도 살짝 낮춤
img = img + (blur(rng.random((H, W)), .6) - .5)[..., None] * .035
g = img.mean(axis=2, keepdims=True); img = lerp(g, img, .92)
img = np.clip(img, 0, 1)
out = Image.fromarray(np.uint8(img * 255)).filter(ImageFilter.SMOOTH)
out.save('assets/img/hero.jpg', quality=84, optimize=True, progressive=True)
out.resize((1280, 720), Image.LANCZOS).save('assets/img/hero-m.jpg', quality=82, optimize=True, progressive=True)
# 공유용 이미지
og = out.resize((1200, 675), Image.LANCZOS).crop((0, 22, 1200, 652)); og.save('assets/img/og.jpg', quality=82)
# 데모용 '찰나의 순간' 사진
for i, (l, t, r, b) in enumerate([(1300, 300, 2500, 1200), (0, 650, 1200, 1550), (700, 400, 1900, 1300)], 1):
    out.crop((l, min(t, H - 900), r, min(b, H))).resize((1200, 900), Image.LANCZOS).save(f'assets/img/sample-{i}.jpg', quality=80, optimize=True, progressive=True)
print('ok')
