import type { Card, Layout } from "@/content/scenes";

export type Pose = { xPercent: -50; yPercent: -50; x: number; y: number; scale: number; rotation: number; rotationY: number; opacity: number; zIndex: number };
export type Box = { w: number; h: number };
export type Area = { W: number; H: number }; // zona central, entre cabecera y línea de tiempo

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
  return { ...C, x: (i % 3) * 5 - 5, y: a.H * 0.72, scale: (a.H * 0.42) / b.h, rotation: ((i * 37) % 13) - 6, rotationY: 0, opacity: 1, zIndex: 20 - i };
}

/** Posición de cada carta. El origen es el centro de la zona central. */
export function poses(layout: Layout, cards: Card[], focus: number, a: Area): Pose[] {
  const b = cards.map((k) => baseSize(k, a));
  const n = cards.length;
  const left = -a.W / 2 + a.W * TEXT;
  const base = { ...C, rotation: 0, rotationY: 0, opacity: 1 };

  if (layout === "arco") {
    const h = Math.min(a.H * 0.5, a.W * 0.2), step = Math.min(a.W * 0.128, h * 0.8 * 0.92);
    return b.map((s, i) => {
      const o = i - (n - 1) / 2;
      return { ...base, x: o * step, y: a.H * 0.235 + o * o * h * 0.022, scale: h / s.h, rotation: o * 4, zIndex: 20 - Math.abs(o) };
    });
  }
  if (layout === "curvo") {
    const h = a.H * 0.84, wf = Math.min(b[focus].w / b[focus].h, 0.8) * h;
    // las de la izquierda no pueden pisar el texto
    const k0 = Math.min(focus, 2), cx = Math.max(a.W * 0.155, left + wf * 0.5 + (wf * 0.86 * k0 - k0 * k0 * wf * 0.075) * 0.98);
    return b.map((s, i) => {
      const o = i - focus, w = Math.min(s.w / s.h, 0.8) * h, k = Math.min(Math.abs(o), 3);
      return { ...C, x: cx + Math.sign(o) * (w * 0.86 * k - k * k * w * 0.075), y: 0, scale: (h * (1 - k * 0.09)) / s.h, rotation: 0, rotationY: -o * 16, opacity: Math.abs(o) > 2 ? 0 : 1, zIndex: 20 - Math.abs(o) };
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
