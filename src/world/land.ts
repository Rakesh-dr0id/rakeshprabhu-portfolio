import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { finishes, Kit, painted, panel, pipe, rod, type Finish } from './models/kit';
import { palmModel } from './models/green';
import { yardModel } from './models/things';
import { houses } from './models/village';
import { Folk } from './folk';
import { GAP, type Rail } from './rail';

/** Repeatable chance, so the village is the same on every visit. */
const chance = (k: number) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

interface Spot { x: number; y?: number; z: number; turn: number; size: number; tone?: string }
/** Many copies of one model, of which only those nearby are drawn. */
class Herd {
  readonly meshes: THREE.InstancedMesh[] = [];
  private close = 0; private all = 0; private c = new THREE.Color(); private near: { p: Spot; d: number }[] = [];
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private v = new THREE.Vector3(); private s = new THREE.Vector3();
  constructor(model: THREE.Group, private spots: Spot[], most: number, tint?: number) {
    model.updateMatrixWorld(true);
    let k = 0;
    model.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld);
      const i = new THREE.InstancedMesh(g, o.material as THREE.Material, most);
      i.castShadow = o.castShadow; i.receiveShadow = o.receiveShadow; i.frustumCulled = false; i.count = 0;
      if (k++ === tint) { i.userData.tint = true; i.setColorAt(0, new THREE.Color('#fff')); }
      // Only what stands near the light's square casts a shadow.
      i.onBeforeShadow = () => { i.count = this.close; };
      i.onAfterShadow = () => { i.count = this.all; };
      this.meshes.push(i);
    });
  }
  gather(x: number, reach: number) {
    let n = 0;
    this.near.length = 0; this.close = 0;
    for (const p of this.spots) { const d = Math.abs(p.x - x); if (d <= reach) this.near.push({ p, d }); }
    this.near.sort((a, b) => a.d - b.d);
    for (const { p, d } of this.near) {
      if (n >= this.meshes[0].instanceMatrix.count) break;
      if (d < 9) this.close++;
      const near = Math.min(1, (reach - d) / 3);
      this.m.compose(this.v.set(p.x, p.y ?? 0, p.z), this.q.setFromEuler(this.e.set(0, p.turn, 0)), this.s.setScalar(p.size * (0.2 + 0.8 * near)));
      for (const i of this.meshes) { i.setMatrixAt(n, this.m); if (i.userData.tint) i.setColorAt(n, this.c.set(p.tone ?? '#fff')); }
      n++;
    }
    this.all = n;
    for (const i of this.meshes) { i.count = n; i.instanceMatrix.needsUpdate = true; if (i.instanceColor) i.instanceColor.needsUpdate = true; }
  }
}

function lampPost(lit: boolean): THREE.Group {
  const k = new Kit();
  k.add('matte', rod(0.07, 3.6, 0.045, 8), '#8d8f98', { y: 1.8 }).add('matte', new THREE.BoxGeometry(0.06, 0.06, 0.9), '#6d6f78', { y: 3.35 });
  if (lit) k.add('matte', new THREE.BoxGeometry(0.05, 0.05, 1.0), '#6d6f78', { y: 2.9, z: 0.5, rx: -0.12 }).add('lamp', new THREE.BoxGeometry(0.1, 0.05, 0.42), '#ffd79a', { y: 2.92, z: 0.98 });
  return k.build();
}

export class Land {
  readonly root = new THREE.Group();
  readonly flow = { value: new THREE.Vector2() };
  private herds: { h: Herd; reach: number }[] = [];
  private yards: { o: THREE.Object3D; x: number }[] = [];
  private mills: { blades: THREE.Object3D; o: THREE.Object3D; x: number; v: number }[] = [];
  private boards: { o: THREE.Object3D; x: number }[] = [];
  private ground: THREE.Mesh;
  private wire: THREE.LineSegments;
  private last = 1e9;

