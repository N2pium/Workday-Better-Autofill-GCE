"""Build Chrome Web Store screenshots (1280x800) and the small promo tile
(440x280), 24-bit RGB, no alpha, in the flat brown and gold design.

The captured UI is composited at its own pixels: scaled and cropped only.
Nothing repaints it, so the listing shows the real extension. The frame is
flat (no generated backdrop, no blur, no soft shadow), matching the panel.

Inputs: design/raw/flat-*.png. They hold made-up data only (Avery Chen,
Northwind Labs ...) and are re-taken with tools/store-preview/:
  node tools/store-preview/panel-server.js <repo>      -> :8766/frame?scene=home|apps|profile
  node tools/store-preview/dashboard-server.js <repo>/dashboard  -> :8765/?theme=light
then headless Chrome at --force-device-scale-factor=2 (panel: --window-size=500,860,
cropped to the 800x1720 iframe; dashboard: --window-size=1280,860).

Usage:  python design/build-store-shots.py
"""
from PIL import Image, ImageDraw, ImageFont
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RAW = os.path.join(HERE, 'raw')
OUT = os.path.join(HERE, 'store')

W, H = 1280, 800

# The extension's own tokens (popup.css), so the frame and the UI agree.
BROWN = (59, 38, 22)        # --brown, the bar and feature cards
BROWN_DEEP = (42, 26, 13)   # --text, used as the edge around a capture
GOLD = (255, 201, 60)       # --gold
CREAM = (247, 239, 214)     # --bg
MUTED = (226, 207, 158)     # --bar-muted

F = 'C:/Windows/Fonts/'
font_h1 = ImageFont.truetype(F + 'seguisb.ttf', 44)
font_h1_wide = ImageFont.truetype(F + 'seguisb.ttf', 38)
font_sub = ImageFont.truetype(F + 'segoeui.ttf', 20)


def wrap(draw, text, font, max_w):
    lines, line = [], ''
    for word in text.split():
        trial = (line + ' ' + word).strip()
        if draw.textlength(trial, font=font) <= max_w:
            line = trial
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def block_height(draw, headline, sub, h_font, max_w):
    return (3 + 28
            + len(wrap(draw, headline, h_font, max_w)) * (h_font.size + 12)
            + 12
            + len(wrap(draw, sub, font_sub, max_w)) * 31)


def block(draw, x, y, headline, sub, h_font, max_w):
    """Gold rule, headline, supporting copy. No eyebrow, no caps. Returns the bottom y."""
    draw.rectangle((x, y, x + 40, y + 3), fill=GOLD)
    y += 3 + 28
    for ln in wrap(draw, headline, h_font, max_w):
        draw.text((x, y), ln, font=h_font, fill=CREAM)
        y += h_font.size + 12
    y += 12
    for ln in wrap(draw, sub, font_sub, max_w):
        draw.text((x, y), ln, font=font_sub, fill=MUTED)
        y += 31
    return y


def paste_card(canvas, shot, x, y, r=10):
    """A capture as a flat card: rounded corners and a 2px dark edge, no shadow."""
    mask = Image.new('L', shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, shot.width - 1, shot.height - 1), r, fill=255)
    ImageDraw.Draw(canvas).rounded_rectangle((x - 2, y - 2, x + shot.width + 1, y + shot.height + 1), r + 2, fill=BROWN_DEEP)
    canvas.paste(shot, (x, y), mask)


def load(name):
    return Image.open(os.path.join(RAW, name)).convert('RGB')


def fit_h(im, h):
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def fit_w(im, w):
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def panel_shot(name, out, headline, sub):
    """The side panel on the right, copy centred against it on the left."""
    c = Image.new('RGB', (W, H), BROWN)
    d = ImageDraw.Draw(c)
    shot = fit_h(load(name), 704)
    paste_card(c, shot, W - 112 - shot.width, (H - shot.height) // 2)
    max_w = W - 112 - shot.width - 96 - 92
    y = (H - block_height(d, headline, sub, font_h1, max_w)) // 2
    block(d, 92, y, headline, sub, font_h1, max_w)
    c.save(os.path.join(OUT, out))


os.makedirs(OUT, exist_ok=True)

# --- 01  Home: one click, and a report of what still needs you ---------------
panel_shot('flat-home.png', 'v21-01-autofill.png',
           'Fill a Workday application in one click',
           'Your saved profile goes straight into the form. Then the panel '
           'lists exactly what still needs you, so nothing is skipped quietly.')

# --- 02  Applications: the stage diagram -------------------------------------
panel_shot('flat-applications.png', 'v21-02-applications.png',
           'See where every application stands',
           'Every job you autofill is tracked. Open one to see each stage with '
           'its date, and move it on with one tap.')

# --- 03  Profile -------------------------------------------------------------
panel_shot('flat-profile.png', 'v21-03-profile.png',
           'Fill it in once. Reuse it everywhere.',
           'Contact details, work history, education and work eligibility: '
           'save them once and every application reuses them.')

# --- 04  Web dashboard, wide -------------------------------------------------
c = Image.new('RGB', (W, H), BROWN)
d = ImageDraw.Draw(c)
bottom = block(d, 92, 56,
               'Your whole job search on one page',
               'The web dashboard shows how applications move from applied to '
               'offer, week by week. Sign in with the same account.',
               font_h1_wide, 1096)
top = bottom + 34
shot = fit_w(load('flat-dashboard.png'), W - 2 * 92)
shot = shot.crop((0, 0, shot.width, H - top))  # bleeds off the bottom edge
mask = Image.new('L', shot.size, 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, shot.width - 1, shot.height + 20), 10, fill=255)
ImageDraw.Draw(c).rounded_rectangle((90, top - 2, 92 + shot.width + 1, H + 20), 12, fill=BROWN_DEEP)
c.paste(shot, (92, top), mask)
c.save(os.path.join(OUT, 'v21-04-dashboard.png'))

# --- Small promo tile, 440x280 -----------------------------------------------
# Flat brown field, the icon, the name and one line, all drawn locally.
TW, TH = 440, 280
f_tile_name = ImageFont.truetype(F + 'seguisb.ttf', 32)
f_tile_sub = ImageFont.truetype(F + 'segoeui.ttf', 15)
t = Image.new('RGB', (TW, TH), BROWN)
d = ImageDraw.Draw(t)
# icons/icon128.png is the only source with a real alpha channel.
icon = Image.open(os.path.join(ROOT, 'icons', 'icon128.png')).convert('RGBA')
ICON = 104
icon = icon.resize((ICON, ICON), Image.LANCZOS)
ix, iy = 36, (TH - ICON) // 2
t.paste(icon, (ix, iy), icon)
tx = ix + ICON + 28
d.rectangle((tx, 98, tx + 32, 101), fill=GOLD)
d.text((tx, 112), 'Better Autofill', font=f_tile_name, fill=GOLD)
d.text((tx, 156), 'Job applications, filled in one click.', font=f_tile_sub, fill=CREAM)
t.save(os.path.join(OUT, 'v21-promo-tile-440x280.png'))

for f in sorted(os.listdir(OUT)):
    if f.startswith('v21'):
        im = Image.open(os.path.join(OUT, f))
        kb = os.path.getsize(os.path.join(OUT, f)) / 1024
        print(f'{f:30s} {im.size[0]}x{im.size[1]}  {im.mode}  '
              f'alpha={"YES" if im.mode in ("RGBA", "LA") or "transparency" in im.info else "no"}  '
              f'{kb:.0f} KB')
