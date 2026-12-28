import { useRef } from "react";
import type { Tone } from "@/content/scenes";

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
const KIND = ["", "c", "s", "k", "n", "f", "p", "m"];
function paint(line: string) {
  const out: React.ReactNode[] = []; let end = 0;
  for (const m of line.matchAll(RE)) {
    if (m.index > end) out.push(line.slice(end, m.index));
    out.push(<i key={m.index} className={KIND[m.findIndex((g, i) => i > 0 && g !== undefined)]}>{m[0]}</i>);
    end = m.index + m[0].length;
  }
  out.push(line.slice(end));
  return out;
}
// solo se teclean las líneas que quedan a la vista: animarlas todas pesa y no se ve
const file = (text: string, seen: number[], live?: number) => <pre>{text.split("\n").map((l, i) => <code key={i} className={`${seen.includes(i) ? "typed" : ""} ${i === live ? "live" : ""}`} style={{ "--i": seen.indexOf(i) } as React.CSSProperties}><span>{paint(l)}</span></code>)}</pre>;
const editor = <div className="files">{file(JS, [3, 5, 6, 7, 8, 25, 26, 27])}{file(CSS, [7, 8, 9, 10, 26, 27, 29], 10)}</div>;

/** Lo que hay detrás de todo en los proyectos con ambiente propio. Se monta al acercarse, para que llegue ya dibujado. */
export function Backdrop({ tone, near }: { tone?: Tone; near: (Tone | undefined)[] }) {
  const seen = useRef(new Set<Tone>()); near.forEach((t) => t && seen.current.add(t));
  return (
    <div className="backdrop" aria-hidden>
      {seen.current.has("codigo") && <div className="code" data-on={tone === "codigo" || undefined}><div className="far">{editor}</div><div className="sharp">{editor}</div><div className="veil" /></div>}
      {seen.current.has("perfume") && <div className="scent" data-on={tone === "perfume" || undefined} />}
    </div>
  );
}
