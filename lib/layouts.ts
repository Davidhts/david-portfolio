import type { Card, Layout, Spot } from "@/content/scenes";

export type Pose = { x: number; y: number; scale: number; rotation: number; rotationY: number; z: number; autoAlpha: number; zIndex: number };
export type Box = { w: number; h: number };
/** Zona central, entre cabecera y línea de tiempo. top y n: solo en la portada, dónde acaba el texto y cuántas cartas hay. */
export type Area = { W: number; H: number; top?: number; n?: number };

export const TEXT = 0.31; // el texto ocupa este ancho a la izquierda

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

const r0 = (s: Box) => s.w / s.h;

/** El mazo recogido: abajo en el centro, las cartas casi alineadas. */
export function deck(i: number, b: Box, a: Area): Pose {
  return { x: (i % 3) * 5 - 5, y: a.H * 0.72, scale: (a.H * 0.42) / b.h, rotation: ((i * 37) % 13) - 6, rotationY: 0, z: 0, autoAlpha: 1, zIndex: 20 - i };
}


/** Paso de los nodos: el vídeo terminado a la derecha y, entre el texto y él, el sitio del esquema. */
export function flow(a: Area, r: number) {
  const left = -a.W / 2 + a.W * (TEXT - 0.026), edge = a.W / 2 - Math.max(44, a.W * 0.045), room = edge - left, h = Math.min(a.H * 0.86, (room * 0.31) / r), w = h * r;
  const k = Math.min((room - w) / 682, (a.H * 0.97) / 600); // el esquema mide 680 x 600
  const over = (edge - w - 681 * k - left) * 0.6; // en pantallas bajas sobra ancho: no se queda pegado a la derecha
  return { k, x: edge - over - w - 681 * k, y: -300 * k, w, h, cx: edge - over - w / 2 };
}

/** El vídeo final en el centro y sus ocho escenas alrededor. Columna (en anchos de escena desde el borde del vídeo), fila, altura y giro. */
const SET = [[0.34, -0.5, 1.02, -2], [0.34, 0.5, 1, 1.5], [1.26, -0.43, 0.92, -4], [1.26, 0.55, 0.9, 3]];

/** Avatares flotando: dos filas al tresbolillo. x en anchos de carta, y en altos, alto, giro, profundidad y orden. */
const CLOUD = [[-1.84, -0.47, 0.95, -5, -30, 12], [-0.93, -0.43, 1.04, 2, 30, 16], [0, -0.5, 0.97, -1.5, 0, 14], [0.93, -0.43, 1.05, 3, 35, 17], [1.85, -0.48, 0.95, 5, -20, 12],
  [-1.4, 0.46, 1.02, 3.5, 25, 18], [-0.47, 0.5, 0.96, -2.5, 0, 15], [0.47, 0.45, 1.04, 2, 40, 19], [1.41, 0.5, 0.97, -3.5, 5, 14]];
/** Un avatar y sus versiones: el original grande y cuatro cartas alrededor de un centro. x en anchos y y en altos de versión, alto, giro, giro 3D, z y orden. */
const LIVES = [[0.5, -0.49, 1.02, 2.5, -3, 10, 16], [1.42, -0.45, 0.97, 4.5, -9, -10, 14], [0.56, 0.49, 0.98, -2.5, -3, 20, 18], [1.48, 0.5, 1.02, 2, -9, 0, 15]];
const TWIN: Record<number, number> = { 9: 0, 10: 5, 11: 7, 12: 2 }; // cada vídeo con sonido sale de su avatar

