"""Saca del anuncio 1 las imágenes de los nodos (avatar, producto y avatar con el producto), que ahí están en grande. Uso: python web/scripts/nodos.py"""
import glob, math, os, subprocess
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); OUT = os.path.join(ROOT, 'web', 'public', 'media', 'n'); os.makedirs(OUT, exist_ok=True)
FF = (glob.glob(os.path.expandvars(r'%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan*\*\bin\ffmpeg.exe')) or ['ffmpeg'])[0]
def frame(at):
    raw = subprocess.run([FF, '-v', 'error', '-ss', str(at), '-i', os.path.join(ROOT, 'AI avatars and AI videos', 'Ad Creative 1 FINISHED.mp4'), '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return Image.frombytes('RGB', (1080, 1920), raw)
for name, at, box in (('avatar', 34.8, (102, 162, 978, 1719)), ('avatar-producto', 39.8, (94, 150, 986, 1735))):
    frame(at).crop(box).resize((450, 800), Image.LANCZOS).save(os.path.join(OUT, name + '.webp'), quality=86, method=5)
# el bote: se recorta por su silueta (cuatro esquinas redondeadas) y se endereza
im = frame(38.5); z = 4
quad = [(259.5, 721), (204.5, 1252.5), (338, 1266.5), (391, 735.5)]  # arriba izquierda, abajo izquierda, abajo derecha, arriba derecha
w = round((math.dist(quad[0], quad[3]) + math.dist(quad[1], quad[2])) / 2); h = round(math.dist(quad[0], quad[1]))
q = im.transform((w, h), Image.QUAD, [c for p in quad for c in p], Image.BICUBIC)
a = Image.new('L', (w * z, h * z)); ImageDraw.Draw(a).rounded_rectangle((z, z, (w - 1) * z, (h - 1) * z), 17 * z, fill=255); q.putalpha(a.resize((w, h), Image.LANCZOS))
q.save(os.path.join(OUT, 'producto.webp'), quality=90, method=5); print(q.size, [os.path.getsize(f) // 1024 for f in glob.glob(OUT + '/*')])
