import { gsap } from "gsap";

/** 0 = todos los efectos. 1 = equipo justo: sin desenfoques ni flotación, un vídeo a la vez. 2 = sin tarjeta gráfica: además, sin giro 3D. */
export type Level = 0 | 1 | 2;
let level: Level = 0;
const heard = new Set<() => void>();
export const power = () => level;
export const onPower = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };

function lower(to: Level) {
  if (to <= level) return;
  level = to;
  document.documentElement.dataset.ligera = String(to);
  try { sessionStorage.setItem("ligera", String(to)); } catch {}
  heard.forEach((f) => f());
}

/** Lo que se sabe antes de empezar: si hay muy poca memoria o si se pidió ahorrar datos. */
export function guessPower() {
  try { const s = Number(sessionStorage.getItem("ligera")); if (s === 1 || s === 2) lower(s); } catch {}
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if ((n.hardwareConcurrency ?? 8) <= 2 || (n.deviceMemory ?? 8) <= 2 || n.connection?.saveData) lower(1);
}

/** Mide los fotogramas mientras algo se mueve. Si van lentos dos veces, baja un nivel; nunca vuelve a subir. */
let until = 0, last = 0, span = 0, count = 0, late = 0, slow = 0;
export function watchPower(seconds: number) { until = Math.max(until, performance.now() + seconds * 1000); }
export function startWatch() {
  const from = performance.now() + 4500; // al abrir, cualquier equipo va justo: eso no cuenta
  const tick = () => {
    const now = performance.now(), d = now - last; last = now;
    if (now > from && now < until && d < 500 && !document.hidden) { span += d; count++; if (d > 26) late++; }
    // cada tramo: unos 700 ms de movimiento. Si va a menos de 11 por segundo, no hace falta un segundo tramo. Cuenta cuántos fotogramas llegan tarde, no un tirón suelto
    if (span > 700) {
      const bad = late / count > 0.45, mean = span / count; span = count = late = 0;
      if (!bad) slow = Math.max(0, slow - 0.5); else if ((slow += mean > 90 ? 2 : 1) >= 2) { slow = 0; lower(level === 0 && mean < 55 ? 1 : 2); }
    }
  };
  gsap.ticker.add(tick);
  return () => gsap.ticker.remove(tick);
}
