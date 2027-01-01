import type { Card, Layout } from "@/content/scenes";

export type Pose = { x: number; y: number; scale: number; rotation: number; rotationY: number; z: number; autoAlpha: number; zIndex: number };
export type Box = { w: number; h: number };
/** Zona central, entre cabecera y línea de tiempo. top y n: solo en la portada, dónde acaba el texto y cuántas cartas hay. */
export type Area = { W: number; H: number; top?: number; n?: number };

const TEXT = 0.31; // el texto ocupa este ancho a la izquierda

/** Arco de la portada: entre el botón y la línea de tiempo, con sitio encima para el bocadillo de la carta que sube. */
function arc(n: number, a: Area) {
  const T = a.top ?? a.H * 0.4, tag = a.H > 560 ? 58 : 26, m = (n - 1) / 2;
  const drop = 0.5 + m * m * 0.017 + 0.4 * Math.sin((m * 4 * Math.PI) / 180), h = Math.min((a.H - T - tag) / (drop + 0.585), a.W * 0.21);
  return { m, h, y: (a.H / 2 - 6 - h * drop + T - a.H / 2 + tag + h * 0.585) / 2 };
}

/** Tamaño base de cada tarjeta: el que tiene enfocada en "fila", para que nunca se amplíe. */
export function baseSize(card: Card, a: Area): Box {
  const r = card.w / card.h;
  if (a.n) { const h = arc(a.n, a).h; return { w: h * r, h }; } // en la portada, a su tamaño real: si se dibujan grandes y se encogen, los bordes salen con dientes
  const h = Math.min(a.H * 0.9, (a.W * 0.55) / r);
  return { w: h * r, h };
}

/** El mazo recogido: abajo en el centro, las cartas casi alineadas. */
export function deck(i: number, b: Box, a: Area): Pose {
  return { x: (i % 3) * 5 - 5, y: a.H * 0.72, scale: (a.H * 0.42) / b.h, rotation: ((i * 37) % 13) - 6, rotationY: 0, z: 0, autoAlpha: 1, zIndex: 20 - i };
}

