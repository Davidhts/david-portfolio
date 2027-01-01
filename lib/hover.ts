import { gsap } from "gsap";
import { poseOf, soften } from "./mover";
import { power, watchPower } from "./power";

const near = gsap.utils.clamp(-1, 1);

/**
 * Las cartas siguen al ratón en cuanto entra en su zona, y más la que tiene debajo. La figura no se mueve (la colocan los layouts); se mueven dos capas de dentro:
 * .lift sube y separa, .tilt gira en 3D hacia el cursor. Así el área sensible no baila bajo el ratón.
 */
export function createHover(root: HTMLElement, ctx: () => { list: HTMLElement[]; fan: boolean; album: boolean; off: boolean }) {
  let x = 0, y = 0, over: HTMLElement | null = null, inZone = false, awake = false, busy = false, was = false, dirty = false, last = -2, lit: HTMLElement | null = null;

  const rest = (list: HTMLElement[]) => list.forEach((el) => {
    soften(el, "lift", { x: 0, y: 0, scale: 1, rotation: 0 }, { duration: 0.7, ease: "power3.out" });
    soften(el, "tilt", { rx: 0, ry: 0 }, { duration: 0.8, ease: "power3.out" });
  });
  const light = (el: HTMLElement | null) => {
    if (lit === el) return;
    lit?.removeAttribute("data-over"); el?.setAttribute("data-over", ""); lit = el;
  };

  const tick = () => {
    const { list, fan, album, off } = ctx();
    if (was && !off && inZone) look(document.elementFromPoint(x, y)); // al acabar una transición, las cartas nuevas ya miran al ratón
    was = off;
    if (!dirty) return;
    dirty = false;
    const h = over && !off ? list.indexOf(over) : -1;
    light(h < 0 ? null : over);
    if (off || (h < 0 && (fan || !inZone))) { if (awake) rest(list); awake = false; last = -2; return; }
    awake = true; watchPower(0.3);
    const box = list.map((el) => el.getBoundingClientRect());
    const L = power(), sings = !!list[0]?.parentElement?.querySelector(".sound[data-on]"); // con sonido, que el movimiento no moleste
    list.forEach((el, i) => {
      const pose = poseOf(el);
      if (!pose || !pose.autoAlpha) return;
      const r = box[i], d = i - h, own = i === h, w = parseFloat(el.style.width), tall = parseFloat(el.style.height), k = r.width / w;
      const dx = (x - r.left - r.width / 2) / (r.width / 2), dy = (y - r.top - r.height / 2) / (r.height / 2);
      // cuanto más grande la imagen, menos gira: el movimiento de los bordes queda igual de sutil
      const max = (fan ? 15 : gsap.utils.clamp(8, 17, 5600 / r.width)) * (sings ? 0.28 : 1);
      const far = own ? 1 : fan ? 0.25 : h < 0 ? 0.6 : 0.45;
      if (L < 2 && (own || fan || !L)) soften(el, "tilt", {
        ry: own && busy ? 0 : near(own ? dx : (x - r.left - r.width / 2) / 600) * max * far, rx: own && busy ? 0 : -near(own ? dy : (y - r.top - r.height / 2) / 400) * max * 0.8 * far, far: 2.6 * Math.max(w, tall),
      }, { duration: sings ? 1.1 : 0.55, ease: "power3.out" });
      if (fan) {
        // portada: la carta se endereza y sube; las vecinas le hacen sitio. Basta con hacerlo al cambiar de carta
        if (h !== last) soften(el, "lift", own ? { x: 0, y: -0.035 * tall, scale: 1.1, rotation: -pose.rotation * 0.8 } : { x: (Math.sign(d) * 26 / Math.abs(d)) / k, y: 0, scale: 1, rotation: Math.sign(d) * 2 / Math.abs(d) },
          own ? { duration: 0.55, ease: "back.out(1.7)" } : { duration: 0.6, ease: "power3.out" });
      } else if (h !== last) soften(el, "lift", { x: 0, y: 0, scale: own ? (album ? 1.14 : 1.025) : 1, rotation: 0 }, { duration: 0.6, ease: "power3.out" });
    });
    last = h;
  };

  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    x = e.clientX; y = e.clientY;
    look(e.target as Element);
  };
  // la zona de los textos no cuenta: ahí las cartas descansan
  const look = (t: Element | null) => {
    const r = root.getBoundingClientRect();
    busy = !!t?.closest(".sound"); // sobre los mandos del vídeo la carta se queda quieta
    over = t?.closest<HTMLElement>(".card") ?? null;
    inZone = !!over || (!!t && root.contains(t) && !t.closest(".text") && x > r.left + r.width * 0.31);
    root.toggleAttribute("data-near", inZone);
    if (inZone || awake) dirty = true;
  };
  const leave = () => { over = null; inZone = false; dirty = true; root.removeAttribute("data-near"); };
  root.addEventListener("pointermove", move); root.addEventListener("pointerleave", leave);
  gsap.ticker.add(tick);
  return () => { root.removeEventListener("pointermove", move); root.removeEventListener("pointerleave", leave); gsap.ticker.remove(tick); };
}
