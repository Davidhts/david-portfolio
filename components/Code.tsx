"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { onPower, power } from "@/lib/power";

// Fondo de PcConfig: código escrito para la web con los datos que se ven en las capturas (no es el archivo original).
const JS = `// configurador.js
var juegos = [];
var resolucion = null;
var hercios = 60;

var componentes = {
  medio: { cpu: "Ryzen 2600", gpu: "GTX 1660", ram: 8 },
  alto:  { cpu: "Ryzen 3600", gpu: "RTX 2070 Super", ram: 16 },
  ultra: { cpu: "Ryzen 3700X", gpu: "RTX 2080 Ti", ram: 32 }
};

document.querySelectorAll(".juego").forEach(function (boton) {
  boton.addEventListener("click", function () {
    boton.classList.toggle("activo");
    juegos.push(boton.dataset.nombre);
  });
});

function elegirGama(juegos, resolucion, hercios) {
  var puntos = juegos.length;

  if (resolucion === "QHD") puntos += 2;
  if (resolucion === "UHD") puntos += 4;
  if (hercios >= 144) puntos += 3;

  if (puntos > 8) return "ultra";
  if (puntos > 4) return "alto";
  return "medio";
}

function generar() {
  var gama = elegirGama(juegos, resolucion, hercios);
  var pc = componentes[gama];

  document.getElementById("cpu").innerHTML = pc.cpu;
  document.getElementById("gpu").innerHTML = pc.gpu;
  document.getElementById("precio").innerHTML = calcular(pc) + " €";
}

document.getElementById("generar").onclick = generar;`;

const CSS = `/* estilo.css */
.juegos {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.juego {
  border: 3px solid white;
  border-radius: 14px;
  transition: background 0.2s;
}

.juego.activo { background: red; }

.boton-generar {
  border: 3px solid limegreen;
  padding: 14px 32px;
  cursor: pointer;
}

@media (max-width: 600px) {
  .juegos { gap: 6px; }
  .menu { display: none; }
}

function calcular(pc) {
  var total = 0;

  for (var pieza in pc) {
    total += precios[pc[pieza]];
  }

  return Math.round(total);
}

function limpiar() {
  juegos = [];
  resolucion = null;
  document.querySelectorAll(".activo").forEach(quitar);
}`;

const RE = /(\/\/.*|\/\*.*\*\/)|("[^"]*")|\b(var|function|if|return|for|in|null|new)\b|(#?\b\d+(?:\.\d+)?(?:px|fr|s)?\b)|([\w-]+)(?=\()|([\w-]+)(?=:)|(\.[a-z][\w-]*)/g;
// comentario, texto, palabra clave, número, función, propiedad, clase
const INK = ["#c3c8d1", "#7f8894", "#a5d6ff", "#ff7b72", "#79c0ff", "#d2a8ff", "#ffb77c", "#7ee787"];
type Bit = { at: number; text: string; ink: string };
function split(line: string): Bit[] {
  const out: Bit[] = []; let end = 0;
  for (const m of line.matchAll(RE)) {
    if (m.index > end) out.push({ at: end, text: line.slice(end, m.index), ink: INK[0] });
    out.push({ at: m.index, text: m[0], ink: INK[m.findIndex((g, i) => i > 0 && g !== undefined)] });
    end = m.index + m[0].length;
  }
  if (end < line.length) out.push({ at: end, text: line.slice(end), ink: INK[0] });
  return out;
}
const files = [JS, CSS].map((t) => t.split("\n").map((l) => ({ len: l.length, pad: l.length - l.trimStart().length, bits: split(l) })));
const SPEED = [150, 125]; // letras por segundo de cada archivo
const AGAIN = [[3, 26, 7], [8, 28, 10]]; // líneas a la vista que se reescriben de vez en cuando

