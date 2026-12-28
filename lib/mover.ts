import { gsap } from "gsap";
import type { Pose } from "./layouts";

/**
 * Mueve cartas sin preguntarle nada al navegador. GSAP anima un objeto y aquí se escribe el resultado:
 * si GSAP anima el elemento, antes lee sus estilos carta a carta, y en un equipo lento eso para la web un momento.
 */
const now = new WeakMap<HTMLElement, Pose>();
export const poseOf = (el: HTMLElement) => now.get(el);

function write(el: HTMLElement, p: Pose) {
  const s = el.style, a = String(Math.round(p.autoAlpha * 1000) / 1000), v = p.autoAlpha < 0.004 ? "hidden" : "inherit", z = String(Math.round(p.zIndex));
  s.transform = `translate(-50%,-50%) translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,${p.z.toFixed(1)}px) rotate(${p.rotation.toFixed(3)}deg) rotateY(${p.rotationY.toFixed(3)}deg) scale(${p.scale.toFixed(4)})`;
  if (s.opacity !== a) s.opacity = a;
  if (s.visibility !== v) s.visibility = v;
  if (s.zIndex !== z) s.zIndex = z;
}
export function stop(el: HTMLElement) { const p = now.get(el); if (p) gsap.killTweensOf(p); }
export function put(el: HTMLElement, p: Pose) { stop(el); const q = { ...p }; now.set(el, q); write(el, q); return q; }
export function glide(el: HTMLElement, to: Partial<Pose>, how: gsap.TweenVars) {
  const p = now.get(el); if (!p) return;
  return gsap.to(p, { ...to, ...how, onUpdate: () => write(el, p) });
}

/** Lo mismo para las dos capas de dentro, que siguen al ratón. */
type Soft = { x: number; y: number; scale: number; rotation: number; rx: number; ry: number; far: number };
const inner = new WeakMap<HTMLElement, { lift: HTMLElement; tilt: HTMLElement; l: Soft; t: Soft }>();
const zero = (): Soft => ({ x: 0, y: 0, scale: 1, rotation: 0, rx: 0, ry: 0, far: 1500 });
function layers(el: HTMLElement) {
  let k = inner.get(el);
  if (!k) { k = { lift: el.querySelector(".lift")!, tilt: el.querySelector(".tilt")!, l: zero(), t: zero() }; inner.set(el, k); }
  return k;
}
export function soften(el: HTMLElement, part: "lift" | "tilt", to: Partial<Soft>, how: gsap.TweenVars) {
  const k = layers(el), o = part === "lift" ? k.l : k.t, node = k[part];
  if (part === "tilt" && to.far) o.far = to.far;
  gsap.to(o, { ...to, ...how, overwrite: true, onUpdate: () => {
    node.style.transform = part === "tilt" ? `perspective(${o.far}px) rotateY(${o.ry.toFixed(3)}deg) rotateX(${o.rx.toFixed(3)}deg)`
      : `translate3d(${o.x.toFixed(2)}px,${o.y.toFixed(2)}px,0) rotate(${o.rotation.toFixed(3)}deg) scale(${o.scale.toFixed(4)})`;
  } });
}