/** Posición de cada carta. El origen es el centro de la zona central. */
export function poses(layout: Layout, cards: Card[], focus: number, a: Area): Pose[] {
  const b = cards.map((k) => baseSize(k, a));
  const n = cards.length;
  const left = -a.W / 2 + a.W * TEXT;
  const base = { rotation: 0, rotationY: 0, z: 0, autoAlpha: 1 };

  if (layout === "arco") {
    const { m, h, y } = arc(n, a), step = Math.min((a.W * 0.87 - h * 0.8) / (n - 1), h * 0.8 * 0.94);
    return b.map((s, i) => {
      const o = i - m;
      return { ...base, x: o * step, y: y + o * o * h * 0.017, scale: h / s.h, rotation: o * 4, zIndex: 20 - Math.abs(o) };
    });
  }
  if (layout === "curvo") {
    // el grupo que se ve se centra en el hueco que deja el texto; si no cabe, encoge un poco y se junta
    const h = a.H * 0.84, room = a.W / 2 - 52 - left, near = (i: number) => Math.min(Math.abs(i - focus), 3);
    const w = b.map((s) => Math.min(s.w / s.h, 0.8) * h), k = (i: number) => 1 - near(i) * 0.09;
    const rel = w.map((q, i) => Math.sign(i - focus) * q * (0.86 * near(i) - 0.075 * near(i) ** 2));
    const l = Math.max(0, focus - 2), r = Math.min(n - 1, focus + 2), ends = (w[l] * k(l) + w[r] * k(r)) / 2;
    const f = Math.min(1, Math.max(0.86, room / (rel[r] - rel[l] + ends))), g = Math.min(f, (room - ends * f) / (rel[r] - rel[l] || 1));
    const x0 = left + (room - (rel[r] - rel[l]) * g - ends * f) / 2 + (w[l] * k(l) * f) / 2;
    return b.map((s, i) => {
      const o = i - focus;
      return { ...base, x: x0 + (rel[i] - rel[l]) * g, y: 0, scale: (h * f * k(i)) / s.h, rotationY: -o * 16, autoAlpha: Math.abs(o) > 2 ? 0 : 1, zIndex: 20 - Math.abs(o) };
    });
  }
  if (layout === "muro" || layout === "fotos" || layout === "tablero") {
    // grupos que se ven enteros a la vez; las cartas de otros pasos esperan fuera, a su lado
    const room = a.W / 2 - 44 - left, cx = left + room / 2, r = b.map((s) => s.w / s.h);
    const off = (i: number): Pose => ({ ...base, x: i < focus ? -a.W / 2 - b[i].w * 0.6 : a.W, y: 0, scale: 0.9, rotation: i < focus ? -6 : 6, autoAlpha: 0, zIndex: 5 });
    if (layout === "muro") {
      // cuatro publicaciones en zigzag, apenas solapadas para que se lean los textos
      const h = Math.min(a.H * 0.76, (room * 1.05) / [0, 1, 2, 3].reduce((t, o) => t + r[focus + o] * (r[focus + o] > 0.7 ? 0.9 : 1), 0));
      const ws = [0, 1, 2, 3].map((o) => h * r[focus + o] * (r[focus + o] > 0.7 ? 0.9 : 1)), lap = h * 0.035, sum = ws.reduce((t, w) => t + w, 0) - lap * 3;
      return b.map((s, i) => {
        const o = i - focus; if (o < 0 || o > 3) return off(i);
        const x = cx - sum / 2 + ws.slice(0, o).reduce((t, w) => t + w - lap, 0) + ws[o] / 2;
        return { ...base, x, y: (o % 2 ? 1 : -1) * Math.min(a.H * 0.075, (a.H * 0.94 - h) / 2), scale: ws[o] / s.w, rotation: [-3.5, 2.5, -2, 3.5][o], rotationY: [12, 5, -5, -12][o], zIndex: 20 - Math.abs(o - 1) };
      });
    }
    if (layout === "fotos") {
      const h = Math.min(a.H * 0.88, room / (r[focus] + 0.8 * r[focus + 1])), w = h * r[focus], h2 = h * 0.8, w2 = h2 * r[focus + 1], x0 = cx - (w + w2 - w * 0.06) / 2;
      return b.map((s, i) => {
        const o = i - focus; if (o < 0 || o > 1) return off(i);
        return o ? { ...base, x: x0 + w * 0.94 + w2 / 2, y: a.H * 0.035, scale: h2 / s.h, rotation: 2.5, rotationY: -9, zIndex: 19 } : { ...base, x: x0 + w / 2, y: 0, z: 30, scale: h / s.h, rotation: -3, rotationY: 9, zIndex: 20 };
      });
    }
    // el tablero grande arriba, el diagrama debajo y el móvil delante, a la izquierda
    const wb = Math.min(room * 0.86, a.H * 0.62 * r[focus + 1]), hb = wb / r[focus + 1], wd = wb * 0.84, hd = wd / r[focus + 2], hp = a.H * 0.86, wp = hp * r[focus], all = Math.min(room, wb + wp * 0.55), x0 = cx - all / 2;
    const top = -(hb + hd + 16) / 2, right = x0 + all;
    return b.map((s, i) => {
      const o = i - focus; if (o < 0 || o > 2) return off(i);
      if (o === 0) return { ...base, x: x0 + wp / 2, y: a.H * 0.01, z: 60, scale: hp / s.h, rotation: -3, rotationY: 12, zIndex: 20 };
      return o === 1 ? { ...base, x: right - wb / 2, y: top + hb / 2, scale: wb / s.w, rotationY: -6, zIndex: 18 } : { ...base, x: right - wd / 2, y: top + hb + 16 + hd / 2, z: 20, scale: wd / s.w, rotationY: -6, zIndex: 19 };
    });
  }
  if (layout === "pareja") {
    // dos móviles de pie que se miran: el primero delante y más alto, el segundo algo por detrás y más bajo
    const room = a.W / 2 - 40 - left, r = b[focus].w / b[focus].h, h = Math.min(a.H * 0.9, room / (r * 2.6)), w = h * r, cx = left + room / 2;
    return b.map((s, i) => {
      const o = i - focus;
      if (o === 0) return { ...base, x: cx - w * 0.57, y: -a.H * 0.012, z: 40, rotation: -5, rotationY: 17, scale: h / s.h, zIndex: 20 };
      if (o === 1) return { ...base, x: cx + w * 0.6, y: a.H * 0.03, rotation: 6, rotationY: -17, scale: (h * 0.94) / s.h, zIndex: 19 };
      return { ...base, x: a.W, y: 0, scale: 0.9, rotation: 6, autoAlpha: 0, zIndex: 5 };
    });
  }
  if (layout === "trailer") {
    // el vídeo principal en el centro, más grande; los demás a los lados, algo por detrás. Si a la derecha hay dos, el segundo asoma detrás del primero
    const room = a.W / 2 - 44 - left, r = b[focus].w / b[focus].h, k = 0.82, h = Math.min(a.H * 0.92, room / (r * (1 + 2 * k * 0.98)));
    const w = h * r, cx = left + room / 2;
    return b.map((s, i) => {
      const o = i - focus, two = focus + 2 < n && cards[focus + 2].video, q = o === 2 ? 0.7 : k;
      const far = o === 0 ? 0 : o === 2 ? 1.07 : o === 1 && two ? 0.65 : 0.5 + k * 0.5 - 0.02;
      return { ...base, x: cx + Math.sign(o) * w * far, y: 0, scale: (o ? h * q : h) / s.h, rotationY: -Math.sign(o) * 14, autoAlpha: o < -1 || o > (two ? 2 : 1) ? 0 : 1, zIndex: 20 - Math.abs(o) };
    });
  }
  if (layout === "mano") {
    // tres cartas de pie, abiertas en 3D como una mano; la cuarta queda detrás y se sale por la derecha
    const h = a.H * 0.86, room = a.W / 2 - left, w = (b[focus].w / b[focus].h) * h, gap = Math.min(w * 1.04, (room - w) / 2.5), cx = left + w * 0.62 + gap;
    const at = [{ x: -gap, y: a.H * 0.02, rotationY: 24, rotation: -4, k: 0.9, z: 0 }, { x: 0, y: -a.H * 0.02, rotationY: 0, rotation: 0, k: 1, z: 60 }, { x: gap, y: a.H * 0.02, rotationY: -24, rotation: 4, k: 0.9, z: 0 }, { x: gap * 1.9, y: -a.H * 0.02, rotationY: -20, rotation: 5, k: 0.72, z: -160 }];
    return b.map((s, i) => {
      const q = at[i - focus];
      if (!q) return { ...base, x: i < focus ? -a.W / 2 - s.w * 0.6 : a.W, y: 0, scale: 0.9, rotation: i < focus ? -6 : 6, autoAlpha: 0, zIndex: 5 };
      return { ...base, x: cx + q.x, y: q.y, z: q.z, rotation: q.rotation, rotationY: q.rotationY, scale: (h * q.k) / s.h, zIndex: 20 - Math.abs(i - focus - 1) };
    });
  }
  if (layout === "cascada") {
    // la enfocada delante; el resto baja en diagonal y se sale por la derecha
    return b.map((s, i) => {
      const o = (i - focus + n) % n;
      const h = Math.min(a.H * 0.82, (a.W * 0.36 * s.h) / s.w);
      const w = (h * s.w) / s.h;
      return { ...base, x: left + a.W * 0.03 + w / 2 + o * a.W * 0.15, y: -a.H * 0.03 + o * a.H * 0.075, scale: h / s.h, rotation: -4 + o * 3.5, autoAlpha: o > 4 ? 0 : 1, zIndex: 20 - o };
    });
  }
  if (layout === "cuadricula") {
    const cols = 3, rows = 2, gap = 14, gw = a.W * (1 - TEXT) - 28, cw = (gw - gap * (cols - 1)) / cols, ch = (a.H * 0.92 - gap) / rows;
    return b.map((s, i) => {
      const o = (i - focus + n) % n, k = Math.min(cw / s.w, ch / s.h);
      const col = o % cols, row = Math.floor(o / cols);
      return { ...base, x: left + cw / 2 + col * (cw + gap), y: (row - 0.5) * (ch + gap), scale: k, autoAlpha: o >= cols * rows ? 0 : 1, zIndex: 20 - o };
    });
  }
  // fila: la enfocada entera y la siguiente asoma por el borde derecho, como en el wireframe
  const gap = 24;
  let x = left;
  const xs: number[] = [];
  for (let i = focus; i < n; i++) { xs[i] = x + b[i].w / 2; x += b[i].w + gap; }
  return b.map((s, i) =>
    i < focus
      ? { ...base, x: -a.W / 2 - s.w * 0.6 - (focus - i - 1) * 40, y: 0, scale: 0.9, rotation: -6, autoAlpha: 0, zIndex: 5 }
      : { ...base, x: xs[i], y: 0, scale: 1, zIndex: 20 - (i - focus) });
}
