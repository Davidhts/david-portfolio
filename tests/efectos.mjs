// Capturas de los efectos del ratón. Uso: node tests/efectos.mjs <carpeta> [ancho] [alto]
import { chromium } from "playwright";
const [out, w = 1440, h = 900] = process.argv.slice(2), W = +w, H = +h;
const b = await chromium.launch({ channel: "chrome" });
const run = async (n, path, pts, wait = 4600) => {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on("pageerror", (e) => console.log(n, "ERROR", e.message));
  await p.goto(`${process.env.URL ?? "http://localhost:3200"}/es/${path}`); await p.waitForTimeout(wait);
  await p.screenshot({ path: `${out}/${n}.png` });
  let i = 0; for (const [x, y] of pts) { await p.mouse.move(x * W - 5, y * H); await p.mouse.move(x * W, y * H, { steps: 3 }); await p.waitForTimeout(1000); await p.screenshot({ path: `${out}/${n}-r${++i}.png` }); }
  await p.close();
};
await Promise.all([
  run("inicio", "", [[0.27, 0.66], [0.64, 0.66]]),
  run("linea", "yobody/", [[0.68, 0.92], [0.1, 0.92], [0.97, 0.92]]),
  run("pc1", "pcconfig/", [[0.8, 0.3]]),
  run("pc2", "pcconfig/?paso=2", [[0.55, 0.6]]),
  run("frag1", "fragance/", [[0.7, 0.3]]),
  run("eve", "eve/", [[0.6, 0.6]]),
  run("app", "yobody/?paso=3", [[0.6, 0.5]]),
]);
await b.close();