export function poses(layout: Layout, cards: Card[], focus: number, a: Area, spots: Spot[] = []): Pose[] {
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
  if (layout === "avatares" || layout === "trio" || layout === "flujo" || layout === "vidas" || layout === "rodaje") {
    const room = a.W / 2 - 36 - left, cx = left + room / 2, off = (i: number, d: number): Pose => ({ ...base, x: d < 0 ? left - b[i].w * 0.2 : a.W * 0.72, y: 0, scale: 0.7, rotation: d * 5, autoAlpha: 0, zIndex: 5 });
    const h = Math.min(a.H * 0.495, room / (r0(b[0]) * 4.75)), w = h * r0(b[0]), wide = Math.min(1.07, room / (w * 4.75)); // en pantallas anchas y bajas se separan
    const cloud = (i: number, j = i): Pose => { const q = CLOUD[j]; return { ...base, x: cx + q[0] * w * wide, y: q[1] * h, z: q[4], scale: (h * q[2]) / b[i].h, rotation: q[3], zIndex: q[5] }; };
    // tres vídeos de pie: el del medio delante, los otros a los lados mirando hacia él
    const r = r0(b[9]), H = Math.min(a.H * 0.93, room / (r * 2.74)), T = (i: number, o: number): Pose => ({ ...base, x: cx + o * H * r * 0.92, y: o ? a.H * 0.012 : 0, z: o ? 0 : 40, rotation: o * 1.5, rotationY: -o * 13, scale: (H * (o ? 0.9 : 0.97)) / b[i].h, zIndex: o ? 18 : 20 });
    const f = flow(a, r0(b[12]));
    // el original (el de la montaña) a la izquierda y sus cuatro versiones, que salen de detrás de él
    const vr = r0(b[22]), vh = Math.min(a.H * 0.49, room / (r0(b[7]) * 1.72 + vr * 1.98)), vw = vh * vr, oh = vh * 1.72, ow = oh * r0(b[7]), x0 = cx - (ow + vw * 1.96) / 2;
    const first: Pose = { ...base, x: x0 + ow / 2, y: 0, z: 50, rotation: -3, rotationY: 7, scale: oh / b[7].h, zIndex: 24 };
    const life = (i: number, on: boolean): Pose => { const q = LIVES[i - 22]; return on ? { ...base, x: x0 + ow + q[0] * vw - vw * 0.03, y: q[1] * vh, z: q[5], scale: (vh * q[2]) / b[i].h, rotation: q[3], rotationY: q[4], zIndex: q[6] } : { ...first, scale: (vh * 0.8) / b[i].h, autoAlpha: 0, zIndex: 8 }; };
    if (layout === "vidas") return b.map((_, i) => i === 7 ? first : i > 21 ? life(i, true) : off(i, i < 13 ? -1 : 1));
    if (layout === "rodaje") {
      const mr = r0(b[13]), mh = Math.min(a.H * 0.95, (room * 0.42) / mr), mw = mh * mr, side = (room - mw) / 2, sh = Math.min(a.H * 0.49, (side * 0.62) / mr), sw = sh * mr, gap = Math.min(1.25, side / (sw * 1.76));
      return b.map((_, i) => {
        if (i < 13) return off(i, -1);
        if (i > 21) return life(i, false);
        if (i === 13) return { ...base, x: cx, y: 0, z: 60, scale: mh / b[i].h, zIndex: 30 };
        const o = i - 14, d = o % 2 ? 1 : -1, q = SET[o >> 1]; // pares a la izquierda, impares a la derecha
        return { ...base, x: cx + d * (mw / 2 + q[0] * sw * gap), y: q[1] * sh * 1.03 + (d > 0 ? sh * 0.03 : 0), z: q[0] > 1 ? -40 : 0, scale: (sh * q[2]) / b[i].h, rotation: -d * q[3], rotationY: -d * 14, zIndex: q[0] > 1 ? 12 : 16 };
      });
    }
    return b.map((_, i) => {
      if (layout === "avatares") return i < 9 ? cloud(i) : i in TWIN ? { ...cloud(i, TWIN[i]), autoAlpha: 0 } : off(i, 1);
      if (layout === "trio") {
        if (i >= 9 && i < 12) return T(i, i - 10);
        const k = i < 9 ? Object.keys(TWIN).find((t) => TWIN[+t] === i && +t < 12) : undefined;
        if (k) return { ...T(i, +k - 10), autoAlpha: 0, zIndex: 8 };
        if (i < 9) { const q = cloud(i); return { ...q, x: cx + (q.x - cx) * 1.12, y: q.y * 1.25, scale: q.scale * 0.72, autoAlpha: 0, zIndex: 6 }; }
        return off(i, 1);
      }
      if (i >= 9 && i < 12) { const q = T(i, i - 10); return { ...q, scale: q.scale * 0.8, autoAlpha: 0, zIndex: 6 }; } // se apagan en su sitio, sin cruzarse con los nodos
      if (i === 7) return { ...first, scale: first.scale * 0.82, autoAlpha: 0 };
      if (i > 21) return life(i, false);
      return i === 12 ? { ...base, x: f.cx, y: 0, scale: f.h / b[i].h, zIndex: 20 } : off(i, i < 12 ? -1 : 1);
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
  if (layout === "mapa" || layout === "tablero" || layout === "foco") {
    // grupos que se ven enteros a la vez; las cartas de otros pasos esperan fuera, a su lado
    const room = a.W / 2 - 44 - left, cx = left + room / 2, r = b.map((s) => s.w / s.h);
    const off = (i: number): Pose => ({ ...base, x: i < focus ? -a.W / 2 - b[i].w * 0.6 : a.W, y: 0, scale: 0.9, rotation: i < focus ? -6 : 6, autoAlpha: 0, zIndex: 5 });
    if (layout === "mapa") {
      // cada foto en su sitio alrededor de la parada: x e y del centro (0 a 1 del hueco), alto, giro y orden
      const k = Math.min(a.H, room / 1.42);
      return b.map((s, i) => {
        const q = spots.find((o) => o[0] === i); if (!q) return off(i);
        return { ...base, x: left + q[1] * room, y: (q[2] - 0.5) * a.H, scale: (q[3] * k) / s.h, rotation: q[4], zIndex: q[5] };
      });
    }
    if (layout === "foco") {
      // perfil con sus reels en grande a la izquierda, tablero al fondo y cuatro vídeos en fila. En altos: x desde el borde izquierdo, y, alto, giro, giro 3D, z y orden
      const k = Math.min(a.H * 0.99, (room + 14) / 1.44), x0 = cx - k * 0.72;
      const T = [[0.2, -0.012, 0.9, -2, 8, 90, 30], [0.915, -0.205, 0.565, 1, -4, -60, 10],
        [0.606, 0.24, 0.492, -2, 4, 0, 24], [0.846, 0.252, 0.492, 1.5, 2, 6, 25], [1.086, 0.24, 0.492, -1.5, -2, 12, 26], [1.326, 0.252, 0.492, 2, -4, 18, 27]];
      return b.map((s, i) => { const q = T[i - focus]; return q ? { ...base, x: x0 + q[0] * k, y: q[1] * k, scale: (q[2] * k) / s.h, rotation: q[3], rotationY: q[4], z: q[5], zIndex: q[6] } : off(i); });
    }
    // el móvil delante a la izquierda, el tablero grande de fondo, el diagrama montado sobre él y cuatro publicaciones en fila por delante
    const last = Math.min(n - 1, focus + 6), posts = b.slice(focus + 3, last + 1), H = a.H * 0.96;
    const hp = Math.min(a.H * 0.88, room * 0.62), wp = hp * r[focus], x0 = left, right = left + room;
    const wb = room - wp * 0.5, hb = wb / r[focus + 1], top = -H / 2;
    const sumR = posts.reduce((t, s) => t + (s.w / s.h) * (s.w / s.h > 0.7 ? 0.84 : 1), 0), span = room - wp - 6, lap = 0.05;
    const h = Math.min(a.H * 0.52, span / (sumR - lap * (posts.length - 1))), ws = posts.map((s) => (h * s.w * (s.w / s.h > 0.7 ? 0.84 : 1)) / s.h);
    const row = ws.reduce((t, w) => t + w, 0) - lap * h * (posts.length - 1), xr = right - span / 2 - row / 2, wd = wb * 0.6, hd = wd / r[focus + 2];
    return b.map((s, i) => {
      const o = i - focus; if (o < 0 || i > last) return off(i);
      if (o === 0) return { ...base, x: x0 + wp / 2, y: 0, z: 60, scale: hp / s.h, rotation: -3, rotationY: 12, zIndex: 30 };
      if (o === 1) return { ...base, x: right - wb / 2, y: top + hb / 2, z: -40, scale: wb / s.w, rotationY: -5, zIndex: 10 };
      if (o === 2) return { ...base, x: right - wd / 2 - 8, y: top + hd / 2 + hb * 0.13, z: 10, scale: wd / s.w, rotation: 1.5, rotationY: -8, zIndex: 12 };
      const k = o - 3, x = xr + ws.slice(0, k).reduce((t, w) => t + w - lap * h, 0) + ws[k] / 2;
      return { ...base, x, y: H / 2 - h / 2 - (k % 2 ? 0 : a.H * 0.035), z: 30, scale: ws[k] / s.w, rotation: [-2.5, 1.5, -1.5, 2.5][k % 4], rotationY: [7, 2, -3, -8][k % 4], zIndex: 24 - Math.abs(k - 1) };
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
  let x = left + (focus === n - 1 ? (a.W / 2 - 40 - left - b[focus].w) / 2 : 0); // si es la última, no hay siguiente que asome: va centrada
  const xs: number[] = [];
  for (let i = focus; i < n; i++) { xs[i] = x + b[i].w / 2; x += b[i].w + gap; }
  return b.map((s, i) =>
    i < focus
      ? { ...base, x: -a.W / 2 - s.w * 0.6 - (focus - i - 1) * 40, y: 0, scale: 0.9, rotation: -6, autoAlpha: 0, zIndex: 5 }
      : { ...base, x: xs[i], y: 0, scale: 1, zIndex: 20 - (i - focus) });
}
