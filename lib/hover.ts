import { gsap } from "gsap";

const near = gsap.utils.clamp(-1, 1);

/**
 * Las cartas reaccionan al ratón. La figura no se mueve (la colocan los layouts); se mueven dos capas de dentro:
 * .lift sube y separa, .tilt gira en 3D hacia el cursor. Así el área sensible no baila bajo el ratón.
 */
export function createHover(root: HTMLElement, ctx: () => { list: HTMLElement[]; fan: boolean; off: boolean }) {
  let x = 0, y = 0, over: HTMLElement | null = null, dirty = false, lit: HTMLElement | null = null;

  const rest = (list: HTMLElement[]) => list.forEach((el) => {
    gsap.to(el.querySelector(".lift"), { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.7, ease: "power3.out", overwrite: true });
    gsap.to(el.querySelector(".tilt"), { rotationX: 0, rotationY: 0, duration: 0.8, ease: "power3.out", overwrite: true });
  });
  const light = (el: HTMLElement | null) => {
    if (lit === el) return;
    lit?.removeAttribute("data-over"); el?.setAttribute("data-over", ""); lit = el;
  };

  const tick = () => {
    if (!dirty) return;
    dirty = false;
    const { list, fan, off } = ctx();
    const h = over && !off ? list.indexOf(over) : -1;
    light(h < 0 ? null : over);
    if (h < 0) { rest(list); return; }
    const box = list.map((el) => el.getBoundingClientRect());
    list.forEach((el, i) => {
      const r = box[i], d = i - h, own = i === h, w = el.offsetWidth, k = r.width / w;
      const dx = (x - r.left - r.width / 2) / (r.width / 2), dy = (y - r.top - r.height / 2) / (r.height / 2);
      const tilt = el.querySelector<HTMLElement>(".tilt")!;
      // cuanto más grande la imagen, menos gira: el movimiento de los bordes queda igual de sutil
      const max = fan ? 15 : gsap.utils.clamp(5, 12, 3600 / r.width);
      const far = own ? 1 : fan ? 0.25 : 0.4;
      gsap.to(tilt, {
        rotationY: near(own ? dx : (x - r.left - r.width / 2) / 600) * max * far, rotationX: -near(own ? dy : (y - r.top - r.height / 2) / 400) * max * 0.8 * far,
        transformPerspective: 2.6 * Math.max(w, el.offsetHeight), duration: 0.55, ease: "power3.out", overwrite: true,
      });
      const lift = el.querySelector(".lift");
      if (fan) {
        // portada: la carta se endereza y sube; las vecinas le hacen sitio
        gsap.to(lift, own
          ? { x: 0, y: -0.035 * el.offsetHeight, scale: 1.1, rotation: -Number(gsap.getProperty(el, "rotation")) * 0.8, duration: 0.55, ease: "back.out(1.7)", overwrite: true }
          : { x: (Math.sign(d) * 26 / Math.abs(d)) / k, y: 0, scale: 1, rotation: Math.sign(d) * 2 / Math.abs(d), duration: 0.6, ease: "power3.out", overwrite: true });
      } else gsap.to(lift, { x: 0, y: 0, scale: own ? 1.018 : 1, rotation: 0, duration: 0.6, ease: "power3.out", overwrite: true });
      if (own) gsap.to(el.querySelector(".glare i"), { x: (x - r.left - r.width / 2) / k, y: (y - r.top - r.height / 2) / k, duration: 0.35, ease: "power2.out", overwrite: true });
    });
  };

  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    x = e.clientX; y = e.clientY;
    const el = (e.target as Element).closest<HTMLElement>(".card");
    if (el || over) { over = el; dirty = true; }
  };
  const leave = () => { if (over) { over = null; dirty = true; } };
  root.addEventListener("pointermove", move); root.addEventListener("pointerleave", leave);
  gsap.ticker.add(tick);
  return () => { root.removeEventListener("pointermove", move); root.removeEventListener("pointerleave", leave); gsap.ticker.remove(tick); };
}
