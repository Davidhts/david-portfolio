"use client";
import { useEffect, useRef } from "react";
import { STOPS } from "@/lib/paradas";
import type { createMapa } from "@/lib/mapa";
import type { Lang } from "@/content/scenes";
import { BASE } from "@/lib/base";
import { TEXT } from "@/lib/layouts";
import { onPower } from "@/lib/power";

type Map = ReturnType<typeof createMapa>;

/** El mapa 3D del viaje, detrás de las cartas. Se prepara antes de llegar. pin = dónde cae la parada en el hueco que deja el texto (0 a 1). */
export function MapView({ stop, pin, turn, on, lang }: { stop: number; pin: [number, number]; turn: number; on: boolean; lang: Lang }) {
  const box = useRef<HTMLDivElement>(null), ref = useRef<HTMLCanvasElement>(null), map = useRef<Map | null>(null), seen = useRef(false);
  const now = useRef({ stop, pin, turn, on }); now.current = { stop, pin, turn, on };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = (how?: "fast") => {
    const m = map.current, n = now.current, b = box.current; if (!m || !b) return;
    if (!n.on) { seen.current = false; return; }
    const host = b.parentElement!, W = host.clientWidth, H = host.clientHeight, left = W * TEXT;
    m.to(n.stop, -b.offsetLeft + left + n.pin[0] * (W - left - 34), -b.offsetTop + n.pin[1] * H, n.turn, how ?? (calm() ? "fast" : seen.current ? "move" : "enter")); seen.current = true;
  };
  useEffect(() => {
    let off = false; const c = ref.current!, b = box.current!, tags = Array.from(b.querySelectorAll<HTMLElement>(".stop"));
    const fit = () => { map.current?.resize(b.clientWidth, b.clientHeight); if (seen.current) show("fast"); };
    const ro = new ResizeObserver(fit);
    const fail = () => { if (!off) delete b.dataset.ready; }; // sin 3D quedan las fotos sobre el fondo liso
    const start = () => import("@/lib/mapa").then(({ createMapa: make }) => {
      if (off) return;
      map.current = make(c, `${BASE}/media/mapa.bin`, (i, x, y, k) => { const t = tags[i]; t.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; t.style.opacity = String(k); }, () => { if (!off) { b.dataset.ready = ""; show(); } });
      fit(); ro.observe(b);
    }).catch(fail);
    c.addEventListener("webglcontextlost", fail);
    const wait = window.setTimeout(start, now.current.on ? 0 : 1400);
    const look = (e: PointerEvent) => { if (now.current.on && e.pointerType !== "touch" && !calm()) map.current?.look(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); };
    addEventListener("pointermove", look); const unp = onPower(fit);
    return () => { off = true; clearTimeout(wait); ro.disconnect(); unp(); removeEventListener("pointermove", look); map.current?.dispose(); map.current = null; };
  }, []);
  useEffect(() => show(), [on, stop, pin, turn]);
  return (
    <div ref={box} className="map" data-on={on || undefined} aria-hidden>
      <canvas ref={ref} />
      {STOPS.map((s, i) => <div key={i} className="stop" data-here={i === stop || undefined}><i /><b>{s.name[lang]}</b></div>)}
    </div>
  );
}
