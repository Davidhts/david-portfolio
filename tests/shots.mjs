// Capturas de cada paso. Uso: node tests/shots.mjs <carpeta> [ancho] [alto] [idioma]
import { chromium } from "playwright";
const [out, w = 1440, h = 900, lang = "es"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.goto(`${process.env.URL ?? "http://localhost:3200"}/${lang}/`, { waitUntil: "load" });
if (lang === "es" && +w === 1440) for (const t of [500, 900, 1300, 1600, 2000, 2600]) { await p.waitForTimeout(150); }
await p.waitForTimeout(4200);
let n = 0, last = "";
for (;;) {
  await p.screenshot({ path: `${out}/${String(n++).padStart(2, "0")}.jpg`, type: "jpeg", quality: 80 });
  await p.keyboard.press("ArrowDown"); await p.waitForTimeout(1900);
  const u = p.url(); if (u === last || n > 60) break; last = u;
}
console.log("pasos", n, "errores", errs.length, errs.slice(0, 5)); await b.close();
