"use client";
import { useEffect, useRef } from "react";
import type { AppStep, createApp } from "@/lib/app3d";
import { ui, type Lang } from "@/content/scenes";
import { BASE } from "@/lib/base";
import { onPower } from "@/lib/power";
import { Sound } from "./Sound";

type App = ReturnType<typeof createApp>;
const ORDER: AppStep[] = ["coaches", "cerebro", "ask", "llamada", "comunidad", "panel", "ediciones"];

/** Los móviles y el ordenador 3D de Yobody, y la llamada de JJ. Se preparan en la escena vecina para que al llegar ya estén listos. */
export function AppView({ step, on, lang, onFail }: { step: AppStep; on: boolean; lang: Lang; onFail: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), pin = useRef<HTMLDivElement>(null), audio = useRef<HTMLAudioElement>(null), app = useRef<App | null>(null), seen = useRef(""), cw = useRef(0);
  const now = useRef({ step, on }); now.current = { step, on };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const words = (l: Lang) => ({ call: ui.calling[l], live: ui.live[l] });
  const show = () => {
    const m = app.current, n = now.current; if (!m) return;
    if (!n.on) { if (seen.current) m.off(); seen.current = ""; return; }
    if (seen.current === n.step) return;
    m.to(n.step, calm() ? "fast" : seen.current ? "move" : "enter", ORDER.indexOf(n.step) >= ORDER.indexOf(seen.current as AppStep) ? 1 : -1); seen.current = n.step;
  };
  useEffect(() => {
    let off = false; const c = ref.current!, host = c.parentElement!;
    const fit = () => { const W = host.clientWidth, H = host.clientHeight, left = W * 0.315; app.current?.resize(c.clientWidth, c.clientHeight, left - c.offsetLeft, W - left - 30, H / 2 - c.offsetTop, H); };
    const put = (x: number, y: number, w: number) => { const p = pin.current!; p.style.transform = `translate(${(x + c.offsetLeft).toFixed(1)}px, ${(y + c.offsetTop).toFixed(1)}px)`; if (Math.abs(w - cw.current) > 2) { cw.current = w; p.style.setProperty("--cw", `${Math.round(w)}px`); } };
    const ro = new ResizeObserver(fit);
    const start = () => import("@/lib/app3d").then(({ createApp: make }) => {
      if (off) return;
      app.current = make(c, BASE, getComputedStyle(document.body).fontFamily, words(document.documentElement.lang as Lang), () => { if (!off) { c.dataset.ready = ""; show(); } }, put);
      c.addEventListener("webglcontextlost", () => { if (!off) onFail(); });
      fit(); ro.observe(host);
    }).catch(() => { if (!off) onFail(); });
    const wait = window.setTimeout(start, now.current.on ? 0 : 1600);
    const look = (e: PointerEvent) => { if (now.current.on && e.pointerType !== "touch" && !calm()) app.current?.look(e.clientX / innerWidth - 0.6, e.clientY / innerHeight - 0.5); };
    const bye = () => { if (now.current.on) app.current?.leave(); };
    addEventListener("pointermove", look); addEventListener("recoger", bye); const unp = onPower(fit);
    const a = audio.current!, talk = () => app.current?.call(a), hush = () => app.current?.call(null);
    a.addEventListener("playing", talk); a.addEventListener("pause", hush); a.addEventListener("ended", hush);
    return () => { off = true; clearTimeout(wait); ro.disconnect(); unp(); removeEventListener("pointermove", look); removeEventListener("recoger", bye); a.pause(); app.current?.dispose(); app.current = null; };
  }, []);
  useEffect(show, [on, step]);
  useEffect(() => { app.current?.words(words(lang)); }, [lang]);
  const ring = on && step === "llamada";
  return (<>
    <canvas ref={ref} className="mac app3d" data-on={on || undefined} data-cerca={step === "ask" || undefined} aria-hidden />
    <div ref={pin} className="llamada" data-on={ring || undefined} inert={!ring}>
      <audio ref={audio} src={`${BASE}/media/a/llamada.m4a`} preload={on ? "auto" : "none"} muted />
      <Sound lang={lang} active={ring} call />
    </div>
  </>);
}
