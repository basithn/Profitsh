"""Render the Profitsh logo into every app and Play Store image.

Run from the repo root:  python3 -m pip install cairosvg && python3 scripts/make_brand_assets.py
Edit shapes and colours in scripts/brand_mark.py.
"""
import io
import os
import sys

import cairosvg
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from brand_mark import AMBER, BG, TEAL_D, WHITE, fin, fish, mark, svg, trend_line  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets', *p)  # noqa: E731
S = lambda *p: os.path.join(ROOT, 'store', *p)  # noqa: E731


def png(svg_text, path, w, h=None, rgb=False):
    data = cairosvg.svg2png(bytestring=svg_text.encode(), output_width=w, output_height=h or w)
    im = Image.open(io.BytesIO(data))
    if rgb:  # Play feature graphic: no transparency allowed
        im = im.convert('RGB')
    im.save(path, optimize=True)
    print('wrote', os.path.relpath(path, ROOT), im.size, im.mode)


def write(path, text):
    with open(path, 'w') as f:
        f.write(text)
    print('wrote', os.path.relpath(path, ROOT))


grad = 'url(#g)'
full_icon = svg(mark(1.25, dx=10), bg=grad)

# Source files
write(A('brand', 'profitsh-icon.svg'), full_icon)
write(A('brand', 'profitsh-mark.svg'), svg(mark(1.0)))

# App icons (Expo)
png(full_icon, A('icon.png'), 1024, rgb=True)
png(svg('', bg=grad), A('android-icon-background.png'), 1024)
# Adaptive foreground: keep the mark inside Android's 66/108 safe circle.
png(svg(mark(1.0, dx=10)), A('android-icon-foreground.png'), 1024)
# Monochrome (themed icons): one colour, fish and fin with the profit line cut out.
# Built with PIL because cairosvg ignores SVG masks.
def _alpha(inner):
    data = cairosvg.svg2png(bytestring=svg(f'<g transform="translate(10,0)">{inner}</g>').encode(),
                            output_width=1024, output_height=1024)
    return Image.open(io.BytesIO(data)).convert('RGBA').getchannel('A')


fish_a = _alpha(fish(WHITE) + fin(WHITE))
line_a = _alpha(trend_line(WHITE, 40))
from PIL import ImageChops  # noqa: E402
mono = Image.new('RGBA', (1024, 1024), (255, 255, 255, 0))
mono.putalpha(ImageChops.subtract(fish_a, line_a))
mono.save(A('android-icon-monochrome.png'), optimize=True)
print('wrote assets/android-icon-monochrome.png', mono.size, mono.mode)
png(svg(mark(1.0)), A('splash-icon.png'), 1024)
png(full_icon, A('favicon.png'), 48)

# Play Store
png(full_icon, S('icon-512.png'), 512)
fg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">{BG}'
      f'<rect width="1024" height="500" fill="{grad}"/>'
      f'<g transform="translate(-252,-262)">{mark(0.66)}</g>'
      f'<text x="470" y="250" font-family="Inter" font-weight="700" font-size="112" fill="{WHITE}">Profitsh</text>'
      f'<text x="474" y="318" font-family="Inter" font-weight="600" font-size="38" fill="{AMBER}">Buy. Sell. Know your profit.</text>'
      f'<text x="474" y="368" font-family="Inter" font-weight="500" font-size="28" fill="#CFE6EE">For fish shops · works offline</text>'
      f'</svg>')
write(A('brand', 'feature-graphic.svg'), fg)
png(fg, S('feature-graphic.png'), 1024, 500, rgb=True)
_ = TEAL_D
