"""Genera las versiones web de los originales. Uso: python web/scripts/media.py [video|image]
Los originales no se modifican. Las imágenes salen sin metadatos (las fotos de iPhone guardan ubicación)."""
import glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'web', 'public', 'media')
FF = (glob.glob(os.path.expandvars(r'%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan*\*\bin\ffmpeg.exe')) or ['ffmpeg'])[0]
CFG = json.load(open(os.path.join(os.path.dirname(__file__), 'media.json'), encoding='utf-8'))

def video(item):
    name, v = item
    src, out = os.path.join(ROOT, v['src']), os.path.join(OUT, 'v', name)
    w = v.get('w', 720)
    cut = ['-ss', str(v.get('ss', 0)), '-t', str(v.get('t', 12))]
    # los iPhone graban en HDR: sin pasarlo a color normal, el navegador se para más de un segundo al abrirlo
    tr = subprocess.run([FF.replace('ffmpeg.exe', 'ffprobe.exe'), '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_transfer', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout
    sdr = 'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,' if ('b67' in tr or '2084' in tr) else ''
    vf = sdr + v.get("rot", "") + f"scale={w}:-2,fps=30,format=yuv420p"
    if 'loop' in v:  # bucle sin salto: el final se funde con el principio
        f, T = v['loop'], v['t']; vf += f",settb=1/30,split[a][b];[a]trim={f}:{T},setpts=PTS-STARTPTS[x];[b]trim=0:{f},setpts=PTS-STARTPTS[y];[x][y]xfade=duration={f}:offset={T - 2 * f - .04:.2f}"
    if v.get('boom'): vf += ',split[a][b];[b]reverse[r];[a][r]concat'  # clip corto: va y vuelve, así no se nota el salto
    r = subprocess.run([FF, '-y', '-v', 'error', *cut, '-i', src, *(['-map', '0:a:0', '-c:a', 'aac', '-b:a', '112k'] if v.get('audio') else ['-an']), '-map', '0:v:0', '-vf', vf, '-c:v', 'libx264', '-preset', 'medium',
                        '-crf', str(v.get('crf', 26)), '-movflags', '+faststart', '-map_metadata', '-1', out + '.mp4'], capture_output=True, text=True)
    p = subprocess.run([FF, '-y', '-v', 'error', '-ss', str(v.get('poster', 0.5)), '-i', out + '.mp4', '-frames:v', '1', out + '.webp'], capture_output=True, text=True)
    return name, os.path.getsize(out + '.mp4') // 1024 if os.path.exists(out + '.mp4') else 0, (r.stderr + p.stderr)[:300]

def image(item):
    name, v = item
    if 'like' in v:  # misma captura en más calidad: los desenfoques se escalan con ella
        o = CFG['image'][v['like']]; f = v['max'] / 1800
        v = {**v, 'src': o['src'], 'blur': [[round(q * f) + d for q, d in zip(x, (-3, -3, 3, 3))] for x in o.get('blur', [])], 'cell': round(o.get('cell', 8) * f)}
    src = os.path.join(ROOT, v['src'])
    if src.lower().endswith('.heic'):
        tmp = os.path.join(OUT, 'i', name + '.tmp.png')
        r = subprocess.run([FF, '-y', '-v', 'error', '-i', src, '-frames:v', '1', tmp], capture_output=True, text=True)
        if r.returncode: return name, 0, r.stderr[:300]
        im = Image.open(tmp).convert('RGB'); im.load(); os.remove(tmp)
    else:
        im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    if 'round' in v:  # foto de perfil dentro de su círculo, con el borde suavizado
        q = v['round']; d = round(q['r'] * 2); z = 8
        f = Image.open(os.path.join(ROOT, q['src'])).convert('RGB').crop(q['crop']).resize((d, d), Image.LANCZOS)
        m = Image.new('L', (d * z, d * z)); ImageDraw.Draw(m).ellipse((0, 0, d * z - 1, d * z - 1), fill=255)
        im.paste(f, (round(q['x'] - d / 2), round(q['y'] - d / 2)), m.resize((d, d), Image.LANCZOS))
    if 'crop' in v: im = im.crop(v['crop'])
    if 'below' in v:  # otra captura del mismo ancho, pegada justo debajo
        q = v['below']; z = Image.open(os.path.join(ROOT, q['src'])).convert('RGB').crop(q['crop'])
        s = Image.new('RGB', (im.width, im.height + z.height)); s.paste(im, (0, 0)); s.paste(z, (0, im.height)); im = s
    if 'up' in v: im = im.resize((im.width * v['up'], im.height * v['up']), Image.LANCZOS).filter(ImageFilter.UnsharpMask(5, 60, 2))  # recorte muy pequeño que se verá ampliado
    im.thumbnail((v.get('max', 1800),) * 2, Image.LANCZOS)
    # blur: cajas [x0,y0,x1,y1] en píxeles de la versión web, solo sobre el dato sensible
    for x0, y0, x1, y1 in v.get('blur', []):
        # primero se reduce de verdad (se pierde el detalle, no se puede recuperar) y luego se suaviza
        box = (x0, y0, x1, y1); c = v.get('cell', 8); w, h = x1 - x0, y1 - y0
        z = im.crop(box).resize((max(1, w // c), max(1, h // c)), Image.BOX).resize((w, h), Image.BICUBIC)
        im.paste(z.filter(ImageFilter.GaussianBlur(c * 0.5)), box)
    if 'trim' in v: im = im.crop(v['trim'])  # recorte final, en píxeles de la versión web
    if 'bar' in v:  # pantalla de ordenador 16:9: la captura entera con la barra de una ventana encima
        w = im.width - 2 * v['side']; h = round(w * 9 / 16); z = Image.new('RGB', (w, h), '#eceef2'); top = 62
        z.paste(im.crop((v['side'], 0, v['side'] + w, h - top)), (0, top)); d = ImageDraw.Draw(z); d.line((0, top - 1, w, top - 1), fill='#d5d9e0', width=2)
        for i, q in enumerate(('#ff5f57', '#febc2e', '#28c840')): d.ellipse((34 + i * 34, top / 2 - 10, 54 + i * 34, top / 2 + 10), fill=q)
        d.rounded_rectangle((w / 2 - 330, 11, w / 2 + 330, top - 12), 12, fill='#ffffff')
        d.text((w / 2, top / 2 - 1), v['bar'], fill='#5b6270', anchor='mm', font=ImageFont.truetype('segoeui.ttf', 25)); im = z
    dst = os.path.join(OUT, 'i', name + '.webp'); im.save(dst, quality=84, method=5)
    return name, os.path.getsize(dst) // 1024, f'{im.size}'

which = sys.argv[1:] or ['video', 'image']
only = set(which[1:])
for kind, fn, n in (('video', video, 3), ('image', image, 6)):
    if kind in which:
        items = [i for i in CFG[kind].items() if not only or i[0] in only]
        with ThreadPoolExecutor(n) as ex:
            for r in ex.map(fn, items): print(kind, *r)

# medidas de cada archivo, para reservar el hueco exacto en la web
sizes = {}
for k in ('i', 'v'):
    for f in sorted(glob.glob(os.path.join(OUT, k, '*.webp'))):
        with Image.open(f) as im: sizes[f"{k}/{os.path.basename(f)[:-5]}"] = im.size
json.dump(sizes, open(os.path.join(ROOT, 'web', 'content', 'sizes.json'), 'w'), indent=0)
