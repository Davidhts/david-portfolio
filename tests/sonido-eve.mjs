// Comprueba los cuatro vídeos con sonido de Eve: cada uno suena desde el principio y calla al anterior. Uso: node tests/sonido-eve.mjs [carpeta para capturas]
import { chromium } from "playwright";
const U = process.env.URL ?? "http://localhost:3200", out = process.argv[2], b = await chromium.launch({ channel: "chrome" }), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "bien " : "FALLO", n, x); };
const st = () => p.evaluate(() => [...document.querySelectorAll(".sound")].map((s) => { const v = s.parentElement.querySelector("video"); return { mudo: v.muted, t: +v.currentTime.toFixed(1), pausa: v.paused, audio: v.webkitAudioDecodedByteCount, dur: Math.round(v.duration) }; }));
await p.goto(U + "/es/eve/?paso=2"); await p.waitForTimeout(6000);
let s = await st(); ok("cuatro vídeos en marcha y en silencio", s.length === 4 && s.every((v) => v.mudo && !v.pausa), JSON.stringify(s));
for (let i = 0; i < 4; i++) {
  const r = await p.locator(".sound button").nth(i).boundingBox(); await p.mouse.move(r.x + 20, r.y + r.height / 2, { steps: 4 }); await p.waitForTimeout(700);
  if (out && i === 1) await p.screenshot({ path: `${out}/e1.png` });
  const q = await p.locator(".sound svg").nth(i).boundingBox(); await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(1100); s = await st();
  ok(`vídeo ${i + 1}: suena él solo y desde el principio`, s.every((v, k) => v.mudo === (k !== i)) && s[i].t < 2 && !s[i].pausa && s[i].audio > 0 && s.every((v) => !v.pausa), JSON.stringify(s.map((v) => [v.mudo, v.t, v.dur])));
  if (out && (i === 1 || i === 3)) await p.screenshot({ path: `${out}/e${i + 1}.png` });
}
const q = await p.locator(".sound svg").nth(3).boundingBox(); await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(700); ok("se silencia", (await st()).every((v) => v.mudo));
await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(500); await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press("ArrowUp"); await p.waitForTimeout(1300); ok("al cambiar de slide, silencio", (await st()).every((v) => v.mudo), p.url());
console.log("fallos", bad, "errores", errs); await b.close();