/** El editor se escribe solo. Todo va en un dibujo y en cada fotograma solo se repinta la línea que cambia, así que apenas cuesta. */
export function Code({ on }: { on: boolean }) {
  const near = useRef<HTMLCanvasElement>(null), far = useRef<HTMLCanvasElement>(null);
  const run = useRef<(on: boolean) => void>(() => {});
  useEffect(() => {
    const cv = near.current!, soft = far.current!, pen = cv.getContext("2d")!, blur = soft.getContext("2d")!;
    let k = 1, size = 14, row = 24, cw = 8, font = "", gap = 0, live = false, ready = false, copied = 0;
    // por archivo: línea en curso, letras escritas y espera
    const at = files.map(() => ({ line: 0, n: 0, wait: 0, turn: 0, done: false }));
    const x0 = (f: number) => f * gap + size * 4.2;
    const line = (f: number, i: number, n: number, caret: boolean) => {
      const y = i * row, l = files[f][i]; if (!l) return;
      pen.clearRect(f * gap, y, gap - size, row);
      pen.fillStyle = "#565a64"; pen.fillText(String(i + 1).padStart(2), f * gap + size * 0.6, y + row * 0.7);
      for (const b of l.bits) { if (b.at >= n) break; pen.fillStyle = b.ink; pen.fillText(b.text.slice(0, n - b.at), x0(f) + b.at * cw, y + row * 0.7); }
      if (caret) { pen.fillStyle = "#ff5a4d"; pen.fillRect(x0(f) + n * cw + 2, y + row * 0.14, cw * 0.85, row * 0.74); }
    };
    // la copia de atrás es el mismo dibujo a la mitad de tamaño; el desenfoque lo pone el CSS
    const copy = () => { blur.clearRect(0, 0, soft.width, soft.height); blur.drawImage(cv, 0, 0, soft.width, soft.height); };
    const all = () => { pen.clearRect(0, 0, cv.width, cv.height); files.forEach((l, f) => { const s = at[f]; l.forEach((q, i) => { if (s.done || i < s.line) line(f, i, q.len, false); }); if (!s.done) line(f, s.line, s.n, true); }); copy(); };
    const fit = () => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
      k = Math.min(devicePixelRatio || 1, 1.25); cv.width = w * k; cv.height = h * k; soft.width = w / 2; soft.height = h / 2; blur.imageSmoothingQuality = "high";
      size = Math.min(17, Math.max(11.5, w * 0.0088)) * k; row = size * 1.78; gap = cv.width / 2;
      font = `400 ${size}px ${getComputedStyle(cv).fontFamily}`; pen.font = font; cw = pen.measureText("0").width; all();
    };
    const tick = (_: number, ms: number) => {
      const now = performance.now(); let drew = false;
      at.forEach((s, f) => {
        if (s.wait > 0) { s.wait -= ms / 1000; return; }
        const l = files[f][s.line], rows = files[f].length, slow = s.done ? 0.2 : 1;
        s.n = Math.max(s.n, l.pad) + (Math.min(ms, 60) / 1000) * SPEED[f] * slow;
        drew = true;
        if (s.n < l.len) { line(f, s.line, Math.floor(s.n), true); return; }
        line(f, s.line, l.len, false);
        s.n = 0;
        if (!s.done && s.line + 1 < rows) { s.line++; return; }
        // terminado: cada cierto rato se reescribe una línea, para que el editor siga vivo
        s.done = true; s.line = AGAIN[f][s.turn++ % 3]; s.wait = 2.6 + f * 1.7;
      });
      if (drew && now - copied > 160) { copied = now; copy(); }
    };
    run.current = (go) => {
      if (go === live && ready) return; live = go; gsap.ticker.remove(tick);
      if (!go || !ready) return;
      const still = power() > 0 || matchMedia("(prefers-reduced-motion: reduce)").matches;
      at.forEach((s, f) => Object.assign(s, { line: 0, n: 0, wait: 0.35 + f * 0.25, turn: 0, done: still }));
      all(); if (!still) gsap.ticker.add(tick);
    };
    const start = () => { ready = true; fit(); if (live) { live = false; run.current(true); } };
    document.fonts.load(`14px ${getComputedStyle(cv).fontFamily.split(",")[0]}`).then(start, start);
    const ro = new ResizeObserver(() => { if (ready) fit(); }); ro.observe(cv);
    // si el equipo va justo, el código aparece ya escrito
    const off = onPower(() => { if (live && ready) { live = false; run.current(true); } });
    return () => { off(); gsap.ticker.remove(tick); ro.disconnect(); };
  }, []);
  useEffect(() => run.current(on), [on]);
  return <><div className="far"><canvas ref={far} /></div><div className="sharp"><canvas ref={near} /></div></>;
}
