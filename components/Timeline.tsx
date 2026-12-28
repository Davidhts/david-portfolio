"use client";
import { BASE } from "@/lib/base";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { scenes, ui, type Lang } from "@/content/scenes";
import { watchPower } from "@/lib/power";
import { lens, marks, ticks, yearMarks } from "@/lib/timeline";

const RADIUS = 190;
const GAP = 7; // separación mínima entre etiquetas
const FLOOR = 122, ROW = 47; // altura de la primera fila de etiquetas y de cada fila

export function Timeline({ lang, active, onGo }: { lang: Lang; active: number; onGo: (i: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const st = useRef({ ink: scenes[active].dark ? 1 : 0, amount: 0, cursor: 0, pos: marks[active].at, intro: 0, hover: -1, inside: false });
  const draw = useRef<(all?: boolean) => void>(() => {});
  const pin = useRef<() => void>(() => {});
  const measure = useRef<() => void>(() => {});

  useEffect(() => {
    const el = root.current!;
    const q = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
    const cv = el.querySelector("canvas")!, pen = cv.getContext("2d")!, yr = q("[data-year]"), mk = q("[data-mark]"), tips = q("[data-tip]"), stems = q("[data-stem]");
    const ring = el.querySelector<HTMLElement>("[data-ring]")!;
    const s = st.current;
    let W = el.clientWidth, dpr = 1, dirty = false, wide: number[] = [], row: number[] = [];

    type Place = (at: number) => { x: number; mag: number };
    const spot: Place = (at) => { const x = at * W, l = lens(x, s.cursor, Math.max(1, Math.min(RADIUS, x < s.cursor ? s.cursor : W - s.cursor)), s.amount); return { x: x + l.dx, mag: l.mag }; };
    // las rayas van en un solo dibujo: son más de cien y moverlas una a una era lo que más pesaba
    let ink = -1;
    const rule = (place: Place) => {
      const c = Math.round(13 + s.ink * 233); ink = s.ink;
      pen.clearRect(0, 0, cv.width, cv.height); pen.fillStyle = `rgb(${c},${c},${c})`;
      ticks.forEach((t) => {
        const p = place(t.at), grow = gsap.utils.clamp(0, 1, s.intro * 1.6 - t.at * 0.6), h = (t.major ? 24 : 14) * (1 + p.mag * 1.25) * grow * dpr;
        pen.globalAlpha = Math.min(1, (t.major ? 0.75 : 0.3) + p.mag * 0.5);
        pen.fillRect(s.amount ? p.x * dpr : Math.round(p.x * dpr), cv.height - h, dpr, h);
      });
    };
    // al cambiar de proyecto solo se mueve la aguja
    pin.current = () => {
      if (s.inside || s.amount) { draw.current(); return; }
      ring.style.transform = `translate3d(${s.pos * W}px,0,0) scale(${s.intro > 0.9 ? 1 : 0})`;
      if (ink !== s.ink) rule(spot);
    };

    draw.current = (all = false) => {
      const place = spot; // la línea entera cabe siempre en el ancho de la pantalla
      rule(place);
      yr.forEach((n, i) => {
        n.style.transform = `translate3d(${place(yearMarks[i].at).x}px,0,0)`;
        n.style.opacity = String(gsap.utils.clamp(0, 1, (s.intro - 0.55) * 4.6 - yearMarks[i].at));
      });
      let best = -1, bd = 40;
      const at = mk.map((n, k) => {
        const i = +n.dataset.mark!, p = place(marks[i].at), d = Math.abs(p.x - s.cursor);
        if (s.inside && d < bd) { bd = d; best = k; }
        n.style.transform = `translate3d(${p.x}px,0,0) scale(${(1 + p.mag * 0.55) * gsap.utils.clamp(0, 1, (s.intro - 0.5) * 3.4 - marks[i].at * 1.2)})`;
        const z = String(10 + Math.round(p.mag * 6)); if (n.style.zIndex !== z) n.style.zIndex = z;
        return p;
      });
      if (best !== s.hover) {
        tips.forEach((n, k) => n.toggleAttribute("data-hover", k === best));
        s.hover = best;
      }
      ring.style.transform = `translate3d(${place(s.pos).x}px,0,0) scale(${s.intro > 0.9 ? 1 : 0})`;
      if (!s.inside && s.amount === 0 && !all) return; // etiquetas ocultas: no hace falta moverlas

      // etiquetas: cada una sobre su proyecto; las de una misma fila se apartan para no pisarse
      const x = at.map((p) => p.x);
      for (let r = 0; r < 4; r++) {
        const ks = x.map((_, k) => k).filter((k) => row[k] === r), half = (k: number) => wide[k] / 2;
        ks.forEach((k, j) => { x[k] = Math.max(x[k], j ? x[ks[j - 1]] + half(ks[j - 1]) + half(k) + GAP : half(k) + 8); });
        for (let j = ks.length - 1; j >= 0; j--) { const k = ks[j]; x[k] = Math.min(x[k], j < ks.length - 1 ? x[ks[j + 1]] - half(ks[j + 1]) - half(k) - GAP : W - half(k) - 8); }
      }
      tips.forEach((n, k) => {
        n.style.transform = `translate3d(${x[k]}px,${-FLOOR - row[k] * ROW}px,0)`;
        const z = k === best ? "60" : "40"; if (n.style.zIndex !== z) n.style.zIndex = z;
        stems[k].style.transform = `translate3d(${gsap.utils.clamp(x[k] - wide[k] / 2 + 12, x[k] + wide[k] / 2 - 12, at[k].x)}px,-110px,0)`;
        stems[k].style.height = `${FLOOR - 110 + row[k] * ROW + 4}px`;
      });
    };

    // reparte las etiquetas en filas: cada una, en la más baja donde menos pise
    measure.current = () => {
      wide = tips.map((n) => n.firstElementChild!.getBoundingClientRect().width);
      const ends = W > 1350 ? [-1e9, -1e9] : [-1e9, -1e9, -1e9]; row = [];
      mk.forEach((n, k) => {
        const x = marks[+n.dataset.mark!].at * W, l = x - wide[k] / 2;
        // las de dos líneas van siempre arriba del todo, para no tapar a otras
        let r = scenes[+n.dataset.mark!].known ? ends.length - 1 : ends.findIndex((e) => l >= e + GAP - 48);
        if (r < 0) r = ends.indexOf(Math.min(...ends));
        row[k] = r; ends[r] = Math.max(l, ends[r] + GAP) + wide[k];
      });
      // años que no caben, fuera
      let end = -1e9;
      yr.forEach((n, i) => { const x = yearMarks[i].at * W; n.style.visibility = x - end < 36 ? "hidden" : ""; if (x - end >= 36) end = x; });
      el.style.setProperty("--mw", `${gsap.utils.clamp(16, 46, (W / (mk.length + 5)) * 0.72)}px`);
      draw.current(true);
    };

    const open = (on: boolean) => {
      s.inside = on;
      if (on) tips.forEach((n, k) => { const d = `${Math.min(0.22, Math.abs(marks[+mk[k].dataset.mark!].at * W - s.cursor) / 3200)}s`; n.style.setProperty("--d", d); stems[k].style.setProperty("--d", d); });
      el.toggleAttribute("data-open", on);
      gsap.to(s, { amount: on ? 1 : 0, duration: on ? 0.35 : 0.45, ease: "power2.out", onUpdate: () => { dirty = true; } });
      dirty = true;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      s.cursor = e.clientX - el.getBoundingClientRect().left;
      if (!s.inside) open(true); else dirty = true;
    };
    const leave = () => open(false);
    const tick = () => { if (dirty) { dirty = false; watchPower(0.3); draw.current(); } };
    gsap.ticker.add(tick);
    const size = () => { W = el.clientWidth; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = 56 * dpr; measure.current(); };
    size(); document.fonts.ready.then(size);
    const ro = new ResizeObserver(size); ro.observe(el);
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intro = gsap.to(s, { intro: 1, duration: calm ? 0.01 : 1.5, delay: calm ? 0 : 1.9, ease: "power2.out", onUpdate: () => draw.current() });
    return () => { gsap.ticker.remove(tick); ro.disconnect(); intro.kill(); gsap.killTweensOf(s); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);

  useEffect(() => measure.current(), [lang]);
  useEffect(() => { gsap.to(st.current, { pos: marks[active].at, ink: scenes[active].dark ? 1 : 0, duration: 0.9, ease: "power3.inOut", onUpdate: () => pin.current() }); }, [active]);

  return (
    <nav ref={root} className="timeline" aria-label={ui.timeline[lang]}
      onClick={() => { const k = st.current.hover; if (k >= 0) onGo(k + 1); }}>
      <canvas className="ticks" />
      <span data-ring className="ring" />
      {yearMarks.map((y) => <span key={y.year} data-year className={scenes[active].date.startsWith(String(y.year)) ? "year on" : "year"}><b>{y.year}</b></span>)}
      {marks.slice(1).map(({ i }) => {
        const s = scenes[i];
        return (
          <a key={s.id} data-mark={i} href={`${BASE}/${lang}/${s.id}/`} aria-current={i === active ? "step" : undefined} aria-label={`${s.name[lang]}, ${s.when[lang]}`}
            className={`mark ${s.kind}`} style={{ "--c": s.color } as React.CSSProperties}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onGo(st.current.inside && st.current.hover >= 0 ? st.current.hover + 1 : i); }}>
            <img src={`${BASE}/media/${s.thumb}.webp`} alt="" draggable={false} />
          </a>
        );
      })}
      {marks.slice(1).map(({ i }) => <i key={i} data-stem className="stem" />)}
      {marks.slice(1).map(({ i }) => (
        <div key={i} data-tip className="tip" aria-hidden style={{ "--c": scenes[i].color } as React.CSSProperties}>
          <span><b>{scenes[i].name[lang]}</b>{scenes[i].known && <b>{scenes[i].brand}</b>}<small>{scenes[i].when[lang]}</small></span>
        </div>
      ))}
    </nav>
  );
}
