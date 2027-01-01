"use client";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/content/scenes";
import { BASE } from "@/lib/base";
import { ten } from "@/lib/grafos";
import { board } from "@/lib/layouts";
import { onPower, power } from "@/lib/power";

const TW = 104, TH = 150, GX = 13, GY = 14, Y0 = 18, PX = 572, BX = 622, BW = 338, PY = 378; // medidas sobre un lienzo de 960 x 600
const mid = (i: number) => ({ x: (i % 5) * (TW + GX) + TW / 2, y: Y0 + Math.floor(i / 5) * (TH + GY) + TH });

/** Diez avatares listos para usar: al elegir uno se ve su prompt y, si tiene vídeo, empieza a hablar. Solo va pasando de uno a otro hasta que alguien elige. */
export function Ten({ on, here, lang }: { on: boolean; here: boolean; lang: Lang }) {
  const root = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null), hand = useRef(false);
  const [at, setAt] = useState(0), [talk, setTalk] = useState(false);

  useEffect(() => {
    const el = root.current!, host = el.parentElement!;
    const fit = () => { const W = host.clientWidth, H = host.clientHeight, f = board({ W, H }, 960); el.style.left = `${W / 2 + f.x}px`; el.style.top = `${H / 2 + f.y}px`; el.style.fontSize = `${f.k * 10}px`; };
    const ro = new ResizeObserver(fit); ro.observe(host); fit(); return () => ro.disconnect();
  }, []);
  useEffect(() => { const el = root.current!; if (!here) { delete el.dataset.warm; return; } const w = window.setTimeout(() => { el.dataset.warm = ""; }, 1900); return () => clearTimeout(w); }, [here]);
  useEffect(() => { if (on) return; const w = window.setTimeout(() => { setAt(0); hand.current = false; }, 500); return () => clearTimeout(w); }, [on]);
  // pasa solo al siguiente mientras nadie toque nada
  useEffect(() => { if (!on) return; const w = window.setTimeout(() => { if (!hand.current) setAt((i) => (i + 1) % ten.length); }, at ? 3600 : 4800); return () => clearTimeout(w); }, [on, at]);
  // el avatar elegido empieza a hablar un momento después
  useEffect(() => {
    const v = video.current!, q = ten[at]; setTalk(false); v.pause(); if (!on || !q.talk) return;
    const show = () => setTalk(true), stop = () => { v.pause(); setTalk(false); };
    const w = window.setTimeout(() => { if (power() === 2) return; const src = `${BASE}/media/v/${q.talk}.mp4`; if (!v.src.endsWith(src)) v.src = src; v.addEventListener("playing", show, { once: true }); v.play().catch(() => {}); }, at ? 750 : 1700);
    const off = onPower(() => { if (power() === 2) stop(); });
    return () => { clearTimeout(w); v.removeEventListener("playing", show); off(); };
  }, [on, at]);

  // las caras se dejan listas y el primer vídeo abierto en el paso anterior
  useEffect(() => {
    if (!here || on || power()) return; root.current!.querySelectorAll("img").forEach((m) => m.decode().catch(() => {}));
    const w = window.setTimeout(() => { const v = video.current!; if (v.src) return; v.src = `${BASE}/media/v/${ten[0].talk}.mp4`; v.play().then(() => { if (!v.dataset.in) v.pause(); }).catch(() => {}); }, 3000); return () => clearTimeout(w);
  }, [here, on]);

  const pick = (i: number) => { hand.current = true; setAt(i); };
  const a = mid(at), px = Math.min(PX - 40, Math.max(40, a.x)), c1 = `M${a.x} ${a.y}C${a.x} ${a.y + (PY - a.y) * 0.6} ${px} ${PY - (PY - a.y) * 0.6} ${px} ${PY}`, c2 = `M${PX} 480C${PX + 32} 480 ${BX - 32} 400 ${BX} 400`;
  return (
    <div ref={root} className="flow ten" data-on={on || undefined} aria-hidden={!on} style={{ width: "96em" }}>
      <svg viewBox="0 0 960 600" aria-hidden>
        {[[c1, "imagen", 0.9, a.x, a.y, px, PY], [c2, "texto", 1.3, PX, 480, BX, 400]].map(([d, kind, t0, x, y, u, v]) => <g key={String(kind) + at} className={String(kind)} style={{ "--at": `${at ? Number(t0) - 0.9 : t0}s` } as React.CSSProperties}><path pathLength={1} className="wire" d={String(d)} /><path pathLength={1} className="pulse" d={String(d)} /><circle r={4.2} cx={x} cy={y} /><circle r={4.2} className="end" cx={u} cy={v} /></g>)}
      </svg>
      {ten.map((q, i) => (
        <button key={q.img} tabIndex={on ? 0 : -1} className="face" aria-pressed={i === at} aria-label={`Avatar ${i + 1}`} onClick={() => pick(i)} onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}
          style={{ left: `${((i % 5) * (TW + GX)) / 10}em`, top: `${(Y0 + Math.floor(i / 5) * (TH + GY)) / 10}em`, width: `${TW / 10}em`, height: `${TH / 10}em`, "--at": `${0.15 + i * 0.05}s` } as React.CSSProperties}>
          <span><img src={`${BASE}/media/n/${q.img}.webp`} alt="" draggable={false} decoding="async" /></span>
        </button>
      ))}
      <div className="node" style={{ left: 0, top: `${PY / 10}em`, width: `${PX / 10}em`, height: "20.2em", "--at": "1.1s" } as React.CSSProperties}>
        <div className="shell"><h3><i>{at + 1}</i>{lang === "es" ? "Su prompt" : "Its prompt"}</h3><div className="lines" lang="en"><p key={at}>{ten[at].text}</p></div></div>
      </div>
      <div className="node big" style={{ left: `${BX / 10}em`, top: "5.4em", width: `${BW / 10}em`, height: "49em", "--at": "1.5s" } as React.CSSProperties}>
        <div className="shell"><div className="shot">
          {ten.map((q, i) => <img key={q.img} src={`${BASE}/media/n/${q.img}.webp`} alt="" draggable={false} decoding="async" data-in={i === at || undefined} />)}
          <video ref={video} muted loop playsInline preload="none" data-in={talk || undefined} />
        </div></div>
      </div>
    </div>
  );
}
