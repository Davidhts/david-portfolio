// Comprueba los tres primeros slides de «Vídeos y avatares con IA»: bucles sin sonido, tres anuncios con sonido y nodos que se arrastran. Uso: node tests/avatares.mjs [carpeta para capturas]
import { chromium } from "playwright";
const U = process.env.URL ?? "http://localhost:3200", out = process.argv[2], b = await chromium.launch({ channel: "chrome" }), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "bien " : "FALLO", n, x); };
const vis = () => p.evaluate(() => [...document.querySelectorAll(".card")].filter((c) => +c.style.opacity > 0.5).map((c) => { const v = c.querySelector("video"), s = c.querySelector(".sound"), d = getComputedStyle(c.querySelector(".tilt"), "::before"); return { m: v?.currentSrc.split("/").pop(), x: Math.round(c.getBoundingClientRect().x), mudo: v?.muted, t: +(v?.currentTime ?? 0).toFixed(1), pausa: v?.paused, boton: !!s, sombra: +d.opacity || 0, audio: v?.webkitAudioDecodedByteCount }; }));
await p.goto(U + "/es/ia-video/"); await p.waitForTimeout(6000); let s = await vis();
ok("nueve avatares en marcha, en silencio y sin botones", s.length === 9 && s.every((v) => !v.pausa && v.mudo && !v.boton), s.map((v) => v.m).join(" "));
await p.waitForTimeout(6500); ok("siguen en bucle", (await vis()).every((v) => !v.pausa));
await p.keyboard.press("ArrowDown"); await p.waitForTimeout(3000); s = await vis();
ok("tres anuncios: 3, 1 y 2 de izquierda a derecha", [...s].sort((a, c) => a.x - c.x).map((v) => v.m).join() === "ad-s-3.mp4,ad-s-1.mp4,ad-s-2.mp4" && s.every((v) => !v.pausa && v.mudo), JSON.stringify(s.map((v) => [v.m, v.pausa])));
const boxes = p.locator(".card:has(.sound)");
for (let i = 0; i < 3; i++) {
  const r = await boxes.nth(i).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height * 0.4, { steps: 5 }); await p.waitForTimeout(800); s = await vis();
  ok(`anuncio ${i + 1}: los otros se oscurecen`, s.every((v, k) => (v.sombra > 0.4) === (k !== i)), JSON.stringify(s.map((v) => v.sombra)));
  if (out && i === 1) await p.screenshot({ path: `${out}/mT1.png` });
  const q = await boxes.nth(i).locator(".sound svg").boundingBox(); await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(1200); s = await vis();
  ok(`anuncio ${i + 1}: suena él solo y desde el principio`, s.every((v, k) => v.mudo === (k !== i)) && s[i].t < 2.2 && s[i].audio > 0 && !s[i].pausa, JSON.stringify(s.map((v) => [v.mudo, v.t])));
}
await p.keyboard.press("ArrowDown"); await p.waitForTimeout(4500); s = await vis();
ok("nodos: solo el vídeo de yoga, en silencio", s.length === 1 && s[0].m === "yoga.mp4" && s[0].mudo && !s[0].pausa, JSON.stringify(s));
const q = await boxes.nth(3).locator(".sound svg").boundingBox(); await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(1000); s = await vis(); ok("el vídeo de yoga suena", !s[0].mudo && s[0].audio > 0, JSON.stringify(s));
const wire = () => p.evaluate(() => [...document.querySelectorAll(".flow .wire")].map((w) => w.getAttribute("d"))), w0 = await wire(), n = await p.locator('.node[data-id=producto]').boundingBox();
await p.mouse.move(n.x + 40, n.y + 12); await p.waitForTimeout(200); ok("se ilumina su cable", await p.evaluate(() => document.querySelectorAll(".flow g[data-hot]").length) === 1);
await p.mouse.down(); await p.mouse.move(n.x - 60, n.y - 20, { steps: 6 }); await p.mouse.up(); const n1 = await p.locator('.node[data-id=producto]').boundingBox(), w1 = await wire();
ok("el nodo se arrastra y su cable lo sigue", n1.x < n.x - 80 && w1.filter((d, i) => d !== w0[i]).length === 1, `${Math.round(n.x)} -> ${Math.round(n1.x)}`);
if (out) await p.screenshot({ path: `${out}/mT2.png` });
await p.keyboard.press("ArrowDown"); await p.waitForTimeout(1500); await p.keyboard.press("ArrowUp"); await p.waitForTimeout(4200); ok("al volver, el nodo está en su sitio", Math.abs((await p.locator('.node[data-id=producto]').boundingBox()).x - n.x) < 3);
console.log("fallos", bad, "errores", errs); await b.close();
