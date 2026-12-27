"use client";
import { BASE } from "@/lib/base";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { scenes, ui, type Lang } from "@/content/scenes";
import { lens, marks, ticks, yearMarks } from "@/lib/timeline";

const WIDE = 1.28; // la regla es más ancha que la pantalla y se desliza con el recorrido
const RADIUS = 170;

export function Timeline({ lang, active, onGo }: { lang: Lang; active: number; onGo: (i: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const st = useRef({ amount: 0, cursor: 0, off: 0, pos: marks[active].at, intro: 0, hover: -1, inside: false });
  const draw = useRef<() => void>(() => {});
  const aim = useRef<() => void>(() => {});

  useEffect(() => {
    const el = root.current!;
    const q = <T extends Element>(s: string) => Array.from(el.querySelectorAll<T>(s));
    const tk = q<HTMLElement>("[data-tick]"), yr = q<HTMLElement>("[data-year]"), mk = q<HTMLElement>("[data-mark]");
    const ring = el.querySelector<HTMLElement>("[data-ring]")!;
    const s = st.current;
    let W = el.clientWidth;
    const track = () => W * WIDE;

    draw.current = () => {
      const T = track(), cur = s.cursor + s.off;
      const place = (at: number) => { const x = at * T; const l = lens(x, cur, RADIUS, s.amount); return { x: x + l.dx - s.off, mag: l.mag }; };
      tk.forEach((n, i) => {
        const p = place(ticks[i].at), grow = gsap.utils.clamp(0, 1, s.intro * 1.6 - ticks[i].at * 0.6);
        n.style.transform = `translate3d(${p.x}px,0,0) scaleY(${(1 + p.mag * 1.25) * grow})`;
        n.style.opacity = String((ticks[i].major ? 0.75 : 0.3) + p.mag * 0.5);
      });
      yr.forEach((n, i) => {
        const p = place(yearMarks[i].at);
        n.style.transform = `translate3d(${p.x}px,0,0)`;
        n.style.opacity = String(gsap.utils.clamp(0, 1, (s.intro - 0.55) * 4.6 - yearMarks[i].at));
      });
      let best = -1, bd = 34;
      mk.forEach((n, k) => {
        const i = +n.dataset.mark!, p = place(marks[i].at), d = Math.abs(p.x - s.cursor);
        if (s.inside && d < bd) { bd = d; best = k; }
        n.style.transform = `translate3d(${p.x}px,0,0) scale(${(1 + p.mag * 0.7) * gsap.utils.clamp(0, 1, (s.intro - 0.5) * 3.4 - marks[i].at * 1.2)})`;
        n.style.zIndex = String(10 + Math.round(p.mag * 20));
      });
      if (best !== s.hover) {
        mk.forEach((n, k) => n.toggleAttribute("data-hover", k === best));
        s.hover = best;
      }
      ring.style.transform = `translate3d(${place(s.pos).x}px,0,0) scale(${s.intro > 0.9 ? 1 : 0})`;
    };

    // con el ratón dentro, la regla se desplaza para poder llegar a los dos extremos
    aim.current = () => {
      const extra = track() - W;
      const want = s.inside ? (s.cursor / W) * extra : gsap.utils.clamp(0, extra, s.pos * track() - W / 2);
      gsap.to(s, { off: want, duration: s.inside ? 0.5 : 0.9, ease: "power3.out", overwrite: "auto", onUpdate: draw.current });
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      s.cursor = e.clientX - el.getBoundingClientRect().left;
      if (!s.inside) { s.inside = true; gsap.to(s, { amount: 1, duration: 0.35, ease: "power2.out", onUpdate: draw.current }); }
      aim.current(); draw.current();
    };
    const leave = () => { s.inside = false; gsap.to(s, { amount: 0, duration: 0.45, ease: "power2.out", onUpdate: draw.current }); aim.current(); };
    const size = () => { W = el.clientWidth; s.off = gsap.utils.clamp(0, track() - W, s.pos * track() - W / 2); draw.current(); };
    size();
    const ro = new ResizeObserver(size); ro.observe(el);
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intro = gsap.to(s, { intro: 1, duration: calm ? 0.01 : 1.5, delay: calm ? 0 : 1.9, ease: "power2.out", onUpdate: draw.current });
    return () => { ro.disconnect(); intro.kill(); gsap.killTweensOf(s); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);

  useEffect(() => {
    const s = st.current;
    gsap.to(s, { pos: marks[active].at, duration: 0.9, ease: "power3.inOut", onUpdate: () => draw.current(), onComplete: () => aim.current() });
    if (!s.inside) {
      const el = root.current!, T = el.clientWidth * WIDE;
      gsap.to(s, { off: gsap.utils.clamp(0, T - el.clientWidth, marks[active].at * T - el.clientWidth / 2), duration: 1.1, ease: "power3.inOut", onUpdate: () => draw.current() });
    }
  }, [active]);

  return (
    <nav ref={root} className="timeline" aria-label={ui.timeline[lang]}
      onClick={() => { const k = st.current.hover; if (k >= 0) onGo(k + 1); }}>
      {ticks.map((k, i) => <i key={i} data-tick className={k.major ? "tick major" : "tick"} />)}
      <span data-ring className="ring" />
      {yearMarks.map((y) => <span key={y.year} data-year className={scenes[active].date.startsWith(String(y.year)) ? "year on" : "year"}><b>{y.year}</b></span>)}
      {marks.slice(1).map(({ i }) => {
        const s = scenes[i];
        return (
          <a key={s.id} data-mark={i} href={`${BASE}/${lang}/${s.id}/`} aria-current={i === active ? "step" : undefined}
            className={`mark ${s.kind}`} style={{ "--c": s.color } as React.CSSProperties}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onGo(st.current.inside && st.current.hover >= 0 ? st.current.hover + 1 : i); }}>
            <img src={`${BASE}/media/${s.thumb}.webp`} alt="" draggable={false} />
            <span className="tip"><b>{s.name[lang]}</b><small>{s.when[lang]}</small></span>
          </a>
        );
      })}
    </nav>
  );
}
