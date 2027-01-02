import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { buildImac, IMAC_W, rounded, screenMaterial } from "./imac";
import { power } from "./power";

/** Los siete pasos del proyecto de Yobody: tres iPhones y un iMac que entran, salen y cambian de pantalla. */
export type AppStep = "coaches" | "cerebro" | "ask" | "llamada" | "comunidad" | "panel" | "ediciones";
type Who = "jj" | "mike" | "toni" | "mac";
/** x, y, z y s (alto del móvil o ancho del iMac) en unidades U: el alto de la zona central. Ángulos en grados */
type P = { x: number; y: number; z: number; s: number; yaw: number; pitch: number; roll: number };
const WHO: Who[] = ["jj", "mike", "toni", "mac"];
const p = (x: number, y: number, z: number, s: number, yaw: number, pitch: number, roll = 0): P => ({ x, y, z, s, yaw, pitch, roll });
const AWAY: Record<Who, P> = { jj: p(0, -1.5, 0, 0.9, 50, 10), mike: p(-1.5, 0.05, -0.3, 0.8, 100, 0, 8), toni: p(1.5, 0.05, -0.3, 0.8, -100, 0, -8), mac: p(0.1, -1.55, -0.3, 1.3, -60, 12) };
const SHOTS: Record<AppStep, Partial<Record<Who, P>>> = {
  coaches: { jj: p(0, 0, 0.1, 0.97, 0, 2), mike: p(-0.485, 0.005, -0.14, 0.9, 27, 2, 1.5), toni: p(0.485, 0.005, -0.14, 0.9, -27, 2, -1.5) },
  cerebro: { jj: p(0, 0, 0, 0.95, -11, 3) },
  ask: { jj: p(0.05, -0.125, 0, 1.36, -21, 7, 1) },
  llamada: { jj: p(0, 0, 0.02, 0.97, 10, 2) },
  comunidad: { jj: p(0, 0.01, 0.12, 0.93, -6, 3, -2), mike: p(-0.48, 0.035, -0.12, 0.84, 24, 3, -7), toni: p(0.48, -0.03, -0.12, 0.84, -28, 3, 5) },
  panel: { mac: p(0, 0, 0, 1.15, -15, 5) },
  ediciones: { mac: p(-0.13, 0.015, -0.18, 1.2, 17, 4), jj: p(0.44, -0.04, 0.37, 0.72, -15, 3, 1) },
};
/** pantalla de cada equipo al llegar a cada paso */
const SCREENS: Record<AppStep, Partial<Record<Who, string>>> = {
  coaches: { jj: "jj", mike: "mike", toni: "toni" }, cerebro: { jj: "c1" }, ask: { jj: "ask" }, llamada: { jj: "llamada" },
  comunidad: { jj: "comunidad", mike: "plan", toni: "ranking" }, panel: { mac: "panel" }, ediciones: { mac: "estudio-mike", jj: "mike-alta" },
};
/** Lo que se despega de la pantalla: de qué captura sale, su recorte (píxeles de 946 x 2048), su sitio y su tamaño */
type Chip = { s: string; box: [number, number, number, number]; r: number; x: number; y: number; z: number; k: number; turn: number };
const DATA: Chip[] = [
  { s: "c1", box: [262, 1086, 661, 1212], r: 26, x: -0.43, y: 0.385, z: 0.12, k: 1.4, turn: 10 },
  { s: "c2", box: [51, 1126, 884, 1352], r: 34, x: 0.53, y: 0.39, z: 0.02, k: 0.95, turn: -12 },
  { s: "c3", box: [297, 814, 634, 934], r: 58, x: -0.63, y: 0.245, z: -0.04, k: 1.3, turn: 14 },
  { s: "c4", box: [49, 922, 447, 1090], r: 32, x: 0.4, y: 0.205, z: 0.16, k: 1.12, turn: -8 },
  { s: "c5", box: [172, 1284, 756, 1722], r: 40, x: -0.455, y: 0.025, z: 0.08, k: 1.08, turn: 11 },
  { s: "c6", box: [126, 1166, 802, 1590], r: 40, x: 0.515, y: -0.025, z: 0.05, k: 1.08, turn: -12 },
  { s: "c7", box: [126, 1160, 802, 1584], r: 40, x: -0.51, y: -0.325, z: 0.04, k: 1.08, turn: 13 },
  { s: "c8", box: [266, 470, 684, 925], r: 44, x: 0.43, y: -0.335, z: 0.12, k: 1.08, turn: -9 },
];
const TALK: Chip[] = [
  { s: "ask", box: [400, 671, 899, 765], r: 42, x: 0, y: 0, z: 0.05, k: 1.13, turn: 0 },
  { s: "ask", box: [139, 793, 842, 1512], r: 42, x: 0, y: 0, z: 0.045, k: 1.04, turn: 0 },
];
// volumen de la voz de la llamada, 20 valores por segundo
const VOICE = "0000960200000000000000000000049439999999899651241220047887530000000000001247865765520000000000000000000000000000000000000597514977643320049741667642543322443237985200000000";

