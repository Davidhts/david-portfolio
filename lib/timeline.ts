import { scenes } from "@/content/scenes";

export const FIRST = 2018, LAST = 2026;
const years = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
const inYear = (y: number) => scenes.filter((s) => s.kind !== "inicio" && +s.date.slice(0, 4) === y).length;

// Escala por tramos: cada año tiene un mínimo y crece con lo que pasó en él.
const weight = years.map((y) => 0.62 + inYear(y) * 0.62);
const total = weight.reduce((a, b) => a + b, 0);
const start = years.map((_, i) => weight.slice(0, i).reduce((a, b) => a + b, 0) / total);

const PAD = 0.03;
const pad = (f: number) => PAD + f * (1 - PAD * 2);

export const yearMarks = years.map((y, i) => ({ year: y, at: pad(start[i]) }));
export const ticks = years.flatMap((_, i) => {
  const n = Math.max(6, Math.round(weight[i] * 9));
  return Array.from({ length: n }, (_, k) => ({ at: pad(start[i] + (k / n) * (weight[i] / total)), major: k === 0 }));
}).concat({ at: pad(1), major: true });

/** Dentro de cada año las escenas se reparten a distancias iguales, en orden de fecha. */
export const marks = scenes.map((s, i) => {
  if (s.kind === "inicio") return { i, at: pad(0) };
  const y = +s.date.slice(0, 4), k = y - FIRST;
  const same = scenes.filter((o) => o.kind !== "inicio" && +o.date.slice(0, 4) === y);
  return { i, at: pad(start[k] + ((same.indexOf(s) + 0.6) / (same.length + 0.2)) * (weight[k] / total)) };
});

/** Lupa: separa lo que hay cerca del cursor. Devuelve desplazamiento y aumento. */
export function lens(x: number, cursor: number, radius: number, amount: number) {
  const d = x - cursor, t = Math.abs(d) / radius;
  if (t >= 1 || amount === 0) return { dx: 0, mag: 0 };
  const k = 1.7 * amount;
  const moved = ((k + 1) * t) / (k * t + 1);
  return { dx: Math.sign(d) * (moved - t) * radius, mag: amount * (0.5 + 0.5 * Math.cos(Math.PI * t)) };
}
