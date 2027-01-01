// Comprueba que un gesto es un paso, con rueda, panel táctil (con inercia) y teclado. Uso: node tests/gestos.mjs [parte]
// Partes que pueden ir a la vez (dos o tres como mucho: con más, el equipo se satura y salen fallos falsos): tactil, tactil-atras, rueda, rueda3, teclas-atras, teclas, linea. Aparte y sola, para que la medida valga: fluidez
const parte = process.argv[2] ?? "todo", toca = (n) => parte === "todo" || parte === n;
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", headless: !process.argv.includes("--ver"), args: ["--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-features=CalculateNativeWinOcclusion"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto((process.env.URL ?? "http://localhost:3200") + "/es/"); await p.waitForTimeout(5000);
const desde = async (ruta) => { await p.goto((process.env.URL ?? "http://localhost:3200") + "/es/" + ruta); await p.waitForTimeout(4500); };
const total = 45;
const pos = () => p.evaluate(() => { const q = new URLSearchParams(location.search).get("paso") ?? "1"; return location.pathname.split("/")[2] + ":" + q; });
const seen = [];
const wheel = (list, gap) => p.evaluate(async ([l, g]) => { for (const d of l) { dispatchEvent(new WheelEvent("wheel", { deltaY: d, cancelable: true })); await new Promise((r) => setTimeout(r, g)); } }, [list, gap]);
// un deslizamiento real: sube, llega al pico y decae durante más de un segundo
const swipe = (s = 1) => { const l = [4, 12, 30, 58, 82, 90]; let v = 86; while (v > 1) { l.push(Math.round(v)); v *= 0.94; } return l.map((x) => x * s); };
let bad = 0;
const check = async (name, fn, n, dir = 1) => {
  for (let k = 0; k < n; k++) {
    const a = await order(); await fn(dir); await p.waitForTimeout(1300); let z = await order();
    if (z === a && (await pos()).startsWith("tj")) { await p.waitForTimeout(1100); z = await order(); } // en el mapa, el gesto espera a que acabe el vuelo
    if (z - a !== dir) { bad++; console.log("  fallo", name, k, a, "->", z); }
  }
  console.log(name, n, "gestos");
};
const map = await p.evaluate(() => [...document.querySelectorAll("[data-mark]")].map((a) => a.getAttribute("href").split("/")[2]));
const steps = { "": 1, pcconfig: 2, fragance: 2, nilo: 5, tj: 8, eve: 2, "premier-care": 7, "jj-smith": 5, "ia-video": 3, yobody: 5, "game-tape": 4, espana: 1 };
const ids = ["", ...map];
async function order() { const [id, s] = (await pos()).split(":"); let n = 0; for (const i of ids) { if (i === id) return n + +s - 1; n += steps[i]; } return -1; }
if (toca("tactil")) await check("panel táctil", (d) => wheel(swipe(d), 16), 20);
if (toca("tactil-atras")) { await desde("ia-video/"); await check("panel táctil atrás", (d) => wheel(swipe(d), 16), 20, -1); }
if (toca("rueda")) { await desde(""); await check("rueda, un clic", (d) => wheel([100 * d], 10), 20); }
if (toca("rueda3")) { await desde("premier-care/"); await check("rueda, tres clics seguidos", (d) => wheel([100 * d, 100 * d, 100 * d], 40), 20); }
if (toca("teclas-atras")) { await desde("espana/"); await check("teclado atrás", (d) => p.keyboard.press("ArrowUp"), total - 1, -1); }
if (toca("teclas")) {
  await desde(""); await check("teclado", (d) => p.keyboard.press("ArrowDown"), total - 1);
  const end = await order(); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(900);
console.log("final", end, "se queda", (await order()) === end);
}
if (toca("linea")) {
await desde("");
// clic en la línea de tiempo, con la lupa puesta
let hov, x = 640;
for (; x < 1300 && !hov; x += 12) { await p.mouse.move(x, 800); await p.waitForTimeout(650); hov = await p.evaluate(() => document.querySelector("[data-tip][data-hover] b")?.textContent); }
x -= 12; await p.screenshot({ path: process.env.LUPA ?? "lupa.png" });
await p.mouse.click(x, 800); await p.waitForTimeout(1800);
console.log("clic", hov, "->", await pos());
// atrás del navegador e idioma
await p.goBack(); await p.waitForTimeout(1800); console.log("atrás ->", await pos());
await p.click(".lang"); console.log("idioma ->", new URL(p.url()).pathname, await p.evaluate(() => document.documentElement.lang));
// clic en una carta de la portada
await desde(""); await p.mouse.click(720, 620); await p.waitForTimeout(1800); console.log("carta ->", await pos());
}
if (toca("fluidez")) {
await desde("");
const cuadros = (ms) => p.evaluate((ms) => new Promise((ok) => { const t = []; let l = performance.now(); const f = l + ms; const r = (n) => { t.push(n - l); l = n; if (n < f) requestAnimationFrame(r); else { t.sort((a, b) => a - b); ok({ media: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), p95: +t[Math.floor(t.length * .95)].toFixed(1), max: +t.at(-1).toFixed(1) }); } }; requestAnimationFrame(r); }), ms);
for (const [n, ruta, y] of [["portada", "", 620], ["fragance", "fragance/", 400], ["app", "yobody/?paso=3", 400], ["línea", "nilo/", 830]]) {
  if (ruta) await desde(ruta);
  const m = cuadros(2500); for (let i = 0; i < 100; i++) { await p.mouse.move(480 + (i % 50) * 17, y + (i % 7) * 4); await p.waitForTimeout(18); } console.log("ratón", n, await m);
}
// fluidez de un cambio de proyecto
await p.mouse.move(700, 400);
for (const go of ["yobody", "nilo"]) {
  const f = await p.evaluate(async (id) => { const t = []; let on = true, l = performance.now(); const r = (n) => { t.push(n - l); l = n; if (on) requestAnimationFrame(r); }; requestAnimationFrame(r); document.querySelector(`[data-mark][href*="${id}"]`).click(); await new Promise((r) => setTimeout(r, 1500)); on = false; t.sort((a, b) => a - b); return { media: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), p95: +t[Math.floor(t.length * .95)].toFixed(1), max: +t.at(-1).toFixed(1) }; }, go);
  console.log("ms por fotograma", go, f); await p.waitForTimeout(800);
}
// gestos muy rápidos: avanza sin bloquearse
await p.keyboard.press("Home"); await p.waitForTimeout(3000);
const r0 = await order(); for (let i = 0; i < 12; i++) { await p.keyboard.press("ArrowDown"); await p.waitForTimeout(180); }
await p.waitForTimeout(2500); console.log("12 teclas en 2 s avanzan", (await order()) - r0);
}
console.log("fallos", bad, "errores", errs); await b.close();