// iPhone, en centímetros
const W = 7.15, H = 14.96, T = 0.84, R = 1.2, SW = 6.73, SH = 14.57, FOV = 24, rad = Math.PI / 180;
const DESK = ["panel", "usuarios", "clientes", "estudio-mike", "estudio-toni"];

/** rectángulo redondeado con coordenadas de textura; box = trozo de la captura (946 x 2048) */
function sheet(w: number, h: number, r: number, box?: number[]) {
  const g = new THREE.ShapeGeometry(rounded(w, h, r, r, r, r), 14), q = g.attributes.position, uv = new Float32Array(q.count * 2), [x0, y0, x1, y1] = box ?? [0, 0, 946, 2048];
  for (let i = 0; i < q.count; i++) { uv[i * 2] = (x0 + (q.getX(i) / w + 0.5) * (x1 - x0)) / 946; uv[i * 2 + 1] = 1 - (y1 + (q.getY(i) / h + 0.5) * (y0 - y1)) / 2048; }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g;
}
function softBox(w: number, h: number, r: number, blur: number, color: string) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetX = w * 2; g.beginPath(); g.roundRect(blur - w * 2, blur, w - blur * 2, h - blur * 2, r); g.fill();
  return new THREE.CanvasTexture(c);
}

function buildPhone(screen: THREE.Material, tint: string, back: string, shade: THREE.Texture) {
  const g = new THREE.Group(), b = 0.13;
  const metal = new THREE.MeshStandardMaterial({ color: tint, metalness: 0.9, roughness: 0.28 }), glass = new THREE.MeshStandardMaterial({ color: "#050506", roughness: 0.12, metalness: 0.2 });
  const add = (q: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new THREE.ExtrudeGeometry(rounded(W - b * 2, H - b * 2, R - b, R - b, R - b, R - b), { depth: T - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 6, curveSegments: 22 }), metal, 0, 0, -T / 2 + b);
  add(sheet(W - 0.17, H - 0.17, R - 0.08), glass, 0, 0, T / 2 + 0.004);
  add(sheet(SW, SH, 1.0), screen, 0, 0, T / 2 + 0.014);
  add(sheet(2.08, 0.6, 0.3), new THREE.MeshBasicMaterial({ color: "#000" }), 0, SH / 2 - 0.5, T / 2 + 0.024);
  add(new THREE.CircleGeometry(0.1, 20), new THREE.MeshStandardMaterial({ color: "#10131f", roughness: 0.15 }), 0.74, SH / 2 - 0.5, T / 2 + 0.03);
  // trasera: cristal mate, módulo de cámaras
  const rear = new THREE.MeshStandardMaterial({ color: back, roughness: 0.42, metalness: 0.25 });
  add(sheet(W - 0.17, H - 0.17, R - 0.08), rear, 0, 0, -T / 2 - 0.004).rotation.y = Math.PI;
  const plate = add(new RoundedBoxGeometry(3.7, 3.7, 0.24, 5, 0.1), rear, 1.5, H / 2 - 2.12, -T / 2 - 0.08); plate.renderOrder = 0;
  const ring = new THREE.CylinderGeometry(0.76, 0.76, 0.2, 36), lens = new THREE.CylinderGeometry(0.6, 0.6, 0.22, 36); ring.rotateX(Math.PI / 2); lens.rotateX(Math.PI / 2);
  const dark = new THREE.MeshStandardMaterial({ color: "#08090d", roughness: 0.06, metalness: 0.3 });
  [[2.38, 1.24], [2.38, 3.0], [0.68, 2.12]].forEach(([x, y]) => { add(ring, metal, x, H / 2 - y, -T / 2 - 0.24); add(lens, dark, x, H / 2 - y, -T / 2 - 0.26); });
  // botones
  const key = (x: number, y: number, h: number) => add(new RoundedBoxGeometry(0.12, h, 0.3, 3, 0.05), metal, x, y, 0);
  key(-W / 2, 4.2, 0.75); key(-W / 2, 2.75, 1.25); key(-W / 2, 1.15, 1.25); key(W / 2, 2.3, 2.0);
  const drop = add(new THREE.PlaneGeometry(W * 1.62, H * 1.3), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity: 0.55 }), 0, -0.9, -2.4); drop.renderOrder = -2;
  return { g, drop, metal };
}

