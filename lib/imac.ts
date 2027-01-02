import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { power } from "./power";

/** Un encuadre. yaw y pitch en grados; size = ancho del equipo respecto al hueco; fx, fy = punto del equipo que queda en el centro (cm desde el centro del panel). */
export type Shot = { yaw: number; pitch: number; size: number; fx: number; fy: number; dx?: number; dy?: number; roll?: number };

// medidas del iMac de 24 pulgadas, en centímetros, sacadas de la foto
const W = 54.7, H = 37.46, R = 1.05, GLASS = 31.95, SW = 52.07, SH = 29.32, TOP = H / 2, FLOOR = -H / 2 - 8.7, SY = TOP - 1.33 - SH / 2;
const FOV = 24, rad = Math.PI / 180;

export function rounded(w: number, h: number, tl: number, tr: number, br: number, bl: number) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + tl, y); s.lineTo(x - tr, y); if (tr) s.absarc(x - tr, y - tr, tr, Math.PI / 2, 0, true);
  s.lineTo(x, -y + br); if (br) s.absarc(x - br, -y + br, br, 0, -Math.PI / 2, true);
  s.lineTo(-x + bl, -y); if (bl) s.absarc(-x + bl, -y + bl, bl, -Math.PI / 2, -Math.PI, true);
  s.lineTo(-x, y - tl); if (tl) s.absarc(-x + tl, y - tl, tl, Math.PI, Math.PI / 2, true);
  return s;
}

function shadowMap() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!, r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(24,32,52,.5)"); r.addColorStop(0.35, "rgba(24,32,52,.24)"); r.addColorStop(0.7, "rgba(24,32,52,.06)"); r.addColorStop(1, "rgba(24,32,52,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export const IMAC_W = W;
export function buildImac(screen: THREE.Material, edge = true) {
  const mac = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: "#b4b9c2", metalness: 0.85, roughness: 0.32 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); mac.add(o); return o; };
  const b = 0.14, T = 1.15;
  const body = new THREE.ExtrudeGeometry(rounded(W - b * 2, H - b * 2, R - b, R - b, R - b, R - b), { depth: T - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 20 });
  add(body, alu, 0, 0, -T + b);
  // marco blanco de cristal y barbilla
  add(new THREE.ShapeGeometry(rounded(W - 0.16, GLASS - 0.08, R - 0.08, R - 0.08, 0, 0), 20), new THREE.MeshStandardMaterial({ color: "#dfe3e9", roughness: 0.16 }), 0, TOP - GLASS / 2 - 0.04, 0.012);
  add(new THREE.ShapeGeometry(rounded(W - 0.16, H - GLASS - 0.08, 0, 0, R - 0.08, R - 0.08), 20), new THREE.MeshStandardMaterial({ color: "#a4aab4", roughness: 0.5 }), 0, -TOP + (H - GLASS) / 2 + 0.04, 0.012);
  if (edge) add(new THREE.PlaneGeometry(SW + 0.14, SH + 0.14), new THREE.MeshBasicMaterial({ color: "#07080a" }), 0, SY, 0.03);
  add(new THREE.PlaneGeometry(SW, SH), screen, 0, SY, 0.05);
  add(new THREE.CircleGeometry(0.29, 32), new THREE.MeshStandardMaterial({ color: "#0b0c10", roughness: 0.1 }), 0, TOP - 0.55, 0.03);
  // pie: una chapa doblada, vista de perfil
  const y0 = FLOOR + 0.33, line = new THREE.Path();
  line.moveTo(-1.7, -2); line.lineTo(-5.6, y0 + 2); line.quadraticCurveTo(-6.3, y0, -4.1, y0); line.lineTo(8.4, y0);
  const pts = line.getPoints(18), side = (k: number) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], t = c.clone().sub(a).normalize(); return new THREE.Vector2(p.x - t.y * k, p.y + t.x * k); });
  const leg = new THREE.ExtrudeGeometry(new THREE.Shape([...side(0.2), ...side(-0.2).reverse()]), { depth: 12.7, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 3 });
  leg.rotateY(-Math.PI / 2); leg.translate(6.35, 0, 0);
  add(leg, new THREE.MeshStandardMaterial({ color: "#aeb4be", metalness: 0.85, roughness: 0.38 }));
  // teclado y ratón
  const desk = new THREE.Group(); mac.add(desk);
  const kb = new THREE.Group(); kb.position.set(-1.6, FLOOR + 0.55, 19); kb.rotation.x = 3.2 * rad; desk.add(kb);
  kb.add(new THREE.Mesh(new RoundedBoxGeometry(27.9, 0.5, 11.5, 4, 0.24), alu));
  const key = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 0.22, 1, 2, 0.09), new THREE.MeshStandardMaterial({ color: "#f7f8fa", roughness: 0.5 }), 90), m4 = new THREE.Matrix4();
  const rows: [number, number[]][] = [[1.05, Array(14).fill(1)], [1.6, [...Array(13).fill(1), 1.55]], [1.6, [1.55, ...Array(13).fill(1)]], [1.6, [1.85, ...Array(11).fill(1), 1.85]], [1.6, [2.4, ...Array(10).fill(1), 2.4]], [1.6, [1, 1, 1, 1.25, 5.7, 1.25, 1, 1, 1, 1]]];
  let n = 0, z = -5.3;
  rows.forEach(([d, ks]) => { const gap = 0.24, unit = (27.2 - gap * (ks.length - 1)) / ks.reduce((a, k) => a + k, 0); let x = -13.6; ks.forEach((k) => { const w = k * unit; m4.makeScale(w, 1, d).setPosition(x + w / 2, 0.31, z + d / 2); key.setMatrixAt(n++, m4); x += w + gap; }); z += d + 0.24; });
  key.count = n; kb.add(key);
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#fbfcfd", roughness: 0.12 }));
  mouse.scale.set(2.85, 1.9, 5.6); mouse.position.set(19, FLOOR + 0.25, 19.5); desk.add(mouse);
  // sombras en la mesa
  const sh = shadowMap(), drop = (w: number, d: number, x: number, zz: number, o: number) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: sh, transparent: true, opacity: o, depthWrite: false })); p.rotation.x = -Math.PI / 2; p.position.set(x, FLOOR + 0.02, zz); p.renderOrder = -1; desk.add(p); };
  drop(74, 34, 0, 0, 0.75); drop(20, 24, 0, 2, 0.9); drop(37, 19, -1.6, 19.6, 0.85); drop(9, 15, 19, 20, 0.9);
  return mac;
}

