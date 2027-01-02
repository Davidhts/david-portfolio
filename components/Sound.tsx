"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ui, type Lang } from "@/content/scenes";

/** Botón de sonido de un vídeo. Al activarlo, el vídeo empieza desde el principio; al acabar o al irse, vuelve a quedar en silencio. */
export function Sound({ lang, active, call }: { lang: Lang; active: boolean; call?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [vol, setVol] = useState(0.8);
  const [small, setSmall] = useState(false), nap = useRef(0), lazy = useRef(false); lazy.current = small; // encogido: nadie lo usa
  const wake = () => { clearTimeout(nap.current); setSmall(false); };
  const doze = () => { clearTimeout(nap.current); nap.current = window.setTimeout(() => { if (!root.current?.matches(":hover")) setSmall(true); }, 1600); };
  useEffect(() => { if (on) doze(); else wake(); return () => clearTimeout(nap.current); }, [on]);
  const video = () => root.current!.parentElement!.querySelector<HTMLMediaElement>("video, audio")!;

  const hush = () => {
    const v = video(); setOn(false); v.loop = true; gsap.killTweensOf(v);
    gsap.to(v, { volume: 0, duration: 0.35, ease: "none", onComplete: () => { v.muted = true; if (call) v.pause(); } });
  };
  const toggle = () => {
    if (on) return hush();
    const v = video(), level = vol || 0.8;
    dispatchEvent(new Event("silencio")); // si sonaba otro vídeo, se calla
    gsap.killTweensOf(v); setVol(level); setOn(true);
    v.currentTime = 0; v.volume = level; v.muted = false; v.loop = false;
    v.play().catch(() => {});
  };
  useEffect(() => { if (!active && on) hush(); }, [active]);
  useEffect(() => {
    const v = video(), end = () => { setOn(false); v.muted = true; if (call) return; v.loop = true; v.play().catch(() => {}); };
    const quiet = () => { if (!v.muted) hush(); };
    v.addEventListener("ended", end); addEventListener("silencio", quiet);
    return () => { v.removeEventListener("ended", end); removeEventListener("silencio", quiet); gsap.killTweensOf(v); v.muted = true; };
  }, []);

  return (
    <div ref={root} className="sound" data-call={call || undefined} data-on={on || undefined} data-small={(on && small) || undefined} onPointerEnter={(e) => { if (e.pointerType !== "touch") wake(); }} onPointerLeave={() => { if (on) doze(); }} onFocus={wake}
      onClickCapture={(e) => { if (on && lazy.current) { e.stopPropagation(); wake(); doze(); } }}>
      <button onClick={toggle} aria-pressed={on} aria-label={on ? ui[call ? "hang" : "mute"][lang] : ui[call ? "answer" : "unmute"][lang]}>
        {call && !on ? <svg viewBox="0 0 24 24" aria-hidden><path className="body-s" d="M7.200 3.600 9.300 3.100a1.500 1.500 0 0 1 1.700.9l1 2.400a1.500 1.500 0 0 1-.4 1.700L10.100 9.400a11 11 0 0 0 4.600 4.600l1.300-1.500a1.500 1.500 0 0 1 1.700-.4l2.400 1a1.500 1.500 0 0 1 .9 1.700l-.5 2.100a2 2 0 0 1-2 1.600A13.600 13.600 0 0 1 5.600 5.600a2 2 0 0 1 1.600-2Z" /></svg> : <svg viewBox="0 0 24 24" aria-hidden>
          <path className="body-s" d="M4 9.5v5a1 1 0 0 0 1 1h2.8l4.1 3.4a.9.9 0 0 0 1.5-.7V5.800a.9.9 0 0 0-1.500-.7L7.800 8.500H5a1 1 0 0 0-1 1Z" />
          {on ? <><path d="M16.300 9.200a4 4 0 0 1 0 5.600" />{vol > 0.45 && <path d="M18.700 6.800a7.400 7.400 0 0 1 0 10.400" />}</> : <path d="m16.500 9.700 4.600 4.600m0-4.600-4.600 4.600" />}
        </svg>}
        <span><b>{ui[call ? "answer" : "unmute"][lang]}</b></span>
      </button>
      <label><input type="range" min={0} max={1} step={0.01} value={vol} disabled={!on} aria-label={ui.volume[lang]} style={{ "--v": vol } as React.CSSProperties}
        onChange={(e) => { const n = +e.target.value, v = video(); wake(); doze(); gsap.killTweensOf(v); setVol(n); v.volume = n; }} /></label>
    </div>
  );
}
