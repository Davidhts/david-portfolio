"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { scenes, ui, type Lang, type Layout } from "@/content/scenes";
import { baseSize, deck, poses, TEXT, type Area } from "@/lib/layouts";
import { createStepper } from "@/lib/gestures";
import { createHover } from "@/lib/hover";
import { glide, poseOf, put, stop } from "@/lib/mover";
import { flight } from "@/lib/paradas";
import { BASE } from "@/lib/base";
import { guessPower, onPower, power, startWatch, watchPower } from "@/lib/power";
import { Backdrop } from "./Backdrop";
import { AppView } from "./App";
import { MacView } from "./Mac";
import { Flow } from "./Flow";
import { MapView } from "./Mapa";
import { Sound } from "./Sound";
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
  const [flat, setFlat] = useState(false); // sin 3D en este navegador: se ven las capturas de siempre
  const live = useRef({ at, view, busy: false, dir: 1, arrived: true, queued: 0 as 0 | 1 | -1 });
  live.current.at = at; live.current.view = view;
  const frame = useRef<HTMLDivElement>(null), off0 = useRef(initial ? "" : undefined); // off0: cómo se abrió la página; después lo lleva GSAP
  const area = useRef<HTMLDivElement>(null);
  const cardsEl = useRef<HTMLDivElement>(null);
  const textEl = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const moveRef = useRef<(d: 1 | -1) => boolean>(() => false);
  const lock = useRef<gsap.core.Tween | null>(null);
  const playRef = useRef<() => void>(() => {});
  const wait = useRef<gsap.core.Tween | null>(null);
  const later = useRef<gsap.core.Tween[]>([]);
  const last = useRef<number | undefined>(undefined); // última parada del mapa

  const scene = scenes[at.scene], step = scene.steps[at.step];
  // las medidas se guardan: preguntarlas en mitad de un cambio obliga al navegador a recalcular toda la página
  const box = useRef({ W: 0, H: 0 });
  const size = (): Area => {
    const m = box.current; if (!m.W) { m.W = area.current!.clientWidth; m.H = area.current!.clientHeight; }
    const x = textEl.current, sc = scenes[live.current.at.scene];
    return sc.kind === "inicio" && x ? { ...m, top: x.offsetTop + x.offsetHeight, n: sc.cards.length } : { ...m };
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
    dispatchEvent(new Event("silencio"));
    const commit = () => {
      L.arrived = changes;
      setAt(to);
      const l = document.documentElement.lang as Lang;
      if (push) history[changes ? "pushState" : "replaceState"](null, "", urlOf(l, to));
    };
    const s0 = scenes[from.scene].steps[from.step].stop, s1 = scenes[to.scene].steps[to.step].stop;
    const fly = !changes && s0 !== undefined && s1 !== undefined ? flight(s0, s1) : 0; // en el mapa se espera a casi todo el vuelo
    hold(calm() ? 0.6 : changes ? 1.15 : 0.6 + fly * 0.62); watchPower(changes ? 1.5 : 0.9 + fly);
    if (calm()) { commit(); return true; }
    const tx = textEl.current!; tx.style.setProperty("--dir", String(L.dir)); tx.dataset.out = changes ? "lejos" : "cerca";
    if (!changes) { gsap.delayedCall(0.2, commit); return true; }
    dispatchEvent(new CustomEvent("recoger", { detail: L.dir }));
    if (!from.scene) gsap.to(frame.current, { scale: 0.984, duration: 0.5, ease: "power2.inOut" }); // coge impulso antes de salir del marco
    // las cartas se recogen en un mazo y bajan
    const a = size(), list = cards(), sc = scenes[from.scene];
    list.forEach((el, i) => {
      const d = deck(i, baseSize(sc.cards[i], a), a);
      if (sc.cards.length > 12 && (poseOf(el)?.autoAlpha ?? 0) < 0.01) return; // en un proyecto con muchas, solo las que se ven
      stop(el); glide(el, d, { duration: 0.5, ease: "power3.inOut" });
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
    const p = poses(step.layout, scene.cards, step.focus, a, step.spots);
    const intro = L.arrived && at.scene === 0 && L.dir === 1 && !still;
    // en el mapa, las fotos salen de la parada cuando la línea ya ha llegado
    const trip = step.stop !== undefined && !L.arrived, prev = last.current, fly = trip && prev !== undefined ? flight(prev, step.stop!) : trip ? 0.5 : 0;
    const left = a.W * (TEXT - 0.5), pin = step.pin && { x: left + step.pin[0] * (a.W / 2 - 34 - left), y: (step.pin[1] - 0.5) * a.H };
    last.current = step.stop;
    list.forEach((el, i) => {
      const b = baseSize(scene.cards[i], a), d = deck(i, b, a);
      el.style.width = `${b.w}px`; el.style.height = `${b.h}px`; el.style.setProperty("--cw", `${b.w}px`);
      stop(el);
      if (still) { put(el, p[i]); return; }
      if (intro) {
        // portada, como la referencia 2: sube una carta girada, se endereza y salen las demás de detrás
        const mid = i === step.focus, c = p[step.focus];
        if (mid) {
          put(el, { ...c, x: 0, y: a.H, rotation: -20, zIndex: 40 });
          glide(el, { y: c.y - 14 }, { duration: 1, delay: 0.2, ease: "power3.out" });
          glide(el, { rotation: 0 }, { duration: 0.8, delay: 0.45, ease: "power2.out" });
          glide(el, { ...c }, { duration: 0.6, delay: 1.3, ease: "power3.out", overwrite: "auto" });
        } else {
          put(el, { ...c, x: 0, scale: p[i].scale * 0.94, autoAlpha: 0, zIndex: p[i].zIndex });
          glide(el, { autoAlpha: 1 }, { duration: 0.01, delay: 1.3 });
          const { autoAlpha: _, ...to } = p[i];
          glide(el, to, { duration: 0.75, delay: 1.3 + Math.abs(i - step.focus) * 0.03, ease: "back.out(1.15)" });
        }
        return;
      }
      if (L.arrived && scene.cards.length > 12 && !p[i].autoAlpha) { put(el, p[i]); return; } // las que no se ven aún no se dibujan: la entrada va más ligera
      if (L.arrived) {
        put(el, d);
        glide(el, p[i], { duration: 0.8, delay: Math.min(i, 6) * 0.035, ease: "power3.out" });
      } else if (trip) {
        const was = poseOf(el), n = step.spots!.findIndex((q) => q[0] === i), q = p[i];
        if (n < 0) { if (was && was.autoAlpha > 0.01) glide(el, { scale: was.scale * 0.8, y: was.y + 26 * L.dir * -1, autoAlpha: 0 }, { duration: 0.4, delay: Math.min(i % 5, 4) * 0.02, ease: "power2.in" }); else put(el, q); return; }
        put(el, { ...q, x: pin!.x, y: pin!.y, scale: q.scale * 0.12, rotation: q.rotation * 5, autoAlpha: 0 });
        const t0 = Math.max(0.3, fly * 0.74) + n * 0.07;
        glide(el, { autoAlpha: 1 }, { duration: 0.22, delay: t0, ease: "none" });
        glide(el, { x: q.x, y: q.y, scale: q.scale, rotation: q.rotation }, { duration: 0.95, delay: t0, ease: "back.out(1.15)" });
      } else if (step.layout === "vidas" && i > 21) { const { autoAlpha: _, ...to } = p[i]; put(el, { ...poseOf(el)!, x: p[7].x, y: p[7].y }); glide(el, { autoAlpha: 1 }, { duration: 0.12, delay: 0.42 + (i - 22) * 0.1, ease: "none" }); glide(el, to, { duration: 0.85, delay: 0.42 + (i - 22) * 0.1, ease: "back.out(1.2)" }); }
      else glide(el, p[i], { duration: 0.75, ease: "power3.inOut" });
    });
    // un vídeo solo se reproduce si su carta se ve, y arranca cuando las cartas ya han llegado
    playRef.current = () => {
      later.current.forEach((q) => q.kill()); later.current = []; // si hay muchos, arrancan de uno en uno para no dar un tirón
      const near = p.map((q, i) => ({ q, i, w: baseSize(scene.cards[i], a).w * q.scale })).filter(({ q, w }) => q.autoAlpha && q.x - w / 2 < a.W / 2 - 30 && q.x + w / 2 > -a.W / 2 + 30).map(({ i }) => i);
      const vids = near.filter((i) => scene.cards[i].video), one = vids.includes(step.focus) ? step.focus : vids[0];
      cards().forEach((el, i) => { const v = el.querySelector("video"); if (!v) return; if (power() === 2 && step.layout === "avatares" ? near.includes(i) && i % 4 === 0 : power() && step.layout !== "avatares" ? i === one || (!v.muted && near.includes(i)) : near.includes(i)) { const k = near.indexOf(i), run = () => { v.play().catch(() => {}); }; if (k > (step.layout === "rodaje" ? 0 : 2) && v.paused) later.current.push(gsap.delayedCall(k * (step.layout === "rodaje" ? 0.22 : 0.11), run)); else run(); } else v.pause(); });
      // los tres anuncios grandes se abren mientras se ven los avatares: al pasar de slide ya están listos
      if (["avatares", "vidas", "rodaje"].includes(step.layout) && power() < 2) later.current.push(gsap.delayedCall(1, () => watchPower(5))); // muchos vídeos a la vez: si el equipo no puede, se quedan unos pocos
      if (step.layout === "avatares") [1, 2, 3].forEach((n) => later.current.push(gsap.delayedCall(1.2 + n * 0.35, () => { const el = cards()[8 + n], v = el?.querySelector("video"); if (el) put(el, { ...p[8 + n], autoAlpha: 0.005, zIndex: 4 }); if (v && v.preload === "none") { v.preload = "metadata"; v.load(); } })));
    };
    later.current.forEach((q) => q.kill()); wait.current?.kill(); wait.current = gsap.delayedCall(still ? 0 : intro ? 2 : L.arrived ? 0.75 : step.layout === "trio" ? 0.85 : 0.5 + fly * 0.9, () => playRef.current());
    if (!still) {
      gsap.fromTo(cardsEl.current!.querySelectorAll("[data-tag=fija]"), { scale: 0 }, { scale: 1, duration: 0.45, delay: intro ? 2.1 : 0.7, stagger: 0.1, ease: "back.out(2.4)" });
    }
    if (intro) hold(1.9);
    L.arrived = false;
  }, [at.scene, at.step]);

  // la web mide el equipo y, si va justo, quita lo que más pesa
  useEffect(() => { guessPower(); const a = startWatch(), b = onPower(() => playRef.current()); return () => { a(); b(); }; }, []);

  // las imágenes siguen al ratón; durante una transición se quedan quietas
  useEffect(() => {
    if (calm()) return;
    return createHover(area.current!, () => ({ list: cards(), fan: scenes[live.current.at.scene].kind === "inicio", album: scenes[live.current.at.scene].steps[live.current.at.step]?.layout === "mapa", off: live.current.busy || scenes[live.current.at.scene].steps[live.current.at.step]?.layout === "flujo" }));
  }, []);

  // al cambiar el tamaño de la ventana, recolocar sin animar
  useEffect(() => {
    const on = () => {
      const a = size(), A = live.current.at, sc = scenes[A.scene], s = sc.steps[A.step], p = poses(s.layout, sc.cards, s.focus, a, s.spots);
      cards().forEach((el, i) => { const b = baseSize(sc.cards[i], a); el.style.width = `${b.w}px`; el.style.height = `${b.h}px`; el.style.setProperty("--cw", `${b.w}px`); put(el, p[i]); });
    };
    const ro = new ResizeObserver(([e]) => { const m = box.current, W = Math.round(e.contentRect.width), H = Math.round(e.contentRect.height); if (W !== m.W || H !== m.H) { m.W = W; m.H = H; on(); } });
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
      if ((e.target as HTMLElement).closest?.("input")) return; // las flechas mueven el volumen
      if (dialog.current?.open || e.altKey || e.ctrlKey || e.metaKey) return;
      const on = (e.target as HTMLElement).closest?.("a,button");
      if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key) || (e.key === " " && !on)) { e.preventDefault(); move(1); }
      else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); move(-1); }
      else if (e.key === "Home") { e.preventDefault(); go({ scene: 0, step: 0 }); }
      else if (e.key === "End") { e.preventDefault(); go({ scene: scenes.length - 1, step: 0 }); }
    };
    let y0: number | null = null;
    const ts = (e: TouchEvent) => { y0 = (e.target as HTMLElement).closest(".timeline, .sound") ? null : e.touches[0].clientY; };
    const te = (e: TouchEvent) => { if (y0 === null) return; const d = y0 - e.changedTouches[0].clientY; y0 = null; if (Math.abs(d) > 40) move(d > 0 ? 1 : -1); };
    const pop = () => { const to = read(); if (!go(to, false)) { live.current.arrived = true; setAt(to); } };
    addEventListener("wheel", wheel, { passive: false }); addEventListener("keydown", key); addEventListener("popstate", pop);
    addEventListener("touchstart", ts, { passive: true }); addEventListener("touchend", te, { passive: true });
    return () => { removeEventListener("wheel", wheel); removeEventListener("keydown", key); removeEventListener("popstate", pop); removeEventListener("touchstart", ts); removeEventListener("touchend", te); };
  }, [go, move]);

  // deja cargadas las imágenes de la escena anterior y la siguiente
  useEffect(() => {
    [at.scene + 1, at.scene - 1].forEach((i) => scenes[i]?.cards.forEach((k) => { const im = new Image(); im.src = `${BASE}/media/${k.m}.webp`; im.decode().catch(() => {}); }));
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
  const macAt = flat ? -1 : scenes.findIndex((s) => s.mac), macOn = at.scene === macAt && view === "recorrido";
  const macStep = macAt < 0 ? null : scenes[macAt].steps[at.scene === macAt ? at.step : 0];
  const appAt = flat ? -1 : scenes.findIndex((s) => s.steps[0].app), appOn = at.scene === appAt && view === "recorrido";
  const mapAt = scenes.findIndex((s) => s.steps.some((q) => q.stop !== undefined)), mapOn = step.stop !== undefined && view === "recorrido";
  const mapStep = mapAt < 0 ? null : step.stop !== undefined ? step : scenes[mapAt].steps.find((q) => q.stop !== undefined)!;

  const flowAt = scenes.findIndex((s) => s.steps.some((q) => q.layout === "flujo"));
  const near = (l: Layout) => at.scene === flowAt && Math.abs(scenes[flowAt].steps.findIndex((q) => q.layout === l) - at.step) <= 1; // el esquema se prepara un paso antes

  // el marco gris solo está en el inicio: al salir, la web da un salto y ocupa toda la pantalla; al volver, se recoge
  const framed = hero && view === "recorrido", was = useRef(framed);
  useIso(() => {
    if (was.current === framed) return; was.current = framed;
    const el = frame.current!, c = area.current!; gsap.killTweensOf([el, c]);
    if (framed) { el.removeAttribute("data-off"); gsap.fromTo(el, { scale: calm() ? 1 : 1.12 }, { scale: 1, duration: 0.7, ease: "power3.out" }); return; }
    if (calm()) { el.dataset.off = ""; return; }
    gsap.to(el, { scale: 1.18, duration: 0.5, delay: 0.12, ease: "power2.in", onComplete: () => { el.dataset.off = ""; } });
    gsap.fromTo(c, { scale: 0.82 }, { scale: 1, duration: 0.95, delay: 0.1, ease: "back.out(1.7)", clearProps: "transform" });
  }, [framed]);
  // cuándo empiezan a entrar los textos y a qué ritmo; la animación es CSS para no cargar al procesador
  const pace = hero && live.current.arrived && live.current.dir === 1 ? ["0.35s", "50ms", "1.55s"] : live.current.arrived ? ["0.2s", "22ms", "0.35s"] : ["0s", "22ms", "0.15s"];

  return (
    <main className={`panel ${view === "recorrido" ? `${scene.dark ? "dark" : ""} ${scene.tone ?? ""}` : ""}`} style={{ "--c": scene.color } as React.CSSProperties}>
      <Backdrop tone={view === "recorrido" ? scene.tone : undefined} near={[scenes[at.scene - 1]?.tone, scene.tone, scenes[at.scene + 1]?.tone]} />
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
        {mapStep && Math.abs(at.scene - mapAt) <= 1 && <MapView stop={mapStep.stop!} pin={mapStep.pin!} turn={mapStep.turn ?? 0} on={mapOn} lang={lang} />}
        {flowAt >= 0 && Math.abs(at.scene - flowAt) <= 1 && <div className="puntos" data-on={(step.layout === "flujo" && view === "recorrido") || undefined} data-warm={near("flujo") || undefined} aria-hidden />}
        <div ref={cardsEl} key={scene.id} className="cards" data-solo={step.layout === "trailer" || undefined} data-foco={step.layout === "foco" || undefined} data-album={step.layout === "mapa" || undefined} data-avatares={step.layout === "avatares" || undefined} data-trio={step.layout === "trio" || undefined} data-flujo={step.layout === "flujo" || undefined} data-vidas={step.layout === "vidas" || undefined} data-rodaje={step.layout === "rodaje" || undefined} data-mac={((scene.mac || step.app) && !flat) || undefined}>
          {scene.cards.map((k, i) => (
            <figure key={k.m} className={`card ${k.w / k.h < 0.62 ? "phone" : ""}`} onClick={k.go ? () => jump(scenes.findIndex((s) => s.id === k.go)) : undefined}>
              <div className="lift"><div className="tilt">
              {k.video
                ? <video src={`${BASE}/media/${k.m}.mp4`} poster={`${BASE}/media/${k.m}.webp`} muted loop playsInline preload="none" style={{ objectPosition: k.pos }} />
                : <img src={`${BASE}/media/${k.m}.webp`} alt="" draggable={false} decoding="async" style={{ objectPosition: k.pos }} />}
              {k.pops && <i className="dim" style={{ top: `${Math.min(...k.pops.map((q) => q.box[1]))}%` }} />}
              {k.pops?.map((q) => <i key={q.m} className="pop" style={{ left: `${q.box[0]}%`, top: `${q.box[1]}%`, width: `${q.box[2]}%`, height: `${q.box[3]}%`, backgroundImage: `url(${BASE}/media/${q.m}.webp)` }}><i className="lens" style={{ backgroundImage: `url(${BASE}/media/${q.lens}.webp)` }} /></i>)}
              {k.label && <em className="label">{k.label[lang]}</em>}
              {k.sound && <Sound lang={lang} active={(i === step.focus || (step.layout === "foco" && i > step.focus) || (step.layout === "trio" && i > step.focus && i < step.focus + 3)) && view === "recorrido"} />}
              </div>
              {k.go && <figcaption data-tag={k.tag ? "fija" : "ratón"} style={{ "--t": scenes.find((s) => s.id === k.go)!.color } as React.CSSProperties}><span>{(k.say ?? scenes.find((s) => s.id === k.go)!.name)[lang]}<svg viewBox="0 0 48 21" aria-hidden><path d="M0 0C13 0 16 6 19.5 14.5 21.6 19.8 26.4 19.8 28.5 14.5 32 6 35 0 48 0Z" /></svg></span></figcaption>}</div>
            </figure>
          ))}
        </div>
        {flowAt >= 0 && Math.abs(at.scene - flowAt) <= 1 && <Flow on={step.layout === "flujo" && view === "recorrido"} here={near("flujo")} lang={lang} ratio={9 / 16} />}
        {macStep?.shot && Math.abs(at.scene - macAt) <= 1 && <MacView screens={scenes[macAt].mac!} shot={macStep.shot} screen={macStep.screen ?? 0} on={macOn} onFail={() => setFlat(true)} />}
        {appAt >= 0 && Math.abs(at.scene - appAt) <= 1 && <AppView step={scenes[appAt].steps[at.scene === appAt ? at.step : at.scene > appAt ? scenes[appAt].steps.length - 1 : 0].app!} on={appOn} lang={lang} onFail={() => setFlat(true)} />}
        <div ref={textEl} className="text" style={{ "--t0": pace[0], "--gap": pace[1], "--t1": pace[2] } as React.CSSProperties} aria-live="polite" key={`${scene.id}-${at.step}`}>
          {!hero && <p data-fade className="eyebrow"><b><i />{scene.name[lang]}</b><span>{scene.brand && <>{scene.brand}<em /></>}{scene.when[lang]}</span></p>}
          <Words as={at.step === 0 ? "h1" : "h2"} text={step.title[lang]} className="title" />
          <Words text={step.body[lang]} className="body" />
          {step.badge && <p data-fade className="badge"><svg viewBox="0 0 24 24" aria-hidden><path d="M7.168 0c-3.2 0-5.797 2.579-5.797 5.758v12.484C1.371 21.42 3.968 24 7.168 24c1.981 0 3.716-.978 4.768-2.479l.794.79c2.26 2.245 5.943 2.245 8.203 0a5.724 5.724 0 001.696-4.075 5.724 5.724 0 00-1.696-4.074l-2.182-2.168 2.182-2.156a5.724 5.724 0 001.696-4.074 5.724 5.724 0 00-1.696-4.074c-2.26-2.246-5.942-2.246-8.203 0l-.794.789A5.797 5.797 0 007.168 0Z" /></svg>{ui[step.badge][lang]}</p>}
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

      <div ref={frame} className="frame" data-off={off0.current} aria-hidden />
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
  const at = useRef<[number, number][]>([]);
  const active = useRef(on); active.current = on;
  const slide = () => { const [x, w] = at.current[active.current], p = ref.current!.querySelector<HTMLElement>("i")!; p.style.width = `${w}px`; p.style.transform = `translateX(${x}px)`; };
  // se mide una vez por idioma; al cambiar de sección ya se sabe dónde va
  useIso(() => {
    const measure = () => { if (!ref.current) return; at.current = Array.from(ref.current.querySelectorAll("button"), (b) => [b.offsetLeft, b.offsetWidth]); slide(); };
    measure(); document.fonts.ready.then(measure);
  }, [label]);
  useIso(slide, [on]);
  return (
    <nav ref={ref} className="menu"><i />
      {items.map(([id, name, act, go]) => <button key={id} onClick={go} aria-current={act ? "page" : undefined}>{name}</button>)}
    </nav>
  );
}
