"use client";
import { useEffect, useRef } from "react";
import type { Lang } from "@/content/scenes";
import { BASE } from "@/lib/base";
import { graphs } from "@/lib/grafos";
import { board, flow } from "@/lib/layouts";
import { onPower, power, watchPower } from "@/lib/power";

const LAG = 0.25; // deja que se vayan los anuncios
type P = { x: number; y: number };

/** Cómo se crea un vídeo: nodos conectados que se encienden en orden hasta el vídeo terminado. Se pueden arrastrar y los cables los siguen. */
export function Flow({ id, on, here, lang, ratio }: { id: keyof typeof graphs; on: boolean; here: boolean; lang: Lang; ratio: number }) {
  const { w: wide, nodes: NODES, edges: EDGES, end: last } = graphs[id];
  const root = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), api = useRef({ draw: () => {}, home: () => {} });

  useEffect(() => {
    const el = root.current!, host = el.parentElement!, els = new Map(Array.from(el.querySelectorAll<HTMLElement>(".node"), (n) => [n.dataset.id!, n]));
    const paths = Array.from(svg.current!.querySelectorAll<SVGGElement>("g"));
    const move = new Map<string, P>(NODES.map((n) => [n.id, { x: 0, y: 0 }]));
    let k = 1, end = { x: 612, top: 0, h: 500 };
    const port = (id: string, side: string, f = 0.5): P => {
      if (id === "video") return { x: end.x, y: end.top + end.h * f };
      const n = NODES.find((q) => q.id === id)!, m = move.get(id)!, x = n.x + m.x, y = n.y + m.y;
      return side === "d" ? { x: x + n.w, y: y + n.h * f } : side === "i" ? { x, y: y + n.h * f } : { x: x + n.w / 2, y: side === "a" ? y + n.h : y };
    };
    const draw = (only?: string) => EDGES.forEach(([from, to, , , s, e, f, g], i) => {
      if (only && from !== only && to !== only) return;
      const a = port(from, s, f), b = port(to, e, g), up = s === "a", d = up ? Math.max(24, Math.abs(b.y - a.y) * 0.5) : Math.max(26, Math.abs(b.x - a.x) * 0.55);
      const c = up ? `M${a.x} ${a.y}C${a.x} ${a.y + d} ${b.x} ${b.y - d} ${b.x} ${b.y}` : `M${a.x} ${a.y}C${a.x + d} ${a.y} ${b.x - d} ${b.y} ${b.x} ${b.y}`;
      paths[i].querySelectorAll("path").forEach((q) => q.setAttribute("d", c));
      const [p, q] = paths[i].querySelectorAll("circle"); p.setAttribute("cx", String(a.x)); p.setAttribute("cy", String(a.y)); q.setAttribute("cx", String(b.x)); q.setAttribute("cy", String(b.y));
    });
    const place = (id: string) => { const m = move.get(id)!; els.get(id)!.style.translate = `${m.x * k}px ${m.y * k}px`; };
    const fit = () => {
      const W = host.clientWidth, H = host.clientHeight, f = last ? flow({ W, H }, ratio) : board({ W, H }, wide); k = f.k;
      el.style.left = `${W / 2 + f.x}px`; el.style.top = `${H / 2 + f.y}px`; el.style.fontSize = `${k * 10}px`;
      const tag = el.querySelector<HTMLElement>(".made");
      if (tag) { end = { x: 613, top: 300 - f.h / k / 2, h: f.h / k }; tag.style.left = `${(end.x + 14) * k}px`; tag.style.top = `${(end.top + 14) * k}px`; }
      draw(); NODES.forEach((n) => place(n.id));
    };
    api.current.draw = draw; api.current.home = () => { move.forEach((m, id) => { m.x = m.y = 0; place(id); }); draw(); };
    const ro = new ResizeObserver(fit); ro.observe(host); fit();

    // arrastrar un nodo: los cables lo siguen
    let held: { id: string; x: number; y: number; m: P } | null = null;
    const down = (e: PointerEvent) => {
      const n = (e.target as Element).closest<HTMLElement>(".node"); if (!n || e.button || e.pointerType === "touch") return;
      const id = n.dataset.id!; held = { id, x: e.clientX, y: e.clientY, m: { ...move.get(id)! } }; n.setPointerCapture(e.pointerId); n.dataset.held = "";
    };
    const drag = (e: PointerEvent) => {
      if (!held) return;
      const n = NODES.find((q) => q.id === held!.id)!, m = move.get(held.id)!, lim = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
      m.x = lim(held.m.x + (e.clientX - held.x) / k, -20 - n.x, (last ? 600 : wide) - n.w - n.x); m.y = lim(held.m.y + (e.clientY - held.y) / k, -n.y, 600 - n.h - n.y);
      place(held.id); draw(held.id);
    };
    const drop = () => { if (held) delete els.get(held.id)!.dataset.held; held = null; };
    // con el ratón sobre un nodo se iluminan sus cables
    const over = (e: PointerEvent) => {
      if (held) return; const id = (e.target as Element).closest<HTMLElement>(".node")?.dataset.id;
      paths.forEach((g, i) => { const hot = !!id && (EDGES[i][0] === id || EDGES[i][1] === id); if (hot) g.dataset.hot = ""; else delete g.dataset.hot; });
    };
    const out = () => paths.forEach((g) => delete g.dataset.hot);
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", drag); el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop); el.addEventListener("pointerover", over); el.addEventListener("pointerleave", out);
    return () => ro.disconnect();
  }, [ratio, wide, last, NODES, EDGES]);

  useEffect(() => { if (on) return; const w = window.setTimeout(() => api.current.home(), 500); return () => clearTimeout(w); }, [on]);

  // se dibuja cuando ya se está en el proyecto y todo se ha parado
  useEffect(() => { const el = root.current!; if (!here) { delete el.dataset.warm; return; } const w = window.setTimeout(() => { el.dataset.warm = ""; }, 1900); return () => clearTimeout(w); }, [here]);

  // las versiones en movimiento arrancan cuando ya se han descubierto, de una en una; en un equipo lento se queda la imagen
  useEffect(() => {
    const vids = Array.from(root.current!.querySelectorAll("video")); if (!vids.length) return;
    if (here) vids.forEach((v) => { if (v.preload === "none") { v.preload = "auto"; } });
    if (!on) {
      vids.forEach((v) => v.pause()); if (!here || power()) return;
      // abrir un vídeo cuesta un pequeño parón: se abren de uno en uno en el paso anterior, con la página quieta
      const ws = vids.map((v, i) => window.setTimeout(() => { if (!v.currentTime) v.play().then(() => { if (!root.current?.dataset.on) v.pause(); }).catch(() => {}); }, 2300 + i * 260)); return () => ws.forEach(clearTimeout);
    }
    const go = () => vids.forEach((v, i) => { if (power() < 2 || i === vids.length - 1) v.play().catch(() => {}); else v.pause(); });
    const ws = vids.map((v, i) => window.setTimeout(() => { if (power() < 2) v.play().catch(() => {}); }, (Number(v.dataset.at) + 0.9) * 1000 + i * 60)), off = onPower(go);
    watchPower(5); return () => { ws.forEach(clearTimeout); off(); };
  }, [on, here]);

  return (
    <div ref={root} className={`flow g-${id}`} data-on={on ? "1" : undefined} aria-hidden={!on} style={{ width: `${wide / 10}em` }}>
      <svg ref={svg} viewBox={`0 0 ${wide} 600`} aria-hidden>
        {EDGES.map(([a, b, kind, at]) => <g key={a + b} className={kind} style={{ "--at": `${at + LAG}s` } as React.CSSProperties}><path pathLength={1} className="wire" /><path pathLength={1} className="pulse" /><circle r={4.2} /><circle r={4.2} className="end" /></g>)}
      </svg>
      {NODES.map((n) => (
        <div key={n.id} data-id={n.id} className="node" style={{ left: `${n.x / 10}em`, top: `${n.y / 10}em`, width: `${n.w / 10}em`, height: `${n.h / 10}em`, "--at": `${n.at + LAG}s` } as React.CSSProperties}>
          <div className="shell">
            <h3>{n.n && <i>{n.n}</i>}{n.name[lang]}</h3>
            {n.text && <div className="lines" lang="en">{n.text.map((q, i) => { const [a, b] = q.split(/(?<=^[^:.]{3,24}:) /); return <p key={q} style={{ "--l": i } as React.CSSProperties}>{b && n.id === "ficha" ? <><span>{a}</span> {b}</> : q}</p>; })}</div>}
            {n.vid && <div className="shot"><video src={`${BASE}/media/v/${n.vid}.mp4`} poster={`${BASE}/media/v/${n.vid}.webp`} data-at={n.at} muted loop playsInline preload="none" style={{ objectPosition: n.pos }} /></div>}
            {n.img && <div className={`shot ${n.tube ? "tube" : ""}`}><img src={`${BASE}/media/n/${n.img}.webp`} alt="" draggable={false} decoding="async" style={{ objectPosition: n.pos }} />{n.by && <em>{n.by}</em>}</div>}
          </div>
        </div>
      ))}
      {last && <p className="made"><i>7</i>{lang === "es" ? "Vídeo" : "Video"}<em>Veo 3.1</em></p>}
    </div>
  );
}
