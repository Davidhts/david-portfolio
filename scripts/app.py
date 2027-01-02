"""Pantallas de la app de Yobody para los móviles y el ordenador en 3D. Uso: python web/scripts/app.py
Parte de las capturas originales: quita la barra de Safari, pone la barra de estado del iPhone y ajusta los huecos vacíos. No cambia ningún contenido."""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); SRC = os.path.join(ROOT, 'yobody'); OUT = os.path.join(ROOT, 'web', 'public', 'media', 'i')
W, H = 946, 2048
BIG = ('ya-jj', 'ya-ask')

def blur(im, boxes, c=16):
    for b in boxes:
        w, h = b[2] - b[0], b[3] - b[1]
        im.paste(im.crop(b).resize((max(1, w // c), max(1, h // c)), Image.BOX).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(c * .5)), b[:2])

def rows(im, ops):
    """ops: (fila, n). n > 0 repite esa fila n veces (alarga un hueco vacío); n < 0 quita n filas desde ahí"""
    parts, y = [], 0
    for r, n in sorted(ops):
        parts.append(im.crop((0, y, im.width, r))); y = r
        if n > 0: parts.append(im.crop((0, r, im.width, r + 1)).resize((im.width, n)))
        else: y = min(im.height, r - n)
    parts.append(im.crop((0, y, im.width, im.height)))
    o = Image.new('RGB', (im.width, sum(p.height for p in parts))); y = 0
    for p in parts: o.paste(p, (0, y)); y += p.height
    return o

def status(im, ink, bg=None):
    """barra de estado limpia: hora, cobertura, wifi y batería"""
    z = 4; d0 = ImageDraw.Draw(im)
    if bg: d0.rectangle((0, 20, W, 108), fill=bg)
    lay = Image.new('L', (W * z, 120 * z)); d = ImageDraw.Draw(lay); p = lambda *q: tuple(round(v * z) for v in q)
    f = ImageFont.truetype('seguisb.ttf', 41 * z); d.text(p(150, 73), '9:41', fill=255, font=f, anchor='mm')
    for i in range(4): h = 10 + i * 6; d.rounded_rectangle(p(716 + i * 11.5, 87 - h, 724 + i * 11.5, 87), 2 * z, fill=255)
    for r, a in ((27, 255), (20, 0), (18, 255), (11, 0), (9, 255)): d.pieslice(p(796 - r, 87 - r, 796 + r, 87 + r), 225, 315, fill=a)
    d.rounded_rectangle(p(836, 59, 892, 87), 9 * z, outline=150, width=2 * z); d.rounded_rectangle(p(840, 63, 888, 83), 6 * z, fill=255); d.rounded_rectangle(p(894, 68, 898, 78), 2 * z, fill=150)
    im.paste(Image.new('RGB', (W, 120), ink), (0, 0), lay.resize((W, 120), Image.LANCZOS))
    lay = Image.new('L', (W * 2, 40)); ImageDraw.Draw(lay).rounded_rectangle((315 * 2, 10, 631 * 2, 30), 10, fill=255); im.paste(Image.new('RGB', (W, 20), ink), (0, H - 32), lay.resize((W, 20), Image.LANCZOS))

def screen(name, src, ops, ink='#111014', box=None, fills=(), patch=(), blurs=(), cut=None):
    im = Image.open(os.path.join(SRC, src)).convert('RGB')
    if box: im = im.crop(box)
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    for x0, y0, x1, y1, px, py in fills: d.rectangle((x0, y0, x1, y1), fill=im.getpixel((px, py)))
    for (x0, y0, x1, y1), (sx, sy), flip in patch:
        q = im.crop((sx, sy, sx + x1 - x0, sy + y1 - y0)); im.paste(q.transpose(Image.FLIP_LEFT_RIGHT) if flip else q, (x0, y0))
    blur(im, blurs)
    if cut: im = im.crop((0, 0, W, cut))  # por encima de la barra de Safari
    im = rows(im, ops); full = im.height
    if im.height < H: im = rows(im, [(im.height - 1, H - im.height)])
    im = im.crop((0, 0, W, H)); status(im, ink, im.getpixel((W // 2, 30)) if cut else None)
    if name not in BIG: im = im.resize((760, 1645), Image.LANCZOS)  # menos memoria gráfica: solo las que se ven de cerca van enteras
    im.save(os.path.join(OUT, name + '.webp'), quality=88, method=5); print(name, full)

def desk(name, src, blurs=()):
    """la captura entera dentro de una ventana, a 16:9"""
    im = Image.open(os.path.join(SRC, src)).convert('RGB'); blur(im, blurs, 26)
    w, h = 2400, 1350; im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); top = h - im.height
    z = Image.new('RGB', (w, h), '#eceef2'); z.paste(im, (0, top)); d = ImageDraw.Draw(z); d.line((0, top - 1, w, top - 1), fill='#d5d9e0', width=2)
    for i, q in enumerate(('#ff5f57', '#febc2e', '#28c840')): d.ellipse((40 + i * 42, top / 2 - 13, 66 + i * 42, top / 2 + 13), fill=q)
    d.rounded_rectangle((w / 2 - 380, 20, w / 2 + 380, top - 21), 16, fill='#fff'); d.text((w / 2, top / 2 - 1), 'app.yobody.ai', fill='#5b6270', anchor='mm', font=ImageFont.truetype('segoeui.ttf', 30))
    z = z.resize((2080, 1170), Image.LANCZOS); z.save(os.path.join(OUT, name + '.webp'), quality=86, method=5); print(name, z.size, top)

CHK = dict(box=(2, 2, -2, -2), fills=[(10, 1695, 135, 1862, 5, 1690)], ops=[(8, 62), (1700, -62)])
def check(name, n, **k):
    im = Image.open(os.path.join(SRC, f'jj checkins {n}.png')); o = {**CHK, **k}; o['box'] = (2, 2, im.width - 2, im.height - 2); screen(name, f'jj checkins {n}.png', **o)

def call():
    """fondo de la llamada entrante: su foto desenfocada y el retrato en un círculo. El nombre, el tiempo y la voz los dibuja la web"""
    a = Image.open(os.path.join(SRC, 'jj edition signup screen.png')).convert('RGB').crop((2, 2, 732, 1582))
    im = a.crop((170, 340, 560, 700)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(120)); d = Image.new('RGB', (1, H))
    for y in range(H): k = y / H; d.putpixel((0, y), (round(74 - 44 * k), round(42 - 26 * k), round(112 - 62 * k)))
    im = Image.blend(im, d.resize((W, H)), .8); r = 190; z = 4; cx, cy = W // 2, 700
    f = a.crop((265, 352, 485, 572)).resize((r * 2, r * 2), Image.LANCZOS); m = Image.new('L', (r * 2 * z,) * 2); ImageDraw.Draw(m).ellipse((0, 0, r * 2 * z - 1, r * 2 * z - 1), fill=255)
    im.paste(f, (cx - r, cy - r), m.resize((r * 2, r * 2), Image.LANCZOS)); status(im, '#fff'); im.save(os.path.join(OUT, 'ya-llamada.webp'), quality=90, method=5)

def main():
    call()
    screen('ya-jj', 'jj user home screen.jpeg', [(290, 50), (575, 45), (1228, 50)], cut=1830, fills=[(0, 1715, 67, 1790, 5, 1700), (884, 1715, 945, 1790, 940, 1700)])
    screen('ya-ask', 'jj user ask jj ai.jpeg', [(1535, 130)], cut=1805)
    screen('ya-comunidad', 'jj user community.jpeg', [(284, 25), (449, 20), (640, 25), (705, 20), (1432, 20), (1622, 25)], cut=1830, blurs=[(172, 912, 812, 1136), (196, 1178, 800, 1226), (172, 1300, 812, 1412)])
    screen('ya-ranking', 'jj user leaderboard.jpeg', [(280, 40), (462, 25), (616, 20), (750, 25), (1530, 30)], cut=1804, fills=[(58, 1787, 888, 1804, 400, 1540)])
    screen('ya-plan', 'jj user meal plan.jpeg', [(300, 40), (712, 25), (860, 20), (1205, 15), (1480, 20), (1550, 15)], cut=1830)
    cor = lambda px, x=92, y=70: [(0, 0, x, y, *px), (946 - x, 0, 945, y, *px)]
    home = [(4, 100), (434, -25), (1012, -27), (1812, -93)]
    screen('ya-mike', 'mike rashid coach user home screen.png', home, '#fff', box=(18, 12, 682, 1502), fills=cor((200, 20)))
    screen('ya-toni', 'toni fitness user home screen.png', home, '#16302a', box=(8, 8, 674, 1492), fills=cor((200, 20)))
    sign = [(4, 82), (404, -37), (738, -17), (1706, -24), (1893, -44), (2062, -999)]
    screen('ya-mike-alta', 'mike rashid coach signup screen.png', sign, '#fff', box=(15, 12, 675, 1496), fills=cor((200, 20)))
    screen('ya-toni-alta', 'toni fitness coach signup screen.png', sign, '#16302a', box=(14, 8, 679, 1491), fills=cor((200, 20)))
    screen('ya-jj-alta', 'jj edition signup screen.png', [(6, 60)], box=(2, 2, 732, 1582))
    a = Image.open(os.path.join(SRC, 'jj edition signup screen.png')).convert('RGB').crop((130, 335, 630, 710)); a.resize((400, 300), Image.LANCZOS).save(os.path.join(OUT, 'ya-mini.webp'), quality=86)
    for n in range(1, 8): check(f'ya-c{n}', n)
    check('ya-c8', 8, fills=(), patch=[((4, 1715, 124, 1850), (825, 1715), True)], ops=[(8, 62)])
    z = 1.5; u = lambda b: tuple(round(v * z) + (500 if i % 2 == 0 else 0) for i, v in enumerate(b))
    names = [172, 192, 160, 201, 190, 189, 189, 196, 182]; bl = []
    for i, x in enumerate(names):
        y = 456 + i * 87.3; e = [320, 285, 252, 263, 264, 262, 280, 290, 250][i]
        bl += [u((x, y - 14, e, y + 15)), u((618, y - 34, 730, y - 6)), u((618, y + 9, 725, min(1173, y + 30))), u((1838, y - 24, 1930, min(1173, y + 24)))]
    desk('ya-panel', 'admin pannel 1.png'); desk('ya-clientes', 'admin pannel 2.png'); desk('ya-usuarios', 'admin pannel users.png', bl)
    desk('ya-estudio-mike', 'admin panel coaches configurator.png'); desk('ya-estudio-toni', 'admin coaches configurator 2.png')
if __name__ == '__main__': main()
