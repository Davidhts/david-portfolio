// Fluidez en equipos flojos. Uso: node tests/potencia.mjs [normal|cpu6|singpu]   (de una en una: a la vez se estorban)
import { chromium } from "playwright";
const modo = process.argv[2] ?? "normal";
const b = await chromium.launch({ channel: "chrome", args: ["--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", ...(modo === "singpu" ? ["--disable-gpu"] : [])] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const U = process.env.URL ?? "http://localhost:3200";
if (modo === "cpu6") { const c = await p.context().newCDPSession(p); await c.send("Emulation.setCPUThrottlingRate", { rate: 6 }); }
let kb = 0; p.on("response", async (r) => { try { kb += (await r.body()).length / 1024; } catch {} });
const cuadros = (ms) => p.evaluate((ms) => new Promise((ok) => { const t = []; let l = performance.now(); const f = l + ms; const r = (n) => { t.push(n - l); l = n; if (n < f) requestAnimationFrame(r); else { t.shift(); t.sort((a, b) => a - b); ok(`${Math.round(1000 * t.length / t.reduce((a, b) => a + b, 0))} fps, p95 ${t[Math.floor(t.length * .95)].toFixed(0)} ms, peor ${t.at(-1).toFixed(0)} ms`); } }; requestAnimationFrame(r); }), ms);
const pasea = async (y) => { for (let i = 0; i < 90; i++) { await p.mouse.move(480 + (i % 45) * 19, y + (i % 7) * 4); await p.waitForTimeout(16); } };
if (modo === "normal") { await p.goto(U + "/es/pcconfig/"); await p.waitForTimeout(2500); kb = 0; } // el Chrome de prueba nace vacío: la primera página paga su arranque
const t0 = Date.now(); await p.goto(U + "/es/", { waitUntil: "load" }); console.log(modo, "| cargada en", Date.now() - t0, "ms");
console.log("entrada   ", await cuadros(3000)); await p.waitForTimeout(1500);
console.log("quieta    ", await cuadros(1500), "| descargado", Math.round(kb), "KB", "| modo ligero:", await p.evaluate(() => document.documentElement.hasAttribute("data-ligera")));
let m = cuadros(1800); await pasea(620); console.log("ratón     ", await m);
for (const id of (process.env.IDS ?? "fragance,ia-video,yobody").split(",")) { m = cuadros(1500); await p.evaluate((id) => document.querySelector(`[data-mark][href*="${id}"]`).click(), id); console.log("cambio    ", id, await m); m = cuadros(1800); await pasea(400); console.log("  3D      ", id, await m); }
m = cuadros(1800); await pasea(820); console.log("línea     ", await m);
console.log("modo ligero al final:", await p.evaluate(() => document.documentElement.hasAttribute("data-ligera")));
await b.close();
