"""Recorta las imágenes de los avatares a partir de las capturas del workflow de Figma Weave. Uso: python caras.py <carpeta de capturas> <salida> <temporal>. Solo se usó una vez; las capturas no se guardan."""
import sys,os
from PIL import Image, ImageFilter
R,O=sys.argv[1]+'/mcp-claude-in-chrome-blob-1798820',sys.argv[2]
def save(im,n,w=600,q=84): im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) if im.width>w else im; im.save(f'{O}/{n}.webp',quality=q,method=5); print(n,im.size,os.path.getsize(f'{O}/{n}.webp')//1024)
for f,n in (('877447-rwzxm0','monte'),('877447-hkvjb6','sofa'),('877447-urprui','azul'),('877447-c58vdj','cafe'),('877447-9r3jqf','gorra'),('877448-re6lze','lila'),('877448-wxtt0m','verde')):
    save(Image.open(f'{R}{f}.jpg').convert('RGB').crop((0,0,860,1146)),'p-'+n)
for f,n,y in (('846267-zg3tqx','rosa',140),('846267-i4mzxw','senor',20),('846267-f12nsi','parka',110)):
    save(Image.open(f'{R}{f}.jpg').convert('RGB').crop((0,y,860,y+1146)),'p-'+n)
g=Image.open(f'{R}708826-gu4ukc.jpg').convert('RGB')
save(g.crop((2,0,423,751)),'i-1')
a=g.crop((427,0,847,751)); 
# tapar el puntero del raton
from PIL import ImageDraw
x,y=705-427,347; print('puntero',a.getpixel((x+4,y+6)))
a.crop((x-30,y-30,x+40,y+40)).resize((420,420)).save(sys.argv[3]+'/cur.png')
save(a,'i-2')
# la foto de referencia es de una persona real: se pierde el detalle de verdad y se quitan nombre y textos
r=g.crop((851,48,1193,600)); r=r.resize((19,31),Image.BOX).resize((342,552),Image.BICUBIC).filter(ImageFilter.GaussianBlur(7)); save(r,'i-ref')
