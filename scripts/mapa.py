"""Crea public/media/mapa.bin: el relieve low poly del viaje (mapa de TJ). Solo hay que repetirlo si cambian las paradas.
Uso: python scripts/mapa.py <carpeta con land.json (world-atlas land-50m) y t_X_Y.png (terrarium, zoom 4)>
Formato: uint32 nº de vértices, uint32 nº de triángulos; int16 x,y,z por vértice (x,y /180, z /2000); uint16 x3 por triángulo; uint8 tipo por triángulo (1 tierra, 0 mar, 2 canto)."""
import json, math, sys, struct
import numpy as np
from PIL import Image
from scipy.spatial import Delaunay, cKDTree
from shapely.geometry import shape, Polygon, box, Point
from shapely.ops import unary_union
from shapely import contains_xy
G = sys.argv[1]; rng = np.random.default_rng(7)
K = math.pi / 180
# x = longitud desde -60; y = Mercator, en grados
my = lambda la: math.log(math.tan(math.pi / 4 + la * K / 2)) / K
# México ya no es parada (David la quitó), pero sigue aquí porque la línea pasa cerca y así tiene detalle
STOPS = [(-8.41, 43.36), (-118.24, 34.05), (-115.14, 36.17), (-99.13, 19.43), (-69.93, 18.49)]
P = np.array([[a + 60, my(b)] for a, b in STOPS])
BOX = (-92, -8, 92, 84)
def size(x, y):
    """lado de los triángulos: pequeños cerca de las paradas"""
    d = np.sqrt((x - P[:, 0]) ** 2 + (y - P[:, 1]) ** 2)
    near = [0.42, 0.42, 0.42, 0.5, 0.3]
    return float(min(min(n + max(0, v - 4) * 0.085 for n, v in zip(near, d)), 3.2))
# tierra
w = json.load(open(f"{G}/land.json")); tr = w["transform"]; arcs = []
for a in w["arcs"]:
    x = y = 0; o = []
    for dx, dy in a: x += dx; y += dy; o.append((x * tr["scale"][0] + tr["translate"][0], y * tr["scale"][1] + tr["translate"][1]))
    arcs.append(o)
def ring(ix):
    r = []
    for i in ix: a = arcs[i] if i >= 0 else arcs[~i][::-1]; r += a[1:] if r else a
    return [(x + 60, my(max(-70, min(82, y)))) for x, y in r]
pol = []
for g in w["objects"]["land"]["geometries"]:
    for p in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]):
        q = Polygon(ring(p[0]), [ring(h) for h in p[1:] if len(h)]).buffer(0)
        if not q.is_empty: pol.append(q)
land = unary_union(pol).intersection(box(*BOX))
parts = [g for g in (land.geoms if hasattr(land, "geoms") else [land])]
coast = []; keep = []
for g in parts:
    c = g.representative_point(); s = size(c.x, c.y)
    if g.area < (s * 1.1) ** 2: continue
    keep.append(g)
    for r in [g.exterior, *[h for h in g.interiors if Polygon(h).area > s * s * 3]]:
        d = 0; L = r.length
        while d < L: q = r.interpolate(d); coast.append((q.x, q.y)); d += size(q.x, q.y) * 0.72