export function createApp(canvas: HTMLCanvasElement, base: string, font: string, words: { call: string; live: string }, onReady: () => void, onPin: (x: number, y: number, k: number) => void) {
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 10, 9000); scene.environmentIntensity = 0.8;
  const sun = new THREE.DirectionalLight("#ffffff", 1.3); sun.position.set(-40, 70, 90); scene.add(sun);
  const info = gl.getContext().getExtension("WEBGL_debug_renderer_info"), soft = /swiftshader|llvmpipe|software|basic render/i.test(info ? String(gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL)) : "");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, still = () => soft || power() === 2;
  let tired = false; const alive = () => !still() && !calm && !tired && power() === 0; // flota y late solo si al equipo le sobra
  const best = () => Math.min(devicePixelRatio, soft ? 1 : 2);

  const root = new THREE.Group(); scene.add(root);
  const shade = softBox(256, 420, 40, 46, "rgba(52,26,54,.62)"), chipShade = softBox(256, 160, 26, 30, "rgba(52,26,64,.5)");
  const blank = new THREE.DataTexture(new Uint8Array([244, 241, 248, 255]), 1, 1); blank.needsUpdate = true;
  const mats = Object.fromEntries(WHO.map((w) => [w, screenMaterial(blank, w === "mac" ? "y" : "x")])) as Record<Who, THREE.ShaderMaterial>;
  const phones = { jj: buildPhone(mats.jj, "#cdb9a8", "#d8c6b8", shade), mike: buildPhone(mats.mike, "#3c3d42", "#26272b", shade), toni: buildPhone(mats.toni, "#a9bdb7", "#c3d4ce", shade) };
  const mac = buildImac(mats.mac, false), body: Record<Who, THREE.Object3D> = { jj: phones.jj.g, mike: phones.mike.g, toni: phones.toni.g, mac };
  const hold = Object.fromEntries(WHO.map((w) => { const g = new THREE.Group(); g.add(body[w]); g.visible = false; root.add(g); return [w, g]; })) as Record<Who, THREE.Group>;
  mac.position.y = 8.3;

  // el cerebro: los anillos del logo de Yobody girando detrás del móvil; durante la llamada son las ondas de la voz
  const brain = new THREE.Group(); root.add(brain); brain.renderOrder = -3;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: 0 }, k: { value: 0 } }, vertexShader: "varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform float o, k; varying vec2 v; void main(){ float d = length(v); vec3 c = mix(vec3(.93,.46,.24), vec3(.44,.28,.66), smoothstep(-.5, .6, v.x - v.y * .6)); gl_FragColor = vec4(c, o * (.34 + k * .2) * pow(max(0., 1. - d), 1.7)); }" }));
  halo.position.z = -0.6; halo.renderOrder = -4; brain.add(halo);
  const rings = [0, 1, 2].map((i) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: 0 }, t: { value: 0 }, f: { value: 1 } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform float o, t, f; varying vec2 v; void main(){ float a = fract(v.x - t); float head = mix(1., .2 + .8 * pow(sin(a * 3.1416), 2.), f); vec3 c = mix(vec3(.44,.28,.66), vec3(.9,.42,.2), .5 + .5 * sin((v.x + t) * 6.283)); gl_FragColor = vec4(c, o * head); }" });
    const q = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.003, 8, 180), m); q.renderOrder = -3; brain.add(q); return q;
  });
  const dot = new THREE.CircleGeometry(0.0075, 20), sparks = DATA.map((_, i) => { const q = new THREE.Mesh(dot, new THREE.MeshBasicMaterial({ color: i % 2 ? "#7a4fb0" : "#e0662f", transparent: true, opacity: 0, depthWrite: false })); q.renderOrder = 2; root.add(q); return q; });

  // texto vivo de la llamada, sobre la pantalla del móvil de JJ
  const paper = document.createElement("canvas"); paper.width = 760; paper.height = 560; const ink = paper.getContext("2d")!, inkMap = new THREE.CanvasTexture(paper); inkMap.colorSpace = THREE.SRGBColorSpace;
  const callUi = new THREE.Mesh(new THREE.PlaneGeometry(SW, (SW * 560) / 760), new THREE.MeshBasicMaterial({ map: inkMap, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); callUi.position.set(0, -1.35, T / 2 + 0.03); phones.jj.g.add(callUi);
  let line: HTMLAudioElement | null = null, label = words;
  const write = () => {
    const g = ink, t = line ? line.currentTime : 0; g.clearRect(0, 0, 760, 560); g.textAlign = "center"; g.fillStyle = "#fff";
    g.font = `600 78px ${font}`; g.fillText("JJ Smith", 380, 120);
    g.font = `500 38px ${font}`; g.fillStyle = "rgba(255,255,255,.72)"; g.fillText(line ? `${label.live}  0:${String(Math.floor(t)).padStart(2, "0")}` : label.call, 380, 184);
    if (line) { const at = Math.floor(t * 20); for (let i = 0; i < 29; i++) { const d = Math.abs(i - 14), v = Number(VOICE[at - Math.floor(d * 0.7)] ?? 0) / 9, h = 9 + v * 150 * (1 - d / 18) * (0.72 + 0.28 * Math.sin(i * 2.4 + t * 9)); g.fillStyle = `rgba(255,255,255,${0.95 - d * 0.04})`; g.beginPath(); g.roundRect(124 + i * 18, 340 - h / 2, 9, h, 5); g.fill(); } }
    inkMap.needsUpdate = true;
  };

  // capturas: primero las tres del principio; el resto, de una en una para no dar tirones
  const load = new THREE.TextureLoader(), tex: Record<string, THREE.Texture> = {}, wait: Record<string, Promise<void>> = {};
  let dead = false, queue = Promise.resolve();
  const need = (k: string) => wait[k] ??= load.loadAsync(`${base}/media/i/ya-${k}.webp`).then((t) => new Promise<void>((ok) => {
    queue = queue.then(async () => { if (dead) { t.dispose(); ok(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = gl.capabilities.getMaxAnisotropy(); gl.initTexture(t); tex[k] = t; ok(); await new Promise((r) => setTimeout(r, 40)); });
  }));
  const ORDER = ["jj", "mike", "toni", ...DATA.map((c) => c.s), "ask", "llamada", "comunidad", "plan", "ranking", "mike-alta", "toni-alta", ...DESK];

  // recortes que se despegan de la pantalla
  const k0 = SW / 946;
  const makeChip = (c: Chip) => {
    const w = (c.box[2] - c.box[0]) * k0, h = (c.box[3] - c.box[1]) * k0, g = new THREE.Group();
    const face = new THREE.Mesh(sheet(w, h, c.r * k0, c.box), new THREE.MeshBasicMaterial({ map: blank, toneMapped: false })), edge = new THREE.Mesh(sheet(w + 0.07, h + 0.07, c.r * k0 + 0.035), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); edge.position.z = -0.012;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.32, h * 1.5), new THREE.MeshBasicMaterial({ map: chipShade, transparent: true, depthWrite: false, opacity: 0 })); sh.position.set(0, -0.16, -0.3); sh.renderOrder = -1;
    g.add(face, edge, sh); g.visible = false; root.add(g);
    need(c.s).then(() => { (face.material as THREE.MeshBasicMaterial).map = tex[c.s] ?? blank; });
    return { c, g, sh, ox: ((c.box[0] + c.box[2]) / 2 - 473) * k0, oy: (1024 - (c.box[1] + c.box[3]) / 2) * k0, s: { k: 0 } }; // k: 0 en la pantalla, 1 en su sitio
  };
  const data = DATA.map(makeChip), talk = TALK.map(makeChip);

  // estado que mueven las animaciones
  const s = Object.fromEntries(WHO.map((w) => [w, { ...AWAY[w] }])) as Record<Who, P>, fx = { brain: 0, wave: 0, call: 0, ring: 0, mx: 0, my: 0, beat: 0, hit: 0 };
  let size = { w: 0, h: 0, x: 0, y: 0, u: 1 }, dirty = true, ready = false, step: AppStep = "coaches", auto: gsap.core.Timeline | null = null, want: Partial<Record<Who, string>> = {}, on = false;
  const touch = () => { dirty = true; };

  let sharp = 2, before = 0, run = 0, sum = 0, slow = 0, rest = 0, used = 0;
  const points = (r: number) => { if (r === used) return; used = r; gl.setPixelRatio(r); gl.setSize(size.w, size.h, false); };
  const pace = (now: number) => {
    const d = now - before; before = now; if (d > 250) { run = sum = 0; return; }
    sum += d; if (++run < 12) return; const mean = sum / run; run = sum = 0;
    if (mean <= 21) { slow = Math.max(0, slow - 0.5); return; }
    if (++slow >= 2) { slow = 0; if (sharp > 0.9) { sharp = Math.max(0.85, Math.min(sharp, best()) * 0.75); canvas.dataset.nitidez = sharp.toFixed(2); } else tired = true; }
  };
  const v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), flat = new THREE.Quaternion(), eul = new THREE.Euler(), scr = new THREE.Vector3();
  const frame = () => {
    if (dead || !ready || !size.w) return;
    const now = performance.now(), t = now / 1000, live = on && alive();
    if (!dirty && !live && !line) { if (!rest || now - rest < 180) return; rest = 0; points(best()); }
    else { dirty = false; if (still() || sharp >= best()) { rest = 0; points(best()); } else { rest = now; points(sharp); } if (!still()) pace(now); }
    const U = size.u, sway = live ? 1 : 0;
    WHO.forEach((w, i) => {
      const a = s[w], g = hold[w]; g.visible = Math.abs(a.y) < 1.45 && Math.abs(a.x) < 1.42; if (!g.visible) return;
      const fl = sway * (w === "mac" ? 0.35 : 1), shake = w === "jj" && fx.ring ? Math.sin(now / 17) * fx.ring : 0;
      g.position.set((a.x + shake * 0.0035) * U, (a.y + Math.sin(t * 0.95 + i * 1.9) * 0.006 * fl) * U, a.z * U);
      g.rotation.set((a.pitch + fx.my + Math.sin(t * 0.8 + i) * 0.7 * fl) * rad, (a.yaw + fx.mx + Math.sin(t * 0.62 + i * 2.1) * 1.5 * fl) * rad, (a.roll + shake * 0.9) * rad);
      g.scale.setScalar((a.s * U) / (w === "mac" ? IMAC_W : H));
      if (w !== "mac") { const m = phones[w].drop; m.visible = Math.cos(a.yaw * rad) > 0.1; (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.max(0, Math.cos(a.yaw * rad)); }
      mats[w].uniforms.g.value = (a.yaw + fx.mx) / 60;
    });
    hold.jj.updateMatrixWorld();
    const place = (c: (typeof data)[number], i: number, stuck: boolean) => {
      const k = c.s.k; c.g.visible = k > 0.002 && hold.jj.visible; if (!c.g.visible) return;
      // sale de su sitio exacto en la pantalla y vuela con una curva hasta el suyo
      scr.set(c.ox, c.oy, T / 2 + 0.05); hold.jj.localToWorld(scr); hold.jj.getWorldQuaternion(q4); const sc0 = (s.jj.s * U) / H;
      if (stuck) { scr.set(c.ox, c.oy, T / 2 + 0.05 + c.c.z * k * H); hold.jj.localToWorld(scr); c.g.position.copy(scr); c.g.quaternion.copy(q4); c.g.scale.setScalar(sc0 * (1 + (c.c.k - 1) * k)); }
      else {
        const e = k, bend = Math.sin(Math.min(1, e) * Math.PI) * 0.22, bob = sway * Math.sin(t * 0.9 + i * 1.3) * 0.008;
        v3.set(c.c.x * U, (c.c.y + bob) * U, c.c.z * U); c.g.position.lerpVectors(scr, v3, e); c.g.position.z += bend * U;
        flat.setFromEuler(eul.set((fx.my * 1.3 + sway * Math.sin(t * 0.7 + i) * 1.6) * rad, (c.c.turn + fx.mx * 1.5) * rad, sway * Math.sin(t * 0.55 + i * 2) * 0.8 * rad)); c.g.quaternion.slerpQuaternions(q4, flat, Math.min(1, e));
        c.g.scale.setScalar(sc0 * (1 + (c.c.k - 1) * e));
      }
      (c.sh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k * 1.4) * (stuck ? 0.75 : 0.9);
    };
    data.forEach((c, i) => place(c, i, false)); talk.forEach((c, i) => place(c, i, true));
    sparks.forEach((q, i) => {
      const c = data[i], ph = (t * 0.38 + i * 0.37) % 1, o = live ? fx.brain * Math.min(1, Math.max(0, c.s.k * 4 - 3)) * Math.sin(ph * Math.PI) : 0; q.visible = o > 0.02; if (!q.visible) return;
      const e = ph * ph * (3 - 2 * ph); q.scale.setScalar(U * (1 - ph * 0.35)); q.position.set(c.g.position.x * (1 - e * 0.72), c.g.position.y * (1 - e * 0.5) + Math.sin(ph * Math.PI) * 0.025 * U, c.g.position.z * (1 - e) - 0.06 * U * e - 0.01 * U); (q.material as THREE.MeshBasicMaterial).opacity = o;
    });
    // anillos
    const B = Math.max(fx.brain, fx.wave); brain.visible = B > 0.003;
    if (brain.visible) {
      const vol = line ? Number(VOICE[Math.floor(line.currentTime * 20)] ?? 0) / 9 : 0; fx.beat += ((line ? vol : 0) - fx.beat) * 0.25;
      brain.position.set(s.jj.x * U * 0.6, 0, -0.16 * U); brain.scale.setScalar(U);
      const hm = (halo.material as THREE.ShaderMaterial).uniforms; hm.o.value = B; hm.k.value = fx.beat + fx.brain * (live ? 0.5 + 0.5 * Math.sin(t * 2.2) : 0.5);
      rings.forEach((r, i) => {
        const u = (r.material as THREE.ShaderMaterial).uniforms, w = fx.wave;
        if (w > fx.brain) { const ph = live || line ? (t * (line ? 0.55 : 0.42) + i / 3) % 1 : (i + 1) / 4; r.rotation.set(0, 0, 0); r.position.set(0, 0, 0); r.scale.setScalar(0.62 + ph * (1.05 + fx.beat * 0.25)); u.f.value = 0; u.o.value = w * Math.sin(ph * Math.PI) * (line ? 0.25 + fx.beat * 0.6 : 0.5); u.t.value = t * 0.05; }
        else { // el logo: tres círculos desplazados que giran despacio y crecen un poco con cada dato
          const a = i * 2.1 + t * 0.35 * sway; r.rotation.set(0, 0, i * 2 + t * (0.25 + i * 0.07) * (i % 2 ? -1 : 1) * sway); r.position.set(Math.cos(a) * 0.035, Math.sin(a) * 0.035, 0); r.scale.setScalar(1.16 + i * 0.11 + fx.hit * 0.04 * (i + 1)); u.f.value = 1; u.o.value = fx.brain * (0.5 + fx.hit * 0.35); u.t.value = 0; }
      });
    }
    (callUi.material as THREE.MeshBasicMaterial).opacity = fx.call; callUi.visible = fx.call > 0.01;
    if (line && callUi.visible) write();
    gl.render(scene, cam);
    if (step === "llamada") { v3.set(0, -5.35, T / 2); hold.jj.localToWorld(v3).project(cam); onPin(((v3.x + 1) / 2) * size.w, ((1 - v3.y) / 2) * size.h, (s.jj.s * U * SW) / H); }
  };
  gsap.ticker.add(frame);

  /** cambia la pantalla de un equipo; dir: hacia dónde empuja. 0 = de golpe */
  const show = (w: Who, k: string, dir: number, delay = 0) => {
    if (want[w] === k) return; want[w] = k;
    need(k).then(() => {
      if (dead || want[w] !== k || !tex[k]) return;
      const u = mats[w].uniforms; gsap.killTweensOf(u.k);
      if (u.k.value > 0.5) u.a.value = u.b.value;
      if (!dir || u.a.value === blank || still()) { u.a.value = tex[k]; u.k.value = 0; touch(); return; }
      u.dir.value = dir; u.b.value = tex[k]; u.k.value = 0;
      gsap.to(u.k, { value: 1, duration: w === "mac" ? 0.95 : 0.62, delay, ease: "power3.inOut", onUpdate: touch, onComplete: () => { u.a.value = tex[k]; u.k.value = 0; touch(); } });
    });
  };

  // lo que pasa solo en cada paso, una vez que los equipos ya han llegado
  const script = (at: AppStep, t0: number) => {
    auto?.kill(); auto = null; const tl = gsap.timeline({ delay: t0, onUpdate: touch }), go = (f: () => void, t: number) => tl.call(f, undefined, t), quick = still() || calm;
    if (at === "cerebro") {
      DATA.forEach((c, i) => {
        const t = i * 1.75; if (i) go(() => show("jj", c.s, 1), t);
        if (!quick) tl.to(s.jj, { yaw: i % 2 ? 9 : -10, duration: 1.6, ease: "sine.inOut" }, t);
        tl.to(data[i].s, { k: 1, duration: quick ? 0.01 : 0.95, ease: "back.out(1.15)" }, t + 0.72);
        tl.fromTo(fx, { hit: 0 }, { hit: 1, duration: 0.28, ease: "power2.out" }, t + 1).to(fx, { hit: 0, duration: 0.7, ease: "power2.inOut" }, t + 1.28);
      });
      const end = DATA.length * 1.75 + 2.6; // después, el repaso: cada pantalla hace latir su dato
      const loop = () => { const l = gsap.timeline({ repeat: -1, onUpdate: touch }); auto = l; DATA.forEach((c, i) => { l.call(() => show("jj", c.s, 1), undefined, i * 2.3); l.to(data[i].s, { k: 1.07, duration: 0.3, ease: "power2.out", yoyo: true, repeat: 1 }, i * 2.3 + 0.7); if (!quick) l.to(s.jj, { yaw: i % 2 ? 9 : -10, duration: 2.1, ease: "sine.inOut" }, i * 2.3); }); l.to({}, { duration: 1.2 }); };
      go(loop, end);
    }
    if (at === "ask") talk.forEach((c, i) => tl.to(c.s, { k: 1, duration: quick ? 0.01 : 0.8, ease: "back.out(1.5)" }, 0.1 + i * 0.55));
    if (at === "llamada" && !quick) { const l = gsap.timeline({ repeat: -1, repeatDelay: 1.5, onUpdate: touch }); l.to(fx, { ring: 1, duration: 0.08 }).to(fx, { ring: 0, duration: 0.1 }, 0.55).to(fx, { ring: 1, duration: 0.08 }, 0.85).to(fx, { ring: 0, duration: 0.1 }, 1.4); tl.add(l); }
    if (at === "panel") { const l = gsap.timeline({ repeat: -1, onUpdate: touch }); ["clientes", "usuarios", "panel"].forEach((k, i) => l.call(() => show("mac", k, 1), undefined, 3.4 + i * 4)); l.to({}, { duration: 0.4 }); if (!quick) tl.fromTo(s.mac, { yaw: -15 }, { yaw: 12, duration: 9, ease: "sine.inOut", repeat: -1, yoyo: true }, 0); tl.add(l, 0); }
    if (at === "ediciones") {
      const l = gsap.timeline({ repeat: -1, onUpdate: touch });
      ["toni", "mike"].forEach((k, i) => { const t = 2.6 + i * 4.2; l.call(() => show("mac", "estudio-" + k, i ? -1 : 1), undefined, t); if (!quick) l.to(s.jj, { yaw: "+=360", duration: 1.5, ease: "power2.inOut" }, t + 0.35); l.call(() => show("jj", k + "-alta", 0), undefined, t + (quick ? 0.3 : 1.1)); });
      l.call(() => { s.jj.yaw -= quick ? 0 : 720; }, undefined, 9.6); tl.add(l, 0);
    }
    auto = tl;
  };
  const stopAuto = () => { auto?.kill(); auto = null; fx.ring = 0; };
  const chips = (at: AppStep, quick: boolean) => {
    [...data, ...talk].forEach((c, i) => { gsap.killTweensOf(c.s); if (c.s.k) gsap.to(c.s, { k: 0, duration: quick ? 0 : 0.42, delay: quick ? 0 : (i % 8) * 0.018, ease: "power2.in", onUpdate: touch, onComplete: touch }); });
    const d = quick ? 0 : 0.8;
    gsap.to(fx, { brain: at === "cerebro" ? 1 : 0, duration: d, delay: at === "cerebro" && !quick ? 0.5 : 0, overwrite: "auto", onUpdate: touch });
    gsap.to(fx, { wave: at === "llamada" ? 1 : 0, duration: d, delay: at === "llamada" && !quick ? 0.7 : 0, overwrite: "auto", onUpdate: touch });
    gsap.to(fx, { call: at === "llamada" ? 1 : 0, duration: at === "llamada" && !quick ? 0.35 : 0.12, delay: at === "llamada" && !quick ? 0.62 : 0, overwrite: "auto", onUpdate: touch });
  };
  const free = () => WHO.forEach((w) => gsap.killTweensOf(s[w]));

  const prepare = async () => {
    const breathe = () => new Promise<void>((ok) => { setTimeout(ok, 30); });
    await breathe(); if (dead) return;
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03, 0.1, 100, { size: 64 }).texture; pm.dispose();
    await breathe(); if (dead) return; WHO.forEach((w) => { hold[w].visible = true; }); brain.visible = true; await gl.compileAsync(scene, cam); await breathe();
  };
  write();
  Promise.all([...ORDER.slice(0, 3).map(need), prepare()]).then(() => { if (dead) return; ready = true; touch(); frame(); onReady(); ORDER.slice(3).reduce((a, k) => a.then(() => (dead ? undefined : need(k))), Promise.resolve() as Promise<unknown>); }).catch(() => {});

  return {
    resize(w: number, h: number, left: number, room: number, cy: number, tall: number) {
      size = { w, h, x: left + room / 2, y: cy, u: Math.min(tall * 0.96, room * 0.64) }; used = 0;
      const d = h / (2 * Math.tan((FOV * rad) / 2)); cam.aspect = w / h; cam.position.z = d; cam.near = d / 12; cam.far = d * 3; cam.setViewOffset(w, h, w / 2 - size.x, h / 2 - size.y, w, h); cam.updateProjectionMatrix(); dirty = true; frame();
    },
    to(at: AppStep, how: "fast" | "enter" | "move", dir: number) {
      const shots = SHOTS[at], cut = how === "fast" || still(); step = at; on = true; stopAuto(); free();
      s.jj.yaw = ((((s.jj.yaw + 180) % 360) + 360) % 360) - 180;
      const arrive = () => {
        chips(at, cut);
        WHO.forEach((w, i) => {
          const k = SCREENS[at][w], end = shots[w] ?? AWAY[w], out = Math.abs(s[w].x) > 1.3 || Math.abs(s[w].y) > 1.3;
          if (k) show(w, k, cut || out || how === "enter" ? 0 : dir, 0.18);
          if (cut) { Object.assign(s[w], end); return; }
          if (how === "enter") { Object.assign(s[w], shots[w] ? { ...end, x: end.x * 0.5, y: -1.4, yaw: end.yaw + 75, pitch: 14, roll: 0 } : AWAY[w]); if (shots[w]) gsap.to(s[w], { ...end, duration: 1.45, delay: i * 0.11, ease: "power3.out", onUpdate: touch }); return; }
          if (!shots[w]) { if (!out) gsap.to(s[w], { ...end, duration: 0.95, ease: "power2.in", onUpdate: touch }); return; }
          gsap.to(s[w], { ...end, duration: out ? 1.35 : 1.3, delay: out ? 0.28 + i * 0.05 : 0, ease: out ? "power3.out" : "power2.inOut", onUpdate: touch });
        });
        script(at, cut ? 0.4 : how === "enter" ? 1.5 : at === "ask" ? 0.95 : 1.2); touch();
      };
      if (still() && how !== "fast") { gsap.killTweensOf(canvas); gsap.to(canvas, { opacity: 0, duration: how === "enter" ? 0 : 0.18, onComplete: () => { arrive(); frame(); gsap.to(canvas, { opacity: 1, duration: 0.35, delay: 0.05, clearProps: "opacity" }); } }); return; }
      arrive();
    },
    leave() {
      stopAuto(); free(); chips("coaches", still()); gsap.to(fx, { brain: 0, wave: 0, duration: 0.3, overwrite: "auto" });
      if (still()) { gsap.to(canvas, { opacity: 0, duration: 0.3, clearProps: "opacity", onComplete: () => { WHO.forEach((w) => Object.assign(s[w], AWAY[w])); touch(); } }); return; }
      WHO.forEach((w, i) => { if (Math.abs(s[w].x) < 1.3 && Math.abs(s[w].y) < 1.3) gsap.to(s[w], { y: -1.5, yaw: s[w].yaw - 35, duration: 0.58, delay: i * 0.03, ease: "power2.in", onUpdate: touch }); });
    },
    off() { on = false; stopAuto(); },
    call(a: HTMLAudioElement | null) { line = a; if (a) { auto?.kill(); auto = null; gsap.to(fx, { ring: 0, duration: 0.1 }); } else if (step === "llamada" && on) script("llamada", 1.2); write(); touch(); },
    words(w: typeof words) { label = w; write(); touch(); },
    look(x: number, y: number) { if (still()) return; gsap.to(fx, { mx: x * 9, my: y * 5, duration: 0.9, ease: "power3.out", overwrite: "auto", onUpdate: touch }); },
    dispose() {
      dead = true; gsap.ticker.remove(frame); stopAuto(); free(); gsap.killTweensOf(fx); WHO.forEach((w) => gsap.killTweensOf(mats[w].uniforms.k)); [...data, ...talk].forEach((c) => gsap.killTweensOf(c.s));
      Object.values(tex).forEach((t) => t.dispose()); [shade, chipShade, inkMap, blank].forEach((t) => t.dispose());
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => q.dispose()); }); scene.environment?.dispose(); gl.dispose();
    },
  };
}
