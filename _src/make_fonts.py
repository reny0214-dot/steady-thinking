# Paperlogy TTF -> woff2 (Latin + KS X 1001 한글 2,350자 + 자모·기호), OFL 1.1
import sys
from fontTools import subset
src = sys.argv[1]; out = sys.argv[2]
chars = set(range(0x20, 0x7f)) | set(range(0xa0, 0x100)) | set(range(0x2000, 0x2070)) | set(range(0x3000, 0x3040)) | set(range(0x3130, 0x3190)) | set(range(0xff01, 0xff5f))
for c in range(0xac00, 0xd7a4):
    try:
        chr(c).encode('euc-kr'); chars.add(c)
    except UnicodeEncodeError:
        pass
for w in ['4Regular', '5Medium', '6SemiBold']:
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']
    f = subset.load_font(f'{src}/Paperlogy-{w}.ttf', opts)
    s = subset.Subsetter(opts); s.populate(unicodes=chars); s.subset(f)
    subset.save_font(f, f'{out}/Paperlogy-{w}.woff2', opts)
