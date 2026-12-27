// Mide el peor fotograma de cada paso en la primera visita. Uso: node tests/parones.mjs
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", headless: false, args: ["--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-features=CalculateNativeWinOcclusion"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto((process.env.URL ?? "http://localhost:3200") + "/es/"); await p.waitForTimeout(4500);
await p.evaluate(() => { window.g = 0; let l = performance.now(); const r = (n) => { window.g = Math.max(window.g, n - l); l = n; requestAnimationFrame(r); }; requestAnimationFrame(r); });
let peor = 0;
for (let i = 0; i < 41; i++) {
  await p.evaluate(() => { window.g = 0; }); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(1500);
  const [g, u] = await p.evaluate(() => [window.g, location.pathname + location.search]); peor = Math.max(peor, g);
  if (g > 60) console.log(u, Math.round(g) + " ms");
}
console.log("peor", Math.round(peor), "final", p.url()); await b.close();
