import type { Card, Layout } from "@/content/scenes";

export type Pose = { xPercent: -50; yPercent: -50; x: number; y: number; scale: number; rotation: number; rotationY: number; z: number; opacity: number; zIndex: number };
export type Box = { w: number; h: number };
/** Zona central, entre cabecera y línea de tiempo. top: dónde acaba el texto en la portada. */
export type Area = { W: number; H: number; top?: number };

const C = { xPercent: -50, yPercent: -50 } as const;
const TEXT = 0.31; // el texto ocupa este ancho a la izquierda

/** Tamaño base de cada tarjeta: el que tiene enfocada en "fila", para que nunca se amplíe. */
export function baseSize(card: Card, a: Area): Box {
  const r = card.w / card.h;
  const h = Math.min(a.H * 0.9, (a.W * 0.55) / r);
  return { w: h * r, h };
}

/** El mazo recogido: abajo en el centro, las cartas casi alineadas. */
export function deck(i: number, b: Box, a: Area): Pose {
  return { ...C, x: (i % 3) * 5 - 5, y: a.H * 0.72, scale: (a.H * 0.42) / b.h, rotation: ((i * 37) % 13) - 6, rotationY: 0, z: 0, opacity: 1, zIndex: 20 - i };
}

/** Posición de cada carta. El origen es el centro de la zona central. */
export function poses(layout: Layout, cards: Card[], focus: number, a: Area): Pose[] {
  const b = cards.map((k) => baseSize(k, a));
  const n = cards.length;
  const left = -a.W / 2 + a.W * TEXT;
  const base = { ...C, rotation: 0, rotationY: 0, z: 0, opacity: 1 };

  if (layout === "arco") {
    // entre el botón y la línea de tiempo, con sitio encima para el bocadillo de la carta que sube
    const T = a.top ?? a.H * 0.4, tag = a.H > 560 ? 58 : 26, h = Math.min((a.H - T - tag) / 1.26, a.W * 0.21);
    const step = Math.min(a.W * 0.138, h * 0.8 * 0.94), low = a.H / 2 - 6 - h * 0.676, high = T - a.H / 2 + tag + h * 0.585, y = (low + high) / 2;
    return b.map((s, i) => {
      const o = i - (n - 1) / 2;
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
      return { ...base, x: x0 + (rel[i] - rel[l]) * g, y: 0, scale: (h * f * k(i)) / s.h, rotationY: -o * 16, opacity: Math.abs(o) > 2 ? 0 : 1, zIndex: 20 - Math.abs(o) };
    });
  }
  if (layout === "mano") {
    // tres cartas de pie, abiertas en 3D como una mano; la cuarta queda detrás y se sale por la derecha
    const h = a.H * 0.86, room = a.W / 2 - left, w = (b[focus].w / b[focus].h) * h, gap = Math.min(w * 1.04, (room - w) / 2.5), cx = left + w * 0.62 + gap;
    const at = [{ x: -gap, y: a.H * 0.02, rotationY: 24, rotation: -4, k: 0.9, z: 0 }, { x: 0, y: -a.H * 0.02, rotationY: 0, rotation: 0, k: 1, z: 60 }, { x: gap, y: a.H * 0.02, rotationY: -24, rotation: 4, k: 0.9, z: 0 }, { x: gap * 1.9, y: -a.H * 0.02, rotationY: -20, rotation: 5, k: 0.72, z: -160 }];
    return b.map((s, i) => {
      const q = at[i - focus];
      if (!q) return { ...base, x: i < focus ? -a.W / 2 - s.w * 0.6 : a.W, y: 0, scale: 0.9, rotation: i < focus ? -6 : 6, opacity: 0, zIndex: 5 };
      return { ...base, x: cx + q.x, y: q.y, z: q.z, rotation: q.rotation, rotationY: q.rotationY, scale: (h * q.k) / s.h, zIndex: 20 - Math.abs(i - focus - 1) };
    });
  }
  if (layout === "cascada") {
    // la enfocada delante; el resto baja en diagonal y se sale por la derecha
    return b.map((s, i) => {
      const o = (i - focus + n) % n;
      const h = Math.min(a.H * 0.82, (a.W * 0.36 * s.h) / s.w);
      const w = (h * s.w) / s.h;
      return { ...base, x: left + a.W * 0.03 + w / 2 + o * a.W * 0.15, y: -a.H * 0.03 + o * a.H * 0.075, scale: h / s.h, rotation: -4 + o * 3.5, opacity: o > 4 ? 0 : 1, zIndex: 20 - o };
    });
  }
  if (layout === "cuadricula") {
    const cols = 3, rows = 2, gap = 14, gw = a.W * (1 - TEXT) - 28, cw = (gw - gap * (cols - 1)) / cols, ch = (a.H * 0.92 - gap) / rows;
    return b.map((s, i) => {
      const o = (i - focus + n) % n, k = Math.min(cw / s.w, ch / s.h);
      const col = o % cols, row = Math.floor(o / cols);
      return { ...base, x: left + cw / 2 + col * (cw + gap), y: (row - 0.5) * (ch + gap), scale: k, opacity: o >= cols * rows ? 0 : 1, zIndex: 20 - o };
    });
  }
  // fila: la enfocada entera y la siguiente asoma por el borde derecho, como en el wireframe
  const gap = 24;
  let x = left;
  const xs: number[] = [];
  for (let i = focus; i < n; i++) { xs[i] = x + b[i].w / 2; x += b[i].w + gap; }
  return b.map((s, i) =>
    i < focus
      ? { ...base, x: -a.W / 2 - s.w * 0.6 - (focus - i - 1) * 40, y: 0, scale: 0.9, rotation: -6, opacity: 0, zIndex: 5 }
      : { ...base, x: xs[i], y: 0, scale: 1, zIndex: 20 - (i - focus) });
}
