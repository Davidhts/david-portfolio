"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { scenes, ui, type Lang } from "@/content/scenes";
import { baseSize, deck, poses, type Area } from "@/lib/layouts";
import { createStepper } from "@/lib/gestures";
import { createHover } from "@/lib/hover";
import { BASE } from "@/lib/base";
import { Timeline } from "./Timeline";
import { Words } from "./Words";

type At = { scene: number; step: number };
type View = "recorrido" | "capacidades" | "sobre";
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const urlOf = (lang: Lang, a: At) => `${BASE}/${lang}/${a.scene ? scenes[a.scene].id + "/" : ""}${a.step ? `?paso=${a.step + 1}` : ""}`;

export function Stage({ lang: first, initial }: { lang: Lang; initial: number }) {
  const [lang, setLang] = useState<Lang>(first);
  const [at, setAt] = useState<At>({ scene: initial, step: 0 });
  const [view, setView] = useState<View>("recorrido");
  const [logo, setLogo] = useState(1);
  const live = useRef({ at, view, busy: false, dir: 1, arrived: true, queued: 0 as 0 | 1 | -1 });
  live.current.at = at; live.current.view = view;
  const area = useRef<HTMLDivElement>(null);
  const cardsEl = useRef<HTMLDivElement>(null);
  const textEl = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const moveRef = useRef<(d: 1 | -1) => boolean>(() => false);
  const lock = useRef<gsap.core.Tween | null>(null);

  const scene = scenes[at.scene], step = scene.steps[at.step];
  const size = (): Area => {
    const W = area.current!.clientWidth, H = area.current!.clientHeight, x = textEl.current, sc = scenes[live.current.at.scene];
    return sc.kind === "inicio" && x ? { W, H, top: x.offsetTop + x.offsetHeight, n: sc.cards.length } : { W, H };
  };
  const cards = () => Array.from(cardsEl.current?.children ?? []) as HTMLElement[];
  const hold = (s: number) => { live.current.busy = true; lock.current?.kill(); lock.current = gsap.delayedCall(s, () => {
    const L = live.current, q = L.queued;
    L.busy = false; L.queued = 0;
    if (q) moveRef.current(q); // un gesto hecho durante la transición no se pierde
  }); };

  /** Va a una escena y un paso. Devuelve false si hay una transición en marcha. */
  const go = useCallback((to: At, push = true) => {
    const L = live.current, from = L.at;
    if (L.busy || !scenes[to.scene]?.steps[to.step]) return false;
    if (from.scene === to.scene && from.step === to.step) return true;
    const changes = to.scene !== from.scene;
    L.dir = to.scene > from.scene || (!changes && to.step > from.step) ? 1 : -1;
    const commit = () => {
      L.arrived = changes;
      setAt(to);
      const l = document.documentElement.lang as Lang;
      if (push) history[changes ? "pushState" : "replaceState"](null, "", urlOf(l, to));
    };
    hold(changes ? 1.15 : 0.6);
    const words = textEl.current!.querySelectorAll("[data-word],[data-fade]");
    if (calm()) { commit(); return true; }
    gsap.to(words, { y: -14 * L.dir, opacity: 0, filter: "blur(6px)", duration: changes ? 0.32 : 0.2, stagger: { amount: 0.08 }, ease: "power2.in", overwrite: true });
    if (!changes) { gsap.delayedCall(0.2, commit); return true; }
    // las cartas se recogen en un mazo y bajan
    const a = size(), list = cards(), sc = scenes[from.scene];
    list.forEach((el, i) => {
      const d = deck(i, baseSize(sc.cards[i], a), a);
      gsap.to(el, { ...d, duration: 0.5, ease: "power3.inOut", overwrite: true });
    });
    gsap.delayedCall(0.52, commit);
    return true;
  }, []);

  const move = useCallback((dir: 1 | -1) => {
    const { at: a, view: v } = live.current;
    if (v !== "recorrido") return false;
    if (live.current.busy) { live.current.queued = dir; return false; }
    const s = scenes[a.scene];
    if (dir > 0) return a.step + 1 < s.steps.length ? go({ scene: a.scene, step: a.step + 1 }) : a.scene + 1 < scenes.length && go({ scene: a.scene + 1, step: 0 });
    return a.step > 0 ? go({ scene: a.scene, step: a.step - 1 }) : a.scene > 0 && go({ scene: a.scene - 1, step: scenes[a.scene - 1].steps.length - 1 });
  }, [go]);
  moveRef.current = move;

  // coloca las cartas y los textos cada vez que cambia el paso
  useIso(() => {
    const L = live.current, a = size(), list = cards(), still = calm();
    const p = poses(step.layout, scene.cards, step.focus, a);
    const intro = L.arrived && at.scene === 0 && L.dir === 1 && !still;
    list.forEach((el, i) => {
      const b = baseSize(scene.cards[i], a), d = deck(i, b, a);
      el.style.width = `${b.w}px`; el.style.height = `${b.h}px`;
      gsap.killTweensOf(el);
      if (still) { gsap.set(el, { ...p[i] }); return; }
      if (intro) {
        // portada, como la referencia 2: sube una carta girada, se endereza y salen las demás de detrás
        const mid = i === step.focus, c = p[step.focus];
        const tl = gsap.timeline();
        if (mid) {
          gsap.set(el, { ...c, x: 0, y: a.H, rotation: -20, zIndex: 40 });
          tl.to(el, { y: c.y - 14, duration: 1, ease: "power3.out" }, 0.2).to(el, { rotation: 0, duration: 0.8, ease: "power2.out" }, 0.45).to(el, { ...c, duration: 0.6, ease: "power3.out" }, 1.3);
        } else {
          gsap.set(el, { ...c, x: 0, scale: p[i].scale * 0.94, opacity: 0, zIndex: p[i].zIndex });
          tl.set(el, { opacity: 1 }, 1.3).to(el, { ...p[i], duration: 0.75, ease: "back.out(1.15)" }, 1.3 + Math.abs(i - step.focus) * 0.03);
        }
        return;
      }
      if (L.arrived) {
        gsap.set(el, d);
        gsap.to(el, { ...p[i], duration: 0.8, delay: Math.min(i, 6) * 0.035, ease: "power3.out" });
      } else gsap.to(el, { ...p[i], duration: 0.75, ease: "power3.inOut" });
    });
    // un vídeo solo se reproduce si su carta se ve
    list.forEach((el, i) => {
      const v = el.querySelector("video");
      if (!v) return;
      const q = p[i], w = baseSize(scene.cards[i], a).w * q.scale;
      if (q.opacity && q.x - w / 2 < a.W / 2 && q.x + w / 2 > -a.W / 2) v.play().catch(() => {}); else v.pause();
    });
    const words = textEl.current!.querySelectorAll<HTMLElement>("[data-word]"), fades = textEl.current!.querySelectorAll("[data-fade]");
    gsap.killTweensOf([...words, ...fades]);
    if (still) gsap.set([...words, ...fades], { clearProps: "all" });
    else {
      const t0 = intro ? 0.35 : L.arrived ? 0.2 : 0;
      gsap.fromTo(words, { y: 16, opacity: 0, rotation: 2, filter: "blur(4px)" }, { y: 0, opacity: 1, rotation: 0, filter: "blur(0px)", duration: 0.55, delay: t0, stagger: intro ? 0.05 : 0.022, ease: "power3.out", clearProps: "filter,transform" });
      gsap.fromTo(fades, { opacity: 0, y: 8, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.5, delay: t0 + (intro ? 1.2 : 0.15), stagger: 0.08, ease: "power2.out", clearProps: "filter,transform" });
      gsap.fromTo(cardsEl.current!.querySelectorAll("[data-tag=fija]"), { scale: 0 }, { scale: 1, duration: 0.45, delay: intro ? 2.1 : 0.7, stagger: 0.1, ease: "back.out(2.4)" });
    }
    if (intro) hold(1.9);
    L.arrived = false;
  }, [at.scene, at.step]);

  // las imágenes siguen al ratón; durante una transición se quedan quietas
  useEffect(() => {
    if (calm()) return;
    return createHover(area.current!, () => ({ list: cards(), fan: scenes[live.current.at.scene].kind === "inicio", off: live.current.busy }));
  }, []);

  // al cambiar el tamaño de la ventana, recolocar sin animar
  useEffect(() => {
    const on = () => {
      const a = size(), A = live.current.at, sc = scenes[A.scene], s = sc.steps[A.step], p = poses(s.layout, sc.cards, s.focus, a);
      cards().forEach((el, i) => { const b = baseSize(sc.cards[i], a); gsap.killTweensOf(el); gsap.set(el, { width: b.w, height: b.h, ...p[i] }); });
    };
    let w = area.current!.clientWidth, h = area.current!.clientHeight;
    const ro = new ResizeObserver(() => { const n = size(); if (n.W !== w || n.H !== h) { w = n.W; h = n.H; on(); } });
    ro.observe(area.current!);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const read = (): At => {
      const id = location.pathname.slice(BASE.length).split("/").filter(Boolean)[1], i = Math.max(0, id ? scenes.findIndex((s) => s.id === id) : 0);
      const n = Number(new URLSearchParams(location.search).get("paso") ?? 1) - 1;
      return { scene: i, step: scenes[i].steps[n] ? n : 0 };
    };
    const now = read();
    if (now.step) { live.current.arrived = false; setAt(now); }
    const n = Number(new URLSearchParams(location.search).get("logo")); if (n >= 1 && n <= 3) setLogo(n);

    let pull = 0;
    const step = createStepper({
      onStep: (d) => move(d),
      onPull: (k) => { // el centro acompaña un poco al gesto antes de saltar
        if (live.current.busy || calm()) return;
        clearTimeout(pull);
        gsap.to(cardsEl.current, { y: -k * 10, duration: 0.25, ease: "power2.out" });
        pull = window.setTimeout(() => gsap.to(cardsEl.current, { y: 0, duration: 0.4, ease: "power2.out" }), 160);
      },
    });
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // zoom del navegador
      e.preventDefault();
      if (dialog.current?.open) return;
      const m = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
      step((Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * m, e.timeStamp);
    };
    const key = (e: KeyboardEvent) => {
      if (dialog.current?.open || e.altKey || e.ctrlKey || e.metaKey) return;
      const on = (e.target as HTMLElement).closest?.("a,button");
      if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key) || (e.key === " " && !on)) { e.preventDefault(); move(1); }
      else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); move(-1); }
      else if (e.key === "Home") { e.preventDefault(); go({ scene: 0, step: 0 }); }
      else if (e.key === "End") { e.preventDefault(); go({ scene: scenes.length - 1, step: 0 }); }
    };
    let y0: number | null = null;
    const ts = (e: TouchEvent) => { y0 = (e.target as HTMLElement).closest(".timeline") ? null : e.touches[0].clientY; };
    const te = (e: TouchEvent) => { if (y0 === null) return; const d = y0 - e.changedTouches[0].clientY; y0 = null; if (Math.abs(d) > 40) move(d > 0 ? 1 : -1); };
    const pop = () => { const to = read(); if (!go(to, false)) { live.current.arrived = true; setAt(to); } };
    addEventListener("wheel", wheel, { passive: false }); addEventListener("keydown", key); addEventListener("popstate", pop);
    addEventListener("touchstart", ts, { passive: true }); addEventListener("touchend", te, { passive: true });
    return () => { removeEventListener("wheel", wheel); removeEventListener("keydown", key); removeEventListener("popstate", pop); removeEventListener("touchstart", ts); removeEventListener("touchend", te); };
  }, [go, move]);

  // deja cargadas las imágenes de la escena anterior y la siguiente
  useEffect(() => {
    [at.scene + 1, at.scene - 1].forEach((i) => scenes[i]?.cards.forEach((k) => { new Image().src = `${BASE}/media/${k.m}.webp`; }));
  }, [at.scene]);

  const flip = () => {
    const n: Lang = lang === "es" ? "en" : "es";
    document.documentElement.lang = n; setLang(n); history.replaceState(null, "", urlOf(n, at));
  };
  const jump = (i: number) => { live.current.queued = 0; setView("recorrido"); live.current.view = "recorrido"; go({ scene: i, step: 0 }); };
  const menu: [string, string, boolean, () => void][] = [
    ["inicio", ui.menu.inicio[lang], view === "recorrido" && at.scene === 0, () => jump(0)],
    ["trayectoria", ui.menu.trayectoria[lang], view === "recorrido" && at.scene > 0, () => jump(at.scene || 1)],
    ["capacidades", ui.menu.capacidades[lang], view === "capacidades", () => setView("capacidades")],
    ["sobre", ui.menu.sobre[lang], view === "sobre", () => setView("sobre")],
  ];
  const hero = scene.kind === "inicio";

  return (
    <main className={`panel ${scene.dark && view === "recorrido" ? "dark" : ""}`} style={{ "--c": scene.color } as React.CSSProperties}>
      <header>
        <a href={`${BASE}/${lang}/`} className={`logo logo-${logo}`} onClick={(e) => { e.preventDefault(); jump(0); }}>{logo === 1 ? "DAVID" : "David"}</a>
        <Pill items={menu} />
        <div className="corner">
          <button className="lang" onClick={flip} aria-label={lang === "es" ? "Switch to English" : "Cambiar a español"}>
            <span className={lang === "es" ? "on" : ""}>ES</span><span className={lang === "en" ? "on" : ""}>EN</span>
          </button>
          <button className="talk" onClick={() => dialog.current!.showModal()}>{ui.talk[lang]}</button>
        </div>
      </header>

      <div ref={area} className={`center ${hero ? "hero" : ""}`} data-hidden={view !== "recorrido" || undefined} inert={view !== "recorrido"}>
        <div ref={cardsEl} key={scene.id} className="cards">
          {scene.cards.map((k, i) => (
            <figure key={k.m} className={k.w / k.h < 0.62 ? "card phone" : "card"} onClick={k.go ? () => jump(scenes.findIndex((s) => s.id === k.go)) : undefined}>
              <div className="lift"><div className="tilt">
              {k.video
                ? <video src={`${BASE}/media/${k.m}.mp4`} poster={`${BASE}/media/${k.m}.webp`} muted loop playsInline preload="metadata" style={{ objectPosition: k.pos }} />
                : <img src={`${BASE}/media/${k.m}.webp`} alt="" draggable={false} style={{ objectPosition: k.pos }} />}
              <span className="glare"><i /></span></div>
              {k.go && <figcaption data-tag={k.tag ? "fija" : "ratón"} style={{ "--t": scenes.find((s) => s.id === k.go)!.color } as React.CSSProperties}><span>{scenes.find((s) => s.id === k.go)!.name[lang]}<svg viewBox="0 0 48 21" aria-hidden><path d="M0 0C13 0 16 6 19.5 14.5 21.6 19.8 26.4 19.8 28.5 14.5 32 6 35 0 48 0Z" /></svg></span></figcaption>}</div>
            </figure>
          ))}
        </div>
        <div ref={textEl} className="text" aria-live="polite" key={`${scene.id}-${at.step}`}>
          {!hero && <p data-fade className="eyebrow"><b><i />{scene.name[lang]}</b><span>{scene.when[lang]}</span></p>}
          <Words as={at.step === 0 ? "h1" : "h2"} text={step.title[lang]} className="title" />
          <Words text={step.body[lang]} className="body" />
          {hero && <button data-fade className="start" onClick={() => move(1)}>{ui.start[lang]}</button>}
          {scene.steps.length > 1 && <p data-fade className="dots" aria-label={`${at.step + 1} / ${scene.steps.length}`}>{scene.steps.map((_, i) => <i key={i} className={i === at.step ? "on" : ""} />)}</p>}
        </div>
      </div>

      {view !== "recorrido" && (
        <section className="soon">
          <h1>{view === "capacidades" ? ui.menu.capacidades[lang] : ui.menu.sobre[lang]}</h1>
          <p>{ui.soon[lang]}</p>
          <button className="start" onClick={() => setView("recorrido")}>{ui.back[lang]}</button>
        </section>
      )}

      <Timeline lang={lang} active={at.scene} onGo={jump} />

      <dialog ref={dialog} onClick={(e) => e.target === e.currentTarget && dialog.current!.close()}>
        <h2>{ui.talk[lang]}</h2>
        <p>{ui.contact[lang]}</p>
        <button className="start" onClick={() => dialog.current!.close()}>{ui.close[lang]}</button>
      </dialog>
    </main>
  );
}

/** Menú en píldora: el fondo negro se desliza hasta la opción activa. */
function Pill({ items }: { items: [string, string, boolean, () => void][] }) {
  const ref = useRef<HTMLElement>(null);
  const on = items.findIndex((i) => i[2]);
  const label = items.map((i) => i[1]).join();
  useIso(() => {
    const put = () => {
      const b = ref.current!.querySelectorAll("button")[on];
      const p = ref.current!.querySelector<HTMLElement>("i")!;
      p.style.width = `${b.offsetWidth}px`; p.style.transform = `translateX(${b.offsetLeft}px)`;
    };
    put(); document.fonts.ready.then(put);
  }, [on, label]);
  return (
    <nav ref={ref} className="menu"><i />
      {items.map(([id, name, act, go]) => <button key={id} onClick={go} aria-current={act ? "page" : undefined}>{name}</button>)}
    </nav>
  );
}
