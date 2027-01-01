import * as THREE from "three";
import { gsap } from "gsap";
import { flight, STOPS } from "./paradas";
import { power } from "./power";

const PTS = 180;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y);
const legs = STOPS.slice(1).map((b, i) => { const a = STOPS[i], s = Math.hypot(b.x - a.x, b.y - a.y); return { a, b, s, high: s * (s > 40 ? 0.2 : 0.3) }; });
const onLeg = (i: number, k: number) => { const { a, b, high } = legs[i]; return V(mix(a.x, b.x, k), mix(a.y, b.y, k), mix(a.z, b.z, k) + 4 * high * k * (1 - k)); };

/** Mapa low poly del viaje dentro de un canvas. Solo dibuja cuando algo se mueve. `place` recibe en píxeles dónde cae cada parada. */
export function createMapa(canvas: HTMLCanvasElement, url: string, place: (i: number, x: number, y: number, on: number) => void, onReady: () => void) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; // los colores ya van como se ven
  const raw = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  gl.setClearColor(new THREE.Color().setRGB(...(raw("#212225") as [number, number, number]), THREE.LinearSRGBColorSpace));
  const info = gl.getContext().getExtension("WEBGL_debug_renderer_info"), soft = /swiftshader|llvmpipe|software|basic render/i.test(info ? String(gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL)) : "");
  const still = () => soft || power() === 2;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 900);
  // leg = por dónde va el viaje (1,5 = a medio camino de la parada 1 a la 2); far = más lejos al entrar; ax, ay = dónde cae la parada en pantalla
  const s = { leg: 0, far: 0, ax: 0, ay: 0, turn: 0, mx: 0, my: 0 };
  const size = { w: 0, h: 0 };
  let dirty = true, dead = false, ready = false, goal = 0;
  const touch = () => { dirty = true; };

  const ground = { focus: { value: new THREE.Vector3() }, reach: { value: 60 }, pin: { value: new THREE.Vector3() }, glow: { value: 3 }, bg: { value: new THREE.Vector3(...(raw("#212225") as [number, number, number])) } };
  const land = new THREE.ShaderMaterial({
    uniforms: ground,
    vertexShader: `attribute vec3 tint; attribute vec3 n; varying vec3 c; varying vec3 p; varying vec3 nn;
      void main(){ c = tint; p = position; nn = n; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 focus, pin, bg; uniform float reach, glow; varying vec3 c; varying vec3 p; varying vec3 nn;
      void main(){
        vec3 v = normalize(cameraPosition - p), l = normalize(vec3(-.55, .62, -.5));
        float sp = pow(max(dot(reflect(-l, nn), v), 0.), 9.);
        float g = length(p.xz - pin.xz) / glow;
        vec3 col = c * (1. + .3 * exp(-g * g)) + c * sp * .5 + vec3(.035) * exp(-g * g * 2.5);
        float far = smoothstep(.35, 1., length((p.xz - focus.xz) * vec2(.8, 1.)) / reach);
        gl_FragColor = vec4(mix(col, bg, far), 1.);
      }`,
  });
  // líneas del viaje: cintas que miran siempre a la cámara, con el grosor en píxeles
  const px = { value: new THREE.Vector2(1, 1) };
  const ribbon = (at: (k: number) => THREE.Vector3, shade: boolean) => {
    const P: number[] = [], Q: number[] = [], E: number[] = [], I: number[] = [];
    for (let i = 0; i <= PTS; i++) {
      const k = i / PTS, a = at(k), b = at(Math.min(1, k + 0.002)), o = at(Math.max(0, k - 0.002));
      for (const side of [-1, 1]) { P.push(a.x, a.y, a.z); Q.push(a.x + b.x - o.x, a.y + b.y - o.y, a.z + b.z - o.z); E.push(side, k); }
      if (i < PTS) { const j = i * 2; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("q", new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute("e", new THREE.Float32BufferAttribute(E, 2)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: shade ? THREE.NormalBlending : THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
      uniforms: { px, head: { value: 0 }, dim: { value: 1 } },
      vertexShader: `attribute vec3 q; attribute vec2 e; uniform vec2 px; varying vec2 v;
        void main(){ v = e; vec4 a = projectionMatrix * viewMatrix * vec4(position, 1.), b = projectionMatrix * viewMatrix * vec4(q, 1.);
          vec2 d = (b.xy / b.w - a.xy / a.w) * px; d = normalize(d + vec2(1e-6, 0.)); a.xy += vec2(-d.y, d.x) * e.x * ${shade ? "3.5" : "9."} / px * 2. * a.w; gl_Position = a; }`,
      fragmentShader: shade
        ? `uniform float head; varying vec2 v; void main(){ if (v.y > head) discard; gl_FragColor = vec4(0., 0., 0., .34 * (1. - v.x * v.x) * smoothstep(0., .03, v.y)); }`
        : `uniform float head, dim; varying vec2 v; void main(){ if (v.y > head) discard; float r = abs(v.x) * 9., tip = smoothstep(.16, 0., head - v.y) * step(head, .999);
            float core = smoothstep(1.75, .75, r), halo = exp(-r * r * .07) * .2; float k = core * (.78 + .22 * tip) + halo * (.55 + 1.6 * tip);
            gl_FragColor = vec4(vec3(1., .985, .96) * min(k, 1.) * dim, 1.); }`,
    });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = shade ? 1 : 2; mesh.visible = false; scene.add(mesh); return m;
  };
  const lines = legs.map((l, i) => ({ shade: ribbon((k) => V(mix(l.a.x, l.b.x, k), mix(l.a.y, l.b.y, k), 0.3), true), arc: ribbon((k) => onLeg(i, k), false) }));
  const meshes = scene.children.filter((o) => (o as THREE.Mesh).isMesh) as THREE.Mesh[];

  const t3 = new THREE.Vector3();
  const draw = () => {
    const i = Math.min(legs.length - 1, Math.floor(s.leg)), k = s.leg - i, { a, b, s: span } = legs[i], e = ease(k);
    const mid = Math.sin(Math.PI * k), x = mix(a.x, b.x, e), y = mix(a.y, b.y, e);
    // a mitad de vuelo la cámara sube lo justo para ver las dos puntas
    const wide = Math.max(0, (span * (span > 40 ? 1.55 : 1.3)) / Math.min(1.5, size.w / size.h / 1.35) - Math.max(a.d, b.d)), d = (mix(a.d, b.d, e) + wide * mid ** 1.4) * (1 + s.far);
    const tilt = (mix(a.tilt, b.tilt, e) + 7 * mid * (span > 40 ? 1 : 0.3) + s.far * 14 - s.my * 2.5) * Math.PI / 180, yaw = (mix(a.yaw, b.yaw, e) + s.turn + s.mx * 4) * Math.PI / 180;
    const z = mix(a.z, b.z, e); t3.copy(V(x, y, z));
    cam.position.set(t3.x + Math.sin(yaw) * Math.cos(tilt) * d, t3.y + Math.sin(tilt) * d, t3.z + Math.cos(yaw) * Math.cos(tilt) * d);
    cam.lookAt(t3); cam.aspect = size.w / size.h; cam.near = d * 0.1; cam.far = d * 6;
    const open = span > 40 ? mid : mid * 0.5; // en pleno vuelo, el centro del viaje va al centro del hueco
    cam.setViewOffset(size.w, size.h, size.w / 2 - mix(s.ax, size.w * 0.62, open), size.h / 2 - mix(s.ay, size.h * 0.44, open), size.w, size.h); cam.updateMatrixWorld();
    ground.focus.value.copy(t3); ground.reach.value = d * 1.75; ground.glow.value = d * 0.16;
    ground.pin.value.copy(k > 0.5 ? V(b.x, b.y, b.z) : V(a.x, a.y, a.z));
    if (mid > 0.02) ground.pin.value.copy(onLeg(i, k));
    lines.forEach((l, j) => {
      const h = Math.max(0, Math.min(1, s.leg - j)), on = h > 0.001; meshes[j * 2].visible = meshes[j * 2 + 1].visible = on;
      l.arc.uniforms.head.value = l.shade.uniforms.head.value = h; l.arc.uniforms.dim.value = mix(1, 0.5, Math.max(0, Math.min(1, s.leg - j - 1)));
    });
    gl.render(scene, cam);
    STOPS.forEach((p, j) => { t3.copy(V(p.x, p.y, p.z)).project(cam); const x = (t3.x + 1) / 2 * size.w, y = (1 - t3.y) / 2 * size.h, on = j === 0 ? 1 : (s.leg - j + 0.06) * 16; place(j, x, y, Math.max(0, Math.min(1, on, (y - 92) / 40, (x / size.w - 0.29) * 20))); }); // cerca del menú o del texto, el nombre se apaga
  };

  // se mueve con menos puntos si el equipo va lento y, al parar, se dibuja nítido
  const best = () => Math.min(devicePixelRatio, soft ? 1 : power() ? 1.25 : 2);
  let sharp = 2, used = 0, before = 0, sum = 0, run = 0, slow = 0, rest = 0;
  const points = (r: number) => { if (r === used) return; used = r; gl.setPixelRatio(r); gl.setSize(size.w, size.h, false); };
  const pace = (now: number) => {
    const d = now - before; before = now; if (d > 250) { sum = run = 0; return; }
    sum += d; if (++run < 10) return;
    const mean = sum / run; sum = run = 0;
    if (mean <= 21) slow = 0; else if (++slow >= 2 && sharp > 0.7) { slow = 0; sharp = Math.max(0.7, Math.min(sharp, best()) * 0.75); canvas.dataset.nitidez = sharp.toFixed(2); }
  };
  const frame = () => {
    if (dead || !ready || !size.w) return;
    const now = performance.now();
    if (!dirty) { if (!rest || now - rest < 180) return; rest = 0; points(best()); }
    else { dirty = false; if (still() || sharp >= best()) { rest = 0; points(best()); } else { rest = now; points(sharp); } if (!still()) pace(now); }
    draw();
  };
  gsap.ticker.add(frame);

  const build = (buf: ArrayBuffer) => {
    const h = new DataView(buf), nv = h.getUint32(0, true), nt = h.getUint32(4, true);
    const q = new Int16Array(buf.slice(8, 8 + nv * 6)), f = new Uint16Array(buf.slice(8 + nv * 6, 8 + nv * 6 + nt * 6)), kind = new Uint8Array(buf, 8 + nv * 6 + nt * 6, nt);
    const P = new Float32Array(nt * 9), N = new Float32Array(nt * 9), C = new Float32Array(nt * 9);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), sun = new THREE.Vector3(-0.55, 0.62, -0.5).normalize();
    const low = raw("#565860"), top = raw("#b9bbc2"), sea = raw("#1b1c1f");
    for (let t = 0; t < nt; t++) {
      for (let c = 0; c < 3; c++) { const v = f[t * 3 + c] * 3; P.set([q[v] / 180, q[v + 2] / 2000, -q[v + 1] / 180], t * 9 + c * 3); }
      A.fromArray(P, t * 9); B.fromArray(P, t * 9 + 3).sub(A); D.fromArray(P, t * 9 + 6).sub(A); B.cross(D).normalize(); if (kind[t] !== 2 && B.y < 0) B.negate();
      const up = (P[t * 9 + 1] + P[t * 9 + 4] + P[t * 9 + 7]) / 3, grain = ((Math.sin(t * 127.1) * 43758.5453) % 1 + 1) % 1;
      const tall = Math.min(1, Math.max(0, up - 0.16) / 1.5), lit = kind[t] === 2 ? 0.95 : 0.34 + 0.86 * Math.max(0, B.dot(sun));
      for (let c = 0; c < 3; c++) for (let j = 0; j < 3; j++) {
        N[t * 9 + c * 3 + j] = B.getComponent(j);
        C[t * 9 + c * 3 + j] = kind[t] === 0 ? sea[j] * (0.9 + grain * 0.2) : (low[j] + (top[j] - low[j]) * tall) * lit * (0.93 + grain * 0.14);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("n", new THREE.BufferAttribute(N, 3)); g.setAttribute("tint", new THREE.BufferAttribute(C, 3));
    land.side = THREE.DoubleSide; const m = new THREE.Mesh(g, land); m.frustumCulled = false; m.renderOrder = 0; scene.add(m);
  };
  fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then(async (buf) => {
    if (dead) return;
    build(buf); meshes.forEach((m) => { m.visible = true; }); await gl.compileAsync(scene, cam); if (dead) return;
    ready = true; points(best()); s.leg = legs.length - 0.5; draw(); s.leg = 0; dirty = true; frame(); onReady(); // un primer dibujo con todo, sin enseñarlo, para que el primer vuelo no dé tirones
  }).catch(() => canvas.dispatchEvent(new Event("webglcontextlost")));

  return {
    resize(w: number, h: number) { if (!w || (w === size.w && h === size.h)) return; size.w = w; size.h = h; px.value.set(w, h); used = 0; touch(); },
    /** va a una parada; ax, ay = dónde debe caer en pantalla. enter: llega desde lo alto; move: vuela por la línea; fast: sin animar */
    to(stop: number, ax: number, ay: number, turn: number, how: "enter" | "move" | "fast") {
      const time = how === "move" ? flight(Math.round(goal), stop) || 0.9 : 1.7; goal = stop; gsap.killTweensOf(s);
      if (how === "fast" || still()) { Object.assign(s, { leg: stop, ax, ay, turn, far: 0 }); touch(); if (how !== "fast") gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.5, clearProps: "opacity" }); return; }
      if (how === "enter") { Object.assign(s, { leg: stop, ax, ay, turn, far: 1.5 }); gsap.to(s, { far: 0, duration: time, ease: "power3.out", onUpdate: touch }); touch(); return; }
      gsap.to(s, { leg: stop, duration: time, ease: "power2.inOut", onUpdate: touch });
      gsap.to(s, { ax, ay, turn, far: 0, duration: time, ease: "power2.inOut" });
    },
    look(x: number, y: number) { if (!still()) gsap.to(s, { mx: x, my: y, duration: 1.1, ease: "power2.out", overwrite: false, onUpdate: touch }); },
    dispose() { dead = true; gsap.ticker.remove(frame); gsap.killTweensOf(s); scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); gl.dispose(); gl.forceContextLoss(); },
  };
}
