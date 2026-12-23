# 데모용 '찰나의 순간' 사진: 히어로 이미지에서 다른 구도로 잘라 톤을 바꾼다.
from PIL import Image, ImageEnhance
im = Image.open('assets/img/hero.jpg')
W, H = im.size
crops = [(1500, 500, 2700, 1400, 1.0), (200, 700, 1400, 1600, .9), (900, 300, 2100, 1200, 1.1)]
for i, (l, t, r, b, br) in enumerate(crops, 1):
    c = im.crop((l, t, r, b)).resize((1200, 900), Image.LANCZOS)
    c = ImageEnhance.Brightness(c).enhance(br)
    c.save(f'assets/img/sample-{i}.jpg', quality=80, optimize=True, progressive=True)
