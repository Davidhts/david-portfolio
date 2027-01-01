"use client";
import { useEffect, useRef } from "react";
import type { L, Lang } from "@/content/scenes";
import { BASE } from "@/lib/base";
import { flow } from "@/lib/layouts";

const t = (es: string, en: string): L => ({ es, en });
/** Los nodos del flujo de verdad (Figma Weave, «AI Avatars System»), con sus textos originales. Medidas sobre un lienzo de 680 x 600. */
type Node = { id: string; x: number; y: number; w: number; h: number; n: number; name: L; text?: string[]; img?: string; tube?: boolean; by?: string };
const NODES: Node[] = [
  { id: "ficha", x: 0, y: 24, w: 186, h: 278, n: 1, name: t("Características", "Characteristics"), text: ["Gender: woman", "Age: 30", "Ethnicity / Skin tone: latina", "Hair Style: straight", "Hair Colour: brown", "Clothing Style: casual", "Mood / Emotion: smirk", "Environment / Setting: sitting casually on a yoga mat at home", "Lighting: Normal iphone camera", "Style / Medium: Iphone"] },
  { id: "prompt", x: 34, y: 358, w: 186, h: 232, n: 2, name: t("Prompt de la imagen", "Image prompt"), text: ["portrait of an attractive Latina woman in her 30s with straight brown hair, wearing casual clothing and smirking slightly, upper-body view with her full face in frame and hands naturally out of view, standing casually on a yoga mat at home, normal iPhone camera lighting, iPhone photograph."] },
  { id: "avatar", x: 252, y: 0, w: 148, h: 298, n: 3, name: t("Avatar", "Avatar"), img: "avatar", by: "Higgsfield Soul" },
  { id: "producto", x: 290, y: 362, w: 148, h: 190, n: 4, name: t("Producto", "Product"), img: "producto", tube: true },
  { id: "guion", x: 466, y: 46, w: 148, h: 210, n: 6, name: t("Guion del vídeo", "Video script"), text: ["Generate a short, natural UGC-style video based on the provided reference image.", "She says: “Okay, I need to tell you something kinda weird… I’m not real like… I’m literally AI.”"] },
  { id: "junto", x: 500, y: 296, w: 148, h: 298, n: 5, name: t("Avatar con producto", "Avatar + product"), img: "avatar-producto", by: "Nano Banana Pro" },
];
/** de, a, color del cable y en qué momento se conecta (segundos). Lado: d = derecha, a = abajo, i = izquierda, r = arriba */
type Edge = [string, string, "texto" | "imagen", number, string, string, number?, number?];
const EDGES: Edge[] = [
  ["ficha", "prompt", "texto", 0.75, "a", "r"], ["prompt", "avatar", "texto", 1.25, "d", "i", 0.2, 0.3], ["avatar", "junto", "imagen", 1.95, "d", "i", 0.3, 0.16],
  ["producto", "junto", "imagen", 1.95, "d", "i", 0.35, 0.3], ["guion", "video", "texto", 2.75, "d", "i", 0.22, 0.34], ["junto", "video", "imagen", 2.75, "d", "i", 0.2, 0.52],
];
const SHOW: Record<string, number> = { ficha: 0.25, prompt: 1, avatar: 1.55, producto: 1.55, junto: 2.3, guion: 2.15 };
const LAG = 0.25; // deja que se vayan los anuncios
type P = { x: number; y: number };

/** Cómo se crea un vídeo: nodos conectados que se encienden en orden hasta el vídeo terminado. Se pueden arrastrar y los cables los siguen. */
export function Flow({ on, here, lang, ratio }: { on: boolean; here: boolean; lang: Lang; ratio: number }) {
  const root = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), api = useRef({ draw: () => {}, home: () => {} });

  useEffect(() => {
    const el = root.current!, host = el.parentElement!, els = new Map(Array.from(el.querySelectorAll<HTMLElement>(".node"), (n) => [n.dataset.id!, n]));
    const paths = Array.from(svg.current!.querySelectorAll<SVGGElement>("g"));
    const move = new Map<string, P>(NODES.map((n) => [n.id, { x: 0, y: 0 }]));
    let k = 1, lim4 = [0, 0, 0, 0], end = { x: 681, top: 0, h: 500 };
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
      const W = host.clientWidth, H = host.clientHeight, f = flow({ W, H }, ratio); k = f.k;
      el.style.left = `${W / 2 + f.x}px`; el.style.top = `${H / 2 + f.y}px`; el.style.fontSize = `${k * 10}px`;
      end = { x: 681, top: 300 - f.h / k / 2, h: f.h / k };
      const tag = el.querySelector<HTMLElement>(".made")!; tag.style.left = `${(end.x + 14) * k}px`; tag.style.top = `${(end.top + 14) * k}px`;
      lim4 = [(24 - W / 2 - f.x) / k, 680, (8 - H / 2 - f.y) / k, (H / 2 - 4 - f.y) / k]; // hasta dónde se puede arrastrar: toda la pantalla a la izquierda, también por encima del texto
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
      m.x = lim(held.m.x + (e.clientX - held.x) / k, lim4[0] - n.x, lim4[1] - n.w - n.x); m.y = lim(held.m.y + (e.clientY - held.y) / k, lim4[2] - n.y, lim4[3] - n.h - n.y);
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
  }, [ratio]);

  useEffect(() => { if (on) return; const w = window.setTimeout(() => api.current.home(), 500); return () => clearTimeout(w); }, [on]);

  // se dibuja cuando ya se está en el proyecto y todo se ha parado
  useEffect(() => { const el = root.current!; if (!here) { delete el.dataset.warm; return; } const w = window.setTimeout(() => { el.dataset.warm = ""; }, 1900); return () => clearTimeout(w); }, [here]);

  return (
    <div ref={root} className="flow" data-on={on || undefined} aria-hidden={!on}>
      <svg ref={svg} viewBox="0 0 680 600" aria-hidden>
        {EDGES.map(([a, b, kind, at]) => <g key={a + b} className={kind} style={{ "--at": `${at + LAG}s` } as React.CSSProperties}><path pathLength={1} className="wire" /><path pathLength={1} className="pulse" /><circle r={4.2} /><circle r={4.2} className="end" /></g>)}
      </svg>
      {NODES.map((n) => (
        <div key={n.id} data-id={n.id} className="node" style={{ left: `${n.x / 10}em`, top: `${n.y / 10}em`, width: `${n.w / 10}em`, height: `${n.h / 10}em`, "--at": `${SHOW[n.id] + LAG}s` } as React.CSSProperties}>
          <div className="shell">
            <h3><i>{n.n}</i>{n.name[lang]}</h3>
            {n.text && <div className="lines" lang="en">{n.text.map((q, i) => { const [a, b] = q.split(/(?<=^[^:.]{3,24}:) /); return <p key={q} style={{ "--l": i } as React.CSSProperties}>{b && n.id === "ficha" ? <><span>{a}</span> {b}</> : q}</p>; })}</div>}
            {n.img && <div className={`shot ${n.tube ? "tube" : ""}`}><img src={`${BASE}/media/n/${n.img}.webp`} alt="" draggable={false} decoding="async" />{n.by && <em>{n.by}</em>}</div>}
          </div>
        </div>
      ))}
      <p className="made"><i>7</i>{t("Vídeo", "Video")[lang]}<em>Veo 3.1</em></p>
    </div>
  );
}
