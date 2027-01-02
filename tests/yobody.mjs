// Yobody: los siete pasos en 3D y la llamada de JJ. Uso: node tests/yobody.mjs [carpeta para capturas]
import { chromium } from "playwright";
const U = process.env.URL ?? "http://localhost:3200", out = process.argv[2];
const b = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=user-gesture-required"] }), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(String(e))); p.on("response", (r) => { if (r.status() >= 400) errs.push(r.status() + " " + r.url()); });
let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "bien " : "FALLO", n, x); };
const llama = () => p.evaluate(() => { const a = document.querySelector(".llamada audio"), d = document.querySelector(".llamada"), r = d.querySelector(".sound").getBoundingClientRect(); return { on: "on" in d.dataset, pausa: a.paused, mudo: a.muted, t: +a.currentTime.toFixed(1), dur: a.duration, vol: a.volume, x: r.x, y: r.y, w: r.width, h: r.height }; });
await p.goto(U + "/es/yobody/"); await p.waitForSelector(".app3d[data-ready]", { timeout: 20000 });
ok("el 3D está listo", true); await p.waitForTimeout(1500);
ok("las capturas planas no se ven", await p.evaluate(() => [...document.querySelectorAll(".cards .card")].every((c) => getComputedStyle(c).visibility === "hidden")));
const titles = []; for (let i = 0; i < 3; i++) { titles.push(await p.textContent(".title")); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(1300); }
await p.waitForTimeout(1500); let c = await llama();
ok("llega la llamada, en silencio hasta que se contesta", c.on && c.pausa, JSON.stringify(c)); ok("dura menos de 10 segundos: solo la presentación", c.dur > 7 && c.dur < 10, c.dur);
const m = await p.locator(".app3d").boundingBox(); ok("el botón cae sobre el móvil", c.x > m.x + 800 && c.x + c.w < 1100 && c.y > 560 && c.y + c.h < 760, [c.x, c.y].map(Math.round).join());
await p.mouse.click(c.x + c.w / 2, c.y + c.h / 2); await p.waitForTimeout(3200); c = await llama(); if (out) await p.screenshot({ path: out + "/yL1.png" });
ok("al contestar se oye", !c.pausa && !c.mudo && c.t > 2 && c.vol > 0.5, JSON.stringify(c)); 
await p.mouse.move(200, 500); await p.waitForTimeout(2600); const q = await llama(); ok("el control se encoge solo", q.w < c.w * 0.5, Math.round(c.w) + " -> " + Math.round(q.w));
await p.waitForTimeout(4500); c = await llama(); ok("al terminar vuelve a sonar la llamada y se puede repetir", c.pausa && c.mudo && await p.evaluate(() => !("on" in document.querySelector(".llamada .sound").dataset)));
await p.mouse.click(c.x + c.w / 2, c.y + c.h / 2); await p.waitForTimeout(900); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(1500); c = await llama(); ok("al pasar de sección se cuelga", c.pausa && !c.on);
for (let i = 0; i < 2; i++) { await p.keyboard.press("ArrowDown"); await p.waitForTimeout(1500); } ok("siete pasos", new URL(p.url()).search === "?paso=7", p.url());
await p.keyboard.press("ArrowDown"); await p.waitForTimeout(2600); ok("sigue a Game Tape", /game-tape/.test(p.url())); await p.keyboard.press("ArrowUp"); await p.waitForTimeout(3000); ok("y vuelve al último paso", /yobody\/\?paso=7/.test(p.url())); if (out) await p.screenshot({ path: out + "/yL2.png" });
await p.locator(".lang").click(); await p.waitForTimeout(300); ok("en inglés", /new edition/.test(await p.textContent(".title")) || /edition/.test(await p.evaluate(() => document.querySelector(".title").innerText)));
console.log("fallos", bad, "errores", errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
