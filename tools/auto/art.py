# Signs and hand painting for the auto, drawn from scratch.
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, random
def font(size, w=800):
    f = ImageFont.truetype('anek.ttf', size)
    try:
        ax = f.get_variation_axes(); f.set_variation_by_axes([w if b'eight' in (a.get('name') or b'') else a['default'] for a in ax])
    except Exception: pass
    return f
def mid(d, xy, t, f, fill, **k): d.text(xy, t, font=f, fill=fill, anchor='mm', **k)
def flower(d, x, y, r, a, b, n=9):
    for ring, c in ((1, a), (.62, b)):
        for i in range(n):
            t = i / n * math.tau + ring; q = r * ring
            d.ellipse([x + math.cos(t) * q * .62 - q * .36, y + math.sin(t) * q * .62 - q * .36, x + math.cos(t) * q * .62 + q * .36, y + math.sin(t) * q * .62 + q * .36], fill=c)
    d.ellipse([x - r * .2, y - r * .2, x + r * .2, y + r * .2], fill='#fff3dc')
def leaf(d, x, y, L, t, c):
    pts = [(x + math.cos(t) * L * q + math.cos(t + 1.57) * math.sin(q * 3.14) * L * .22 * s, y + math.sin(t) * L * q + math.sin(t + 1.57) * math.sin(q * 3.14) * L * .22 * s) for s, r in ((1, range(9)), (-1, range(8, -1, -1))) for q in [i / 8 for i in r]]
    d.polygon(pts, fill=c)
# number plate: an invented number (there is no district 00)
p = Image.new('RGB', (640, 200), '#f3b800'); d = ImageDraw.Draw(p)
d.rounded_rectangle([8, 8, 632, 192], 16, outline='#15130f', width=6); mid(d, (320, 108), 'TN 00 RP 2026', font(80), '#15130f')
for x in (30, 610): d.ellipse([x - 8, 92, x + 8, 108], fill='#8b8f95')
p.save('plate.png')
# back board
W, H = 1200, 300
b = Image.new('RGB', (W, H), '#0d6b70'); d = ImageDraw.Draw(b)
for i in range(0, W, 40): d.polygon([(i, 0), (i + 40, 0), (i + 20, 26)], fill='#ffd23f'); d.polygon([(i, H), (i + 40, H), (i + 20, H - 26)], fill='#e0134f')
d.rounded_rectangle([20, 34, W - 20, H - 34], 26, outline='#ffd23f', width=7)
mid(d, (W / 2 + 6, H / 2 + 14), 'Horn OK please', font(112), '#7c0f35'); mid(d, (W / 2, H / 2 + 8), 'Horn OK please', font(112), '#fff3dc')
for x in (102, W - 102):
    for q in range(5): leaf(d, x, H / 2, 74, q * 1.256 + .6, '#49b85a')
    flower(d, x, H / 2, 56, '#ff7a12', '#ffd23f')
b.save('board.png')
# side stripe with checks and vines
W, H = 1400, 160
s = Image.new('RGB', (W, H), '#0c7a48'); d = ImageDraw.Draw(s)
d.rectangle([0, 0, W, 12], fill='#fff3dc'); d.rectangle([0, H - 12, W, H], fill='#fff3dc')
for i in range(0, 240, 24):
    for j in range(5):
        if (i // 24 + j) % 2: d.rectangle([W - 240 + i, 20 + j * 24, W - 216 + i, 44 + j * 24], fill='#fff3dc')
pts = [(x, 80 + math.sin(x / 60) * 26) for x in range(30, W - 280, 6)]; d.line(pts, fill='#ffd23f', width=7)
for k, x in enumerate(range(70, W - 300, 94)):
    y = 80 + math.sin(x / 60) * 26; leaf(d, x, y, 44, -1 if k % 2 else 1, '#8fd06a'); flower(d, x + 47, 80 + math.sin((x + 47) / 60) * 26, 24, '#ff5c4a' if k % 2 else '#ffb01f', '#fff3dc', 7)
s.save('stripe.png')
# front word
f = Image.new('RGB', (900, 150), '#17151b'); d = ImageDraw.Draw(f); mid(d, (450, 82), 'Namma Rakesh', font(84), '#ffd23f')
for x in (70, 830): flower(d, x, 75, 40, '#e0134f', '#ffd23f')
f.save('front.png')
# fare meter
m = Image.new('RGB', (300, 200), '#141217'); d = ImageDraw.Draw(m); d.rounded_rectangle([20, 24, 280, 120], 10, fill='#2a0508'); mid(d, (150, 76), '30.00', font(84), '#ff3b2a'); mid(d, (150, 160), 'FARE', font(40), '#ffd23f'); m.save('meter.png')
# dials
g = Image.new('RGB', (300, 300), '#101014'); d = ImageDraw.Draw(g); d.ellipse([12, 12, 288, 288], outline='#c8ccd2', width=8)
for i in range(11):
    t = math.radians(140 + i * 26); d.line([150 + math.cos(t) * 128, 150 + math.sin(t) * 128, 150 + math.cos(t) * 104, 150 + math.sin(t) * 104], fill='#fff', width=6)
    if i % 2 == 0: mid(d, (150 + math.cos(t) * 80, 150 + math.sin(t) * 80), str(i * 8), font(34), '#fff')
t = math.radians(215); d.line([150, 150, 150 + math.cos(t) * 100, 150 + math.sin(t) * 100], fill='#ff5a1f', width=9); d.ellipse([134, 134, 166, 166], fill='#d0d3d8'); g.save('dial.png')