/** pantalla: guarda dos capturas y las cambia empujando, en vertical (ordenador) o en horizontal (móvil) */
export function screenMaterial(first: THREE.Texture, axis: "x" | "y") {
  return new THREE.ShaderMaterial({
    uniforms: { a: { value: first }, b: { value: first }, k: { value: 0 }, g: { value: 0 }, dir: { value: 1 } },
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    // cambio de pantalla: la nueva entra empujando a la anterior, como al hacer scroll. g mueve un brillo suave con el giro
    fragmentShader: `uniform sampler2D a, b; uniform float k, g, dir; varying vec2 v;
      void main(){ ${axis === "y" ? "float y = v.y - k * dir; bool old = k < .0001 || y >= 0. && y <= 1.; vec3 c = old ? texture2D(a, vec2(v.x, y)).rgb : texture2D(b, vec2(v.x, y + dir)).rgb;" : "float x = v.x + k * dir; bool old = k < .0001 || x >= 0. && x <= 1.; vec3 c = old ? texture2D(a, vec2(x, v.y)).rgb : texture2D(b, vec2(x - dir, v.y)).rgb;"}
        float d = v.x + v.y * .45 - .75 - g * 1.5; c += vec3(1.) * (.10 * smoothstep(.32, 0., abs(d)) + .05 * smoothstep(.08, 0., abs(d - .5))) * .5;
        gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
      }`.replace("#include", "\n#include").replace("<colorspace_fragment>", "<colorspace_fragment>\n"),
  });
}

