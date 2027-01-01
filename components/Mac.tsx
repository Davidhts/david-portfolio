"use client";
import { useEffect, useRef } from "react";
import type { createImac, Shot } from "@/lib/imac";
import { BASE } from "@/lib/base";
import { onPower } from "@/lib/power";

type Mac = ReturnType<typeof createImac>;

/** El iMac 3D. Se prepara en la escena vecina, sin enseñarse, para que al llegar ya esté listo. */
export function MacView({ screens, shot, screen, on, onFail }: { screens: string[]; shot: Shot; screen: number; on: boolean; onFail: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), mac = useRef<Mac | null>(null), seen = useRef(false);
  const now = useRef({ shot, screen, on }); now.current = { shot, screen, on };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = () => {
    const m = mac.current, n = now.current; if (!m) return;
    if (!n.on) { seen.current = false; return; }
    m.to(n.shot, n.screen, calm() ? "fast" : seen.current ? "move" : "enter"); seen.current = true;
  };
  useEffect(() => {
    let off = false; const c = ref.current!, host = c.parentElement!;
    const fit = () => { const W = host.clientWidth, H = host.clientHeight, T = -c.offsetTop, left = W * 0.31; mac.current?.resize(c.clientWidth, c.clientHeight, left - c.offsetLeft, W - left - 34, T + H / 2); };
    const ro = new ResizeObserver(fit);
    const start = () => import("@/lib/imac").then(({ createImac: make }) => {
      if (off) return;
      mac.current = make(c, screens.map((s) => `${BASE}/media/${s}.webp`), () => { if (!off) { c.dataset.ready = ""; show(); } });
      c.addEventListener("webglcontextlost", () => { if (!off) onFail(); }); // el equipo se ha quedado sin memoria gráfica
      fit(); ro.observe(host);
    }).catch(() => { if (!off) onFail(); });
    const wait = window.setTimeout(start, now.current.on ? 0 : 1400); // en la escena vecina, cuando ya ha terminado su entrada
    const look = (e: PointerEvent) => { if (now.current.on && e.pointerType !== "touch" && !calm()) mac.current?.look(e.clientX / innerWidth - 0.6, e.clientY / innerHeight - 0.5); };
    const bye = (e: Event) => { if (now.current.on) mac.current?.leave((e as CustomEvent).detail); };
    addEventListener("pointermove", look); addEventListener("recoger", bye); const unp = onPower(fit);
    return () => { off = true; clearTimeout(wait); ro.disconnect(); unp(); removeEventListener("pointermove", look); removeEventListener("recoger", bye); mac.current?.dispose(); mac.current = null; };
  }, []);
  useEffect(show, [on, shot, screen]);
  return <canvas ref={ref} className="mac" data-on={on || undefined} aria-hidden />;
}