land = unary_union(keep)
coast = np.array(coast); tree = cKDTree(coast)
# puntos interiores: disco de Poisson con radio variable
grid = {}; pts = []
def ok(x, y, r):
    i, j = int(x // 3.3), int(y // 3.3)
    for a in range(i - 1, i + 2):
        for b in range(j - 1, j + 2):
            for (u, v, s) in grid.get((a, b), ()):
                if (u - x) ** 2 + (v - y) ** 2 < (min(r, s)) ** 2: return False
    return True
def spray(n, x0, y0, x1, y1):
    for x, y in zip(rng.uniform(x0, x1, n), rng.uniform(y0, y1, n)):
        if not (BOX[0] < x < BOX[2] and BOX[1] < y < BOX[3]): continue
        r = size(x, y); sea = not contains_xy(land, x, y); r *= 1.7 if sea else 1
        if tree.query((x, y))[0] < r * 0.62 or not ok(x, y, r): continue
        grid.setdefault((int(x // 3.3), int(y // 3.3)), []).append((x, y, r)); pts.append((x, y))
for (x, y) in P: pts.append((x, y)); grid.setdefault((int(x // 3.3), int(y // 3.3)), []).append((x, y, 0.3))
for (x, y) in P: spray(26000, x - 8, y - 8, x + 8, y + 8)
for (x, y) in P: spray(16000, x - 18, y - 18, x + 18, y + 18)
spray(60000, *BOX)
edge = [(x, y) for x in np.arange(BOX[0], BOX[2] + 1, 4) for y in (BOX[1], BOX[3])] + [(x, y) for y in np.arange(BOX[1], BOX[3] + 1, 4) for x in (BOX[0], BOX[2])]
V = np.vstack([coast, np.array(pts), np.array(edge)]); nc = len(coast)
V = np.unique(np.round(V, 3), axis=0); iscoast = tree.query(V)[0] < 0.002
# relieve real, a zoom 4 de Mercator
Z = np.zeros((1024, 2304))
for X in range(9):
    for Y in range(4, 8):
        a = np.asarray(Image.open(f"{G}/t_{X}_{Y}.png").convert("RGB"), float); Z[(Y - 4) * 256:(Y - 3) * 256, X * 256:(X + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
def high(x, y, s):
    px = (x + 120) / 360 * 4096; py = (0.5 - y / 360) * 4096 - 1024; r = max(1, int(s / 360 * 4096 * 0.45))
    b = Z[int(max(0, py - r)):int(max(0, py + r)) + 1, int(max(0, px - r)):int(max(0, px + r)) + 1]
    return float(np.maximum(b, 0).mean() * 0.55 + b.max() * 0.45) if b.size else 0
H = np.array([0 if c or not contains_xy(land, x, y) else max(0, high(x, y, size(x, y))) for (x, y), c in zip(V, iscoast)])
T = Delaunay(V).simplices; C = V[T].mean(1)
e1, e2 = V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]; cr = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
T[cr < 0] = T[cr < 0][:, ::-1]; good = np.abs(cr) > 1e-4; T, C = T[good], C[good]
isl = contains_xy(land, C[:, 0], C[:, 1])
LIFT = 0.16; up = np.where(H > 0, LIFT + (H / 1000) ** 0.9 * 0.42, LIFT)
n = len(V); top = np.column_stack([V, up]); sea = np.column_stack([V, np.zeros(n)])
tl = T[isl]; ts = T[~isl] + n
# cantos: cada borde de tierra baja hasta el mar
E = {}
for a, b, c in tl:
    for u, v in ((a, b), (b, c), (c, a)): E[(u, v)] = 1
wall = [q for (u, v) in E if (v, u) not in E for q in ((u, u + n, v), (v, u + n, v + n))]
A = np.vstack([top, sea]); F = np.vstack([tl, ts, np.array(wall)]); kind = np.concatenate([np.ones(len(tl)), np.zeros(len(ts)), np.full(len(wall), 2)]).astype(np.uint8)
used = np.unique(F); m = np.full(len(A), -1); m[used] = np.arange(len(used)); A, F = A[used], m[F]
print("vértices", len(A), "tierra", len(tl), "mar", len(ts), "cantos", len(wall)); assert len(A) < 65536
q = np.column_stack([A[:, 0] * 180, A[:, 1] * 180, A[:, 2] * 2000]).round().astype("<i2")
open("public/media/mapa.bin", "wb").write(struct.pack("<II", len(A), len(F)) + q.tobytes() + F.astype("<u2").tobytes() + kind.tobytes())
for (a, b), p in zip(STOPS, P): i = np.argmin(((V - p) ** 2).sum(1)); print(a, b, "->", p.round(3).tolist(), round(float(up[i]), 3))