  constructor(rail: Rail, names: string[], accents: string[], light: boolean) {
    const f = finishes(), first = -34, last = rail.end + 34;
    // --- ground ---------------------------------------------------------
    const flow = this.flow, gm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
    gm.onBeforeCompile = (s) => {
      s.uniforms.uFlow = flow;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; uniform vec2 uFlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xz + uFlow;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vAt;
        float gh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 cell = floor(vAt / 9.); float pick = gh(cell); vec2 in9 = fract(vAt / 9.) * 9.;
        vec3 soil = pick < .3 ? vec3(.075, .15, .07) : pick < .55 ? vec3(.12, .13, .05) : pick < .8 ? vec3(.05, .13, .085) : vec3(.16, .085, .055);
        float line = (pick < .5 ? vAt.x : vAt.y) * 7.; float furrow = .82 + .18 * sin(line) * clamp(1.4 - fwidth(line) * .7, 0., 1.);
        float bank = smoothstep(.0, .22, min(min(in9.x, 9. - in9.x), min(in9.y, 9. - in9.y)));
        diffuseColor.rgb = mix(vec3(.22, .1, .06), soil * furrow, bank);`);
    };
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), gm);
    this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true;
    this.root.add(this.ground);

    // --- the road: verge, tarmac, dashes ----------------------------------
    const strip = (half: number, y: number, step: number, col: (i: number, side: number) => string, on: (x: number) => boolean) => {
      const pos: number[] = [], c: number[] = [], idx: number[] = [], k = new THREE.Color(), n = Math.round((last - first) / step);
      for (let i = 0; i <= n; i++) {
        const x = first + i * step, r = rail.at(x), l = Math.hypot(1, r.m), sunk = on(x) ? 0 : -0.8;
        for (const s of [-1, 1]) { pos.push(x - (r.m / l) * s * half, y + sunk, r.z + (1 / l) * s * half); k.set(col(i, s)); c.push(k.r, k.g, k.b); }
        if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, f.matte); m.receiveShadow = true; m.frustumCulled = false; this.root.add(m);
      return m;
    };
    const bare = rail.stops.find((s) => s.through !== undefined);
    const open = (x: number) => !bare || Math.abs(x - bare.x) > 4.6;
    strip(1.02, 0.012, 0.5, () => '#a8552f', open);
    strip(0.8, 0.022, 0.5, (i) => (i % 3 ? '#2f2d38' : '#33313c'), open);
    { // Edge lines and dashes, as one set of small flat boxes.
      const list: THREE.BufferGeometry[] = [];
      for (let x = first; x < last; x += 1.15) {
        if (!open(x)) continue;
        const r = rail.at(x), g = new THREE.BoxGeometry(0.55, 0.012, 0.07); g.rotateY(-Math.atan(r.m)); g.translate(x, 0.032, r.z); g.deleteAttribute('uv'); list.push(g);
      }
      const g = mergeGeometries(list), c = new Float32Array(g.getAttribute('position').count * 3), k = new THREE.Color('#ffe2a8'); for (let i = 0; i < c.length; i += 3) c.set([k.r, k.g, k.b], i);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const m = new THREE.Mesh(g, f.matte); m.receiveShadow = true; m.frustumCulled = false; this.root.add(m);
    }

    // --- yards at the stops ------------------------------------------------
    rail.stops.forEach((s, i) => {
      if (i === 0 || i === rail.stops.length - 1 || s.through !== undefined) return;
      const o = yardModel(3.15, 3.0, { a: 2.62, b: 2.48, w: 0.16 }, accents[i]);
      o.position.set(s.x, 0.1, s.z); this.root.add(o); this.yards.push({ o, x: s.x });
    });

    // --- what grows and stands along the way -------------------------------
    /** Tall things never stand between the camera and a stop. */
    const clear = (x: number, z: number, r: number) => {
      const s = rail.stops[Math.max(0, Math.min(rail.stops.length - 1, Math.round(x / GAP)))];
      if (s.through !== undefined && Math.abs(x - s.x) < 11) return false;
      if (Math.abs(x - s.x) < 7.5 && z > s.z - 4.6 - r) return false;
      return rail.off(x, z) > 2.7 + r && rail.free(x, z, 1.4, 4.6 + r) > 0.9;
    };
    const palms: { x: number; z: number; turn: number; size: number }[] = [], homes: { x: number; z: number; turn: number; size: number; tone: string }[] = [];
    const walls = ['#ff8f6b', '#7fd0c8', '#ffd05a', '#c79bff', '#8fb6ff', '#ff9ac0'];
    for (let k = 0, x = first; x < last; x += light ? 2.5 : 1.8, k++) {
      const side = chance(k) < 0.62 ? -1 : 1, z = rail.at(x).z + side * (2.7 + chance(k + 50) * 11);
      if (k % 7 === 3) { const hz = rail.at(x).z - 4.4 - chance(k + 9) * 3.5; if (clear(x, hz, 1.5)) { homes.push({ x, z: hz, turn: (chance(k + 4) - 0.5) * 0.7, size: 0.95 + chance(k) * 0.3, tone: walls[k % walls.length] }); continue; } }
      if (clear(x, z, 0.4) && !homes.some((h) => Math.hypot(h.x - x, h.z - z) < 2.4)) palms.push({ x, z, turn: chance(k + 7) * 6.28, size: 0.75 + chance(k + 3) * 0.5 });
    }
    const add = (h: Herd, reach: number) => { this.herds.push({ h, reach }); this.root.add(...h.meshes); };
    add(new Herd(palmModel({ h: 3.4, lean: 0.55, turn: 0.4, fine: false, sparse: true }), palms.filter((_, i) => i % 2 === 0), 16), light ? 19 : 26);
    add(new Herd(palmModel({ h: 4.4, lean: -0.35, turn: 1.1, fine: false, sparse: true }), palms.filter((_, i) => i % 2 === 1), 16), light ? 19 : 26);
    houses().forEach((h, q) => add(new Herd(h, homes.filter((_, i) => i % 3 === q), 3, 0), light ? 21 : 28));
    this.folk = this.crowd(rail, homes, light);
    this.root.add(this.folk.root);
    // Power poles, every second one with a lamp, and the wires between them.
    const poles: { x: number; y: number; z: number; m: number }[] = [];
    for (let x = first; x < last; x += 6.25) { const r = rail.at(x), z = r.z - 1.75; if (rail.free(x, z, 1.2, 4.3) > 0.5) poles.push({ x, y: 3.35, z, m: r.m }); }
    add(new Herd(lampPost(true), poles.filter((_, i) => i % 2 === 0).map((p) => ({ ...p, y: 0, turn: -Math.atan(p.m), size: 1 })), 8), 24);
    add(new Herd(lampPost(false), poles.filter((_, i) => i % 2 === 1).map((p) => ({ ...p, y: 0, turn: -Math.atan(p.m), size: 1 })), 8), 24);
    this.lamps = poles.filter((_, i) => i % 2 === 0).map((p) => ({ x: p.x + 0.3 * p.m, z: p.z + 0.98 }));
    const wires: number[] = [];
    for (let i = 0; i < poles.length - 1; i++) {
      const a = poles[i], b = poles[i + 1];
      if (b.x - a.x > 14) continue;
      for (const o of [-0.4, 0, 0.4]) for (let q = 0; q < 8; q++) for (const t of [q / 8, (q + 1) / 8]) wires.push(a.x + (b.x - a.x) * t, 3.4 - Math.sin(Math.PI * t) * 0.35, a.z + (b.z - a.z) * t + o);
    }
    this.wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: '#0d0d14' }));
    this.wire.frustumCulled = false; this.root.add(this.wire);

    // --- windmills on the plain ----------------------------------------------
    const white = '#e9edf2';
    for (let i = 0; i < Math.ceil((last - first) / 17); i++) {
      const tower = new Kit().add('matte', rod(0.42, 15, 0.22, 10), white, { y: 7.5 }).add('matte', new THREE.BoxGeometry(0.6, 0.6, 1.5), white, { y: 15.1 }).build();
      const bk = new Kit();
      for (let b = 0; b < 3; b++) { const g = new THREE.BoxGeometry(0.42, 6.4, 0.07).translate(0.08, 3.4, 0); const p = g.getAttribute('position'); for (let v = 0; v < p.count; v++) if (p.getY(v) > 5) p.setX(v, p.getX(v) * 0.25); bk.add('matte', g, white, { rz: (b * Math.PI * 2) / 3 }); }
      bk.add('matte', new THREE.SphereGeometry(0.4, 10, 8), white);
      const blades = bk.build(), o = new THREE.Group();
      blades.position.set(0, 15.1, 0.85); o.add(tower, blades);
      o.traverse((m) => { m.castShadow = false; });
      const x = first + i * 17 + chance(i + 77) * 9;
      o.position.set(x, 0, -30 - chance(i + 31) * 20); o.rotation.y = 0.25; o.scale.setScalar(0.62 + chance(i) * 0.3);
      this.root.add(o); this.mills.push({ blades, o, x, v: 0.7 + chance(i + 5) * 0.5 });
    }

    // --- boards over the road: where you are going next ------------------------
    for (let i = 0; i < rail.stops.length - 1; i++) {
      const x = i * GAP + GAP * 0.56, r = rail.at(x), k = new Kit();
      for (const s of [-1, 1]) k.add('paint', rod(0.07, 3.1, 0.07, 10), '#e9edf2', { y: 1.55, z: s * 1.75 });
      k.add('paint', pipe([[0, 3.05, -1.75], [0, 3.1, 0], [0, 3.05, 1.75]], 0.05, 6, 8), '#e9edf2').add('paint', new THREE.BoxGeometry(0.08, 0.98, 2.9), '#fff3dc', { y: 2.62 });
      const map = painted(560, 180, 1, (c, w, h) => {
        c.fillStyle = '#0c5a46'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff3dc'; c.lineWidth = 6; c.beginPath(); c.roundRect(12, 12, w - 24, h - 24, 18); c.stroke();
        c.fillStyle = '#fff3dc'; c.textBaseline = 'middle'; let size = 74; const name = names[i + 1];
        do { c.font = `760 ${size -= 2}px "Anek Latin", sans-serif`; } while (c.measureText(name).width > w - 150);
        c.fillText(name, 44, h / 2 + 4); c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(w - 62, h / 2 + 32); c.lineTo(w - 62, h / 2 - 30); c.moveTo(w - 84, h / 2 - 8); c.lineTo(w - 62, h / 2 - 32); c.lineTo(w - 40, h / 2 - 8); c.stroke();
      });
      const p = panel(2.76, 0.88, map, { x: -0.045, y: 2.62, ry: -Math.PI / 2 }); (p.material as THREE.MeshStandardMaterial).emissive.set('#ffffff'); (p.material as THREE.MeshStandardMaterial).emissiveMap = map; (p.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.42;
      const o = k.build(); o.add(p); o.position.set(x, 0, r.z); o.rotation.y = -Math.atan(r.m);
      this.root.add(o); this.boards.push({ o, x });
    }
  }

  readonly folk: Folk;
  /** People by the road between stops, near the houses, and one in the yard at either end. */
  private crowd(rail: Rail, homes: { x: number; z: number; size: number }[], light: boolean) {
    const spots: { kind: number; x: number; y?: number; z: number; turn: number }[] = [], last = rail.stops.length - 1;
    const by = (x: number, side: number, kind: number, off = 1.55) => { const r = rail.at(x), l = Math.hypot(1, r.m), X = x - (r.m / l) * side * off, Z = r.z + (side * off) / l; spots.push({ kind, x: X, z: Z, turn: side > 0 ? Math.PI : 0 }); };
    for (let i = 0; i < last; i++) {
      const x = i * GAP;
      by(x + 8.6, -1, i % 6); by(x + 9.3, -1, (i + 3) % 6, 1.7); by(x + 16.6, 1, (i + 1) % 6); by(x + 17.4, 1, 6, 1.45);
      if (!light) by(x + 12.3, i % 2 ? 1 : -1, (i + 4) % 6, 1.65);
    }
    for (const [n, h] of homes.entries()) if (n % 2 === 0) spots.push({ kind: (n + 2) % 6, x: h.x + 1.75, z: h.z + 1.7, turn: 0.2 });
    // Amma sees you off at sunset, thatha is up before the sun.
    const w = light ? 2.2 : 2.32, z = 1.05; // inside the ring, clear of the auto
    spots.push({ kind: 0, x: -w, y: 0.04, z, turn: 0.35 }, { kind: 1, x: rail.end - w - 0.95, y: 0.04, z: 0.35, turn: 0.45 });
    // Nobody stands beside their own twin.
    spots.forEach((a, i) => { if (a.kind === 6) return; for (let k = 0; k < 6 && spots.some((b, j) => j < i && b.kind === a.kind && Math.abs(b.x - a.x) < 7); k++) a.kind = (a.kind + 1) % 6; });
    return new Folk(spots);
  }

  /** Where the street lamps hang, for their pools of light. */
  lamps: { x: number; z: number }[] = [];

  tick(x: number, z: number, time: number, busy: boolean) {
    if (Math.abs(x - this.last) > 1.2) {
      this.last = x;
      this.ground.position.set(Math.round(x / 9) * 9, 0, Math.round(z / 9) * 9);
      for (const { h, reach } of this.herds) h.gather(x, reach);
      for (const o of [...this.yards, ...this.boards]) o.o.visible = Math.abs(o.x - x) < 27;
      for (const m of this.mills) m.o.visible = Math.abs(m.x - x) < 46;
    }
    if (busy) for (const m of this.mills) if (m.o.visible) m.blades.rotation.z = -time * m.v;
  }
}
export type { Finish };