/** iMac en 3D dentro de un canvas. Solo dibuja cuando algo se mueve, y baja la nitidez por sí solo si el equipo no llega. */
export function createImac(canvas: HTMLCanvasElement, screens: string[], onReady: () => void) {
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 5, 900);
  scene.environmentIntensity = 0.72;
  const sun = new THREE.DirectionalLight("#ffffff", 1.25); sun.position.set(-40, 70, 90); scene.add(sun);
  const blank = new THREE.DataTexture(new Uint8Array([245, 247, 250, 255]), 1, 1); blank.needsUpdate = true;
  const mat = screenMaterial(blank, "y");
  const mac = buildImac(mat), pivot = new THREE.Group(); pivot.add(mac); scene.add(pivot);

  const load = new THREE.TextureLoader(), tex: (THREE.Texture | undefined)[] = [];
  let dead = false, size = { w: 0, h: 0, left: 0, room: 0, cy: 0 }, dirty = true, ready = false, shown = -1, want = -1;
  let turnUp = Promise.resolve();
  const all = screens.map((u, i) => load.loadAsync(u).then(async (t) => {
    const mine = turnUp; let done = () => {}; turnUp = new Promise<void>((ok) => { done = ok; }); await mine; setTimeout(done, 40);
    if (dead) { t.dispose(); return; }
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = gl.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; gl.initTexture(t); tex[i] = t;
  }));
  // sin tarjeta gráfica (la dibuja el procesador): el iMac cambia de ángulo con un fundido, sin recorrer el camino
  const info = gl.getContext().getExtension("WEBGL_debug_renderer_info"), soft = /swiftshader|llvmpipe|software|basic render/i.test(info ? String(gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL)) : "");
  const still = () => soft || power() === 2;
  const best = () => Math.min(devicePixelRatio, soft ? 1 : 2);
  let sharp = 2, before = 0, run = 0, sum = 0, slow = 0, gauge = false, rest = 0, used = 0;
  const points = (r: number) => { if (r === used) return; used = r; gl.setPixelRatio(r); gl.setSize(size.w, size.h, false); };
  // mide el movimiento en tramos de 10 fotogramas; si dos seguidos van lentos, se mueve con menos puntos. Al pararse, se dibuja otra vez con todos
  const pace = (now: number) => {
    const d = now - before; before = now;
    if (!gauge || d > 250) { run = sum = 0; return; }
    sum += d; if (++run < 10) return;
    const mean = sum / run; run = sum = 0;
    if (mean <= 21) { slow = 0; return; }
    if (++slow >= 2 && sharp > 0.7) { slow = 0; sharp = Math.max(0.7, Math.min(sharp, best()) * 0.75); canvas.dataset.nitidez = sharp.toFixed(2); }
  };
  const s = { yaw: 30, pitch: 4, size: 0.9, fx: 0, fy: -5, dx: 0, dy: 1.2, roll: 0, mx: 0, my: 0 };
  const touch = () => { dirty = true; };

  const frame = () => {
    if (dead || !ready || !size.w) return;
    const now = performance.now();
    if (!dirty) { if (!rest || now - rest < 180) return; rest = 0; points(best()); } // parado: el dibujo definitivo, nítido
    else { dirty = false; if (still() || sharp >= best()) { rest = 0; points(best()); } else { rest = now; points(sharp); } if (!still()) pace(now); }
    const px = s.size * Math.min(size.room, (size.h - 96) * 1.42);
    const d = (W * size.h) / (2 * Math.tan((FOV * rad) / 2) * px);
    cam.position.z = d; cam.near = d / 20; cam.far = d * 4;
    pivot.rotation.set((s.pitch + s.my) * rad, (s.yaw + s.mx) * rad, s.roll * rad, "XYZ"); mac.position.set(-s.fx, -s.fy, 0);
    cam.setViewOffset(size.w, size.h, size.w / 2 - (size.left + size.room * (0.5 + s.dx)), size.h / 2 - (size.cy + size.h * s.dy), size.w, size.h);
    mat.uniforms.g.value = (s.yaw + s.mx) / 60;
    gl.render(scene, cam);
  };
  gsap.ticker.add(frame);

  const turn = (i: number, fast: boolean) => {
    if (i === want && shown === i) return; want = i;
    const go = () => {
      if (!tex[i] || want !== i) return;
      const u = mat.uniforms; gsap.killTweensOf(u.k);
      if (fast) { u.a.value = tex[i]; u.k.value = 0; shown = i; touch(); return; }
      if (u.k.value > 0.5) u.a.value = u.b.value;
      if (shown < 0) { u.a.value = tex[i]; shown = i; touch(); return; }
      u.dir.value = i > shown ? 1 : -1; u.b.value = tex[i]; u.k.value = 0; shown = i;
      gsap.to(u.k, { value: 1, duration: 0.95, delay: 0.3, ease: "power3.inOut", onUpdate: touch, onComplete: () => { u.a.value = tex[i]; u.k.value = 0; touch(); } });
    };
    if (tex[i]) go(); else all[i].then(go);
  };

  // la preparación va por partes, dejando respirar al navegador entre una y otra; los materiales se preparan sin bloquear
  const breathe = () => new Promise<void>((ok) => { setTimeout(ok, 30); });
  const prepare = async () => {
    await breathe(); if (dead) return;
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03, 0.1, 100, { size: 64 }).texture; pm.dispose();
    await breathe(); if (!dead) await gl.compileAsync(scene, cam);
    await breathe();
  };
  Promise.all([all[0], prepare()]).then(() => {
    if (dead) return;
    ready = true; mat.uniforms.a.value = tex[0]; s.dy = 0; dirty = true; frame(); s.dy = 1.2; onReady(); // un primer dibujo sin enseñarlo: así la entrada no da tirones
  }).catch(() => {});
  return {
    resize(w: number, h: number, left: number, room: number, cy: number) {
      size = { w, h, left, room, cy }; used = 0; cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; frame();
    },
    /** fast: sin animación. enter: llega desde abajo, girando */
    to(shot: Shot, screen: number, how: "fast" | "enter" | "move") {
      const end = { dx: 0, dy: 0, roll: 0, ...shot };
      gsap.killTweensOf(s, "yaw,pitch,size,fx,fy,dx,dy,roll");
      if (still() && how !== "fast") {
        gsap.killTweensOf(canvas); const cut = () => { Object.assign(s, end); turn(screen, true); touch(); };
        if (how === "enter") { gsap.set(canvas, { opacity: 0 }); cut(); } 
        gsap.to(canvas, { opacity: 0, duration: how === "enter" ? 0 : 0.18, onComplete: () => { cut(); gsap.to(canvas, { opacity: 1, duration: 0.35, delay: 0.05, clearProps: "opacity" }); } });
        return;
      }
      if (how === "fast") { Object.assign(s, end); turn(screen, true); touch(); return; }
      if (how === "enter") { Object.assign(s, { ...end, yaw: end.yaw + 58, pitch: 12, size: end.size * 0.8, dy: 1.15 }); turn(screen, true); gsap.to(s, { ...end, duration: 1.5, ease: "power3.out", onUpdate: touch }); return; }
      turn(screen, false); gauge = true; run = sum = 0; gsap.to(s, { ...end, duration: 1.45, ease: "power2.inOut", onUpdate: touch, onComplete: () => { gauge = false; } });
    },
    leave(dir: number) { if (still()) { gsap.to(canvas, { opacity: 0, duration: 0.3, clearProps: "opacity", onComplete: () => { s.dy = 3; touch(); } }); return; } gsap.killTweensOf(s, "yaw,pitch,size,fx,fy,dx,dy,roll"); gsap.to(s, { dy: 1.25, yaw: s.yaw - 30 * dir, duration: 0.6, ease: "power2.in", onUpdate: touch }); },
    look(x: number, y: number) { if (still()) return; gsap.to(s, { mx: x * 5, my: y * 3, duration: 0.9, ease: "power3.out", overwrite: "auto", onUpdate: touch }); },
    dispose() {
      dead = true; gsap.ticker.remove(frame); gsap.killTweensOf(s); gsap.killTweensOf(mat.uniforms.k); tex.forEach((t) => t?.dispose());
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => q.dispose()); }); scene.environment?.dispose(); gl.dispose();
    },
  };
}
