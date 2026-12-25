import * as THREE from 'three';
import type { ObjectName, Room } from '@/data/site';
import { rgb, Spring } from './build';
import { bus } from './events';
import { Fireworks, heavens } from './heavens';
import { Land } from './land';
import { autoModel, AUTO, type AutoModel } from './models/auto';
import { realPeople, rickshawMaps } from './models/rickshaw';
import { marigold } from './models/green';
import { newSky, Rail, skyAt } from './rail';
import { basket, LAP } from './street';
import { dropFinishes, setWind } from './models/kit';
import { Polish } from './post';
import { objects, type Body, type Built, type Halo, type Live } from './objects';

/**
 * One pile of loose pieces that keeps rebuilding itself.
 *
 * Every piece is on its own spring. Whatever the current object needs gets
 * pulled out of the sea; the rest floats, waves and gets out of your way.
 */

export interface Scene { object: ObjectName; letters: string; room: Room; name: string }
/** Where on screen the object belongs, in CSS pixels. */
export interface Stage { x: number; y: number; w: number; h: number }

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  scenes: Scene[];
  pieces: number;
  calm: boolean;
  shadows: boolean;
  /** Glow and film finish; needs a fair graphics chip. */
  polish: boolean;
  /** Only for tests: a ready-made WebGL context. */
  context?: WebGL2RenderingContext;
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const CROPS = [['#2f8f4a', '#3fae55', '#1f7040', '#57c063'], ['#d9a520', '#8fae3a', '#5f8f34', '#e8c33a'], ['#178a63', '#2aa87a', '#0f6b50'], ['#ff8a12', '#ffb01f', '#ff6a1a', '#2f8f4a']];
const SPECKS = ['#ffb01f', '#f0336b', '#19a974', '#fff3dc', '#35c4e8', '#ff6b1a'];

/** A cube with cut edges: 44 triangles, reads as rounded. */
function block(): THREE.BufferGeometry {
  const b = 0.5, c = 0.41;
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const key = new Map<string, number>();
  const v = (s: number[], a: number) => {
    const k = s.join() + a;
    let i = key.get(k);
    if (i === undefined) {
      i = pos.length / 3;
      key.set(k, i);
      for (let q = 0; q < 3; q++) { pos.push(s[q] * (q === a ? b : c)); nor.push(q === a ? s[q] : 0); }
    }
    return i;
  };
  const tri = (i: number, j: number, k: number) => {
    const p = (n: number) => new THREE.Vector3(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
    const A = p(i), n = p(j).sub(A).cross(p(k).sub(A));
    if (n.dot(A) < 0) idx.push(i, k, j); else idx.push(i, j, k);
  };
  const S = [-1, 1];
  // The six faces come first: shadows are cast from those alone.
  for (let a = 0; a < 3; a++) for (const s of S) {
    const u = (a + 1) % 3, w = (a + 2) % 3;
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, n]) => { const t = [0, 0, 0]; t[a] = s; t[u] = m; t[w] = n; return v(t, a); });
    tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
  }
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, w = (a + 2) % 3;
    for (const m of S) for (const n of S) {
      const e = S.map((s) => { const t = [0, 0, 0]; t[a] = s; t[u] = m; t[w] = n; return [v(t, u), v(t, w)]; });
      tri(e[0][0], e[0][1], e[1][1]); tri(e[0][0], e[1][1], e[1][0]);
    }
  }
  for (const x of S) for (const y of S) for (const z of S) tri(v([x, y, z], 0), v([x, y, z], 1), v([x, y, z], 2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Text under the object instead of beside it. The stylesheet asks the same question. */
const upright = (w: number, h: number) => w < 760 || w < h;

export class World {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.5, 90);
  private scene = new THREE.Scene();
  private mesh: THREE.InstancedMesh;
  private key: THREE.DirectionalLight;
  private rim: THREE.DirectionalLight;
  private sky: THREE.ShaderMaterial;
  private hemi = new THREE.HemisphereLight('#ffc9b0', '#3a1420', 0.7);
  private halos: THREE.Points;
  private haloMat: THREE.ShaderMaterial;
  private fog = new THREE.FogExp2(0x000000, 0.045);

  private n: number;
  private p: Float32Array; private v: Float32Array; private t: Float32Array;
  private hold: Float32Array; private startAt: Float32Array;
  private col: Float32Array; private colTo: Float32Array;
  private glow: Float32Array; private glowTo: Float32Array;
  private shade: Float32Array; private shadeTo: Float32Array;
  private size: Float32Array; private sizeTo: Float32Array;
  /** 1 just after a knock, fading to 0: how much the spring lets go. */
  private loose: Float32Array;
  private axis: Float32Array; private stiff: Float32Array; private yaw0: Float32Array;
  private seaX: Float32Array; private seaZ: Float32Array; private seaKind: Uint8Array;
  /** Where each loose piece grows right now, and how much room it has there. */
  private wx: Float32Array; private wz: Float32Array; private room4: Float32Array;
  /** Which object slot a piece fills, or -1 for the sea; and the other way round. */
  private slot: Int32Array; private owner: Int32Array;
  private local: Float32Array;
  /** Group of each place + 1; 0 for none. */
  private gid: Uint8Array;
  /** Each group's axes, turned with the object. */
  private axes = new Float32Array(9 * 64);
  /** Finished models of the current object, and how whole each one is. */
  private bodies: { b: Body; whole: Spring; wait: number; stray: number; n: number }[] = [];
  /** Body of each place + 1; 0 for none. */
  private bid = new Uint8Array(0);
  private table = new THREE.Group();
  private polish: Polish | null = null;
  private storm = { t: 9, end: 0, mode: -1 };
  /** Counts down while the street celebrates. */
  private feast = 0;
  private count = 0;

  private built!: Built;
  private index = -1;
  private time = 0;
  private spin = 0; private spinV = 0; private tilt = 0; private tiltV = 0; private grabbed = false;
  private look = { x: 0, y: 0, tx: 0, ty: 0 };
  private poke: { x: number; y: number; power: number } | null = null;
  private ripples: { x: number; z: number; age: number; power: number }[] = [];
  private wind = 0;
  private stage: Stage = { x: 0, y: 0, w: 1, h: 1 };
  private view = { w: 1, h: 1 };
  private cam = { dist: 14, ox: 0, oy: 0, pitch: 0.2, y: 0, fresh: true };
  // --- the ride ---
  private rail!: Rail; private land!: Land;
  /** The current stop, in the world. */
  private at = new THREE.Vector3();
  /** Stops driven: where the page is, and where the camera has got to. */
  private s = 0; private sTo = 0; private sv = 0; private jolt = 0; private intro = 1; private arriving = false;
  private focus = new THREE.Vector3();
  private hero!: AutoModel & { root: THREE.Group; beam: THREE.Mesh };
  private ride = { x: 0, z: 0, yaw: 0, y: 0, vy: 0, v: 0, roll: 0, lap: Math.PI / 2 + 1.9, squash: new Spring(300, 11), dip: new Spring(120, 7), was: 0, steer: 0, lean: 0, fresh: true };
  private trail!: { mesh: THREE.InstancedMesh; at: { x: number; y: number; z: number; leg: number; got: number }[] };
  private fire = new Fireworks(); private show4 = 0;
  private heaven = newSky();
  private room = { dark: new THREE.Color(), glow: new THREE.Color(), accent: new THREE.Color() };
  private roomTo = { dark: new THREE.Color(), glow: new THREE.Color(), accent: new THREE.Color() };
  private ray = new THREE.Raycaster();
  private uAccent = { value: new THREE.Color() };
  private made = new Map<string, Built>();
  calm: boolean;

  constructor(private o: WorldOptions) {
    this.calm = o.calm;
    const n = (this.n = o.pieces);
    const f = (k = 1) => new Float32Array(n * k);
    this.p = f(3); this.v = f(3); this.t = f(3); this.hold = f(3); this.startAt = f();
    this.col = f(3); this.colTo = f(3); this.glow = f(); this.glowTo = f();
    this.shade = f().fill(1); this.shadeTo = f().fill(1); this.size = f(); this.sizeTo = f();
    this.loose = f(); this.axis = f(3); this.stiff = f(); this.yaw0 = f(); this.seaX = f(); this.seaZ = f(); this.wx = f().fill(1e6); this.wz = f().fill(1e6); this.room4 = f();
    this.seaKind = new Uint8Array(n);
    this.slot = new Int32Array(n).fill(-1); this.owner = new Int32Array(n).fill(-1);
    this.local = f(3); this.gid = new Uint8Array(n);

    this.renderer = new THREE.WebGLRenderer({
      canvas: o.canvas, context: o.context, antialias: !o.polish, powerPreference: 'high-performance', stencil: false,
    });
    const r = this.renderer;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.02;
    // Asking the driver for shader errors makes the page wait for it.
    r.debug.checkShaderErrors = false;
    r.shadowMap.enabled = o.shadows;
    r.shadowMap.type = THREE.PCFShadowMap;

    const geo = block();
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.0 });
    const accent = this.uAccent;
    mat.onBeforeCompile = (s) => {
      s.uniforms.uAccent = accent;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aLook;\nvarying vec2 vLook;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = aLook;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vLook;\nuniform vec3 uAccent;')
        // Glow above zero lights a piece in its own colour; below zero, in the room's.
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vLook.x > 0. ? diffuseColor.rgb * vLook.x : uAccent * -vLook.x;\ndiffuseColor.rgb *= vLook.y;');
    };
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = o.shadows;
    this.mesh.onBeforeShadow = () => geo.setDrawRange(0, 36);
    this.mesh.onAfterShadow = () => geo.setDrawRange(0, Infinity);
    this.scene.add(this.mesh);
    this.scene.fog = this.fog;

    this.key = new THREE.DirectionalLight('#fff0d8', 4.6);
    this.key.castShadow = o.shadows;
    this.key.shadow.mapSize.set(1024, 1024);
    Object.assign(this.key.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 34 });
    this.key.shadow.bias = -0.0012;
    this.key.shadow.normalBias = 0.03;
    this.rim = new THREE.DirectionalLight('#ffffff', 2.4);
    this.scene.add(this.key, this.key.target, this.rim);

    const h = heavens();
    this.sky = h.mat;
    this.scene.add(h.quad);

    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3));
    hg.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(32), 4));
    hg.setAttribute('wide', new THREE.BufferAttribute(new Float32Array(8), 1));
    this.haloMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { px: { value: 1 }, linear: { value: 0 } },
      vertexShader: `attribute vec4 tone; attribute float wide; varying vec4 vTone; uniform float px;
        void main(){ vTone = tone; vec4 m = modelViewMatrix * vec4(position, 1.); m.z += .6; gl_Position = projectionMatrix * m; gl_PointSize = wide * px / -m.z; }`,
      fragmentShader: `varying vec4 vTone; uniform float linear; void main(){ float d = length(gl_PointCoord - .5) * 2.; float k = max(0., 1. - d); gl_FragColor = vec4(vTone.rgb * vTone.a * (k * k * .55 + pow(k, 6.) * .45), 1.); if (linear > .5) gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(1.7)); }`,
    });
    this.halos = new THREE.Points(hg, this.haloMat);
    this.halos.frustumCulled = false;
    this.scene.add(this.halos);

    this.table.matrixAutoUpdate = false;
    this.scene.add(this.table, this.hemi, this.fire.points);
    if (o.polish) this.polish = new Polish(r);
    this.sky.uniforms.linear.value = o.polish ? 1 : 0; this.haloMat.uniforms.linear.value = o.polish ? 1 : 0;
    this.studio();
    this.scatter();
    this.village();
  }

  /** A few soft boxes to reflect, so the pieces look like something. */
  private studio() {
    const s = new THREE.Scene();
    const wall = (c: string, k: number, x: number, y: number, z: number, w: number, h: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    // Dusk all around: dark blue above, a hot band at the horizon, red earth below.
    const dome = new THREE.SphereGeometry(20, 32, 24), P = dome.getAttribute('position'), C = new Float32Array(P.count * 3);
    const stops: [number, string][] = [[-1, '#2a0f12'], [-0.12, '#5b2320'], [0.02, '#ff8a4a'], [0.16, '#a8405a'], [0.45, '#2a3560'], [1, '#101a30']];
    const a = new THREE.Color(), b = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i) / 20, q = Math.max(1, stops.findIndex(([h]) => h >= y));
      a.set(stops[q - 1][1]).lerp(b.set(stops[q][1]), (y - stops[q - 1][0]) / (stops[q][0] - stops[q - 1][0]));
      C.set([a.r, a.g, a.b], i * 3);
    }
    dome.setAttribute('color', new THREE.BufferAttribute(C, 3));
    s.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    wall('#fff1da', 8, -5, 7, 5, 6, 3);
    wall('#cfe6ff', 3.4, 7, 3, 4, 2, 7);
    wall('#ff9a4a', 6, 0, 1.2, -8, 9, 2.4);
    const gen = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = gen.fromScene(s, 0.03).texture;
    this.scene.environmentIntensity = 0.55;
    gen.dispose();
  }

  private scatter() {
    const { n } = this, side = Math.ceil(Math.sqrt(n)), L = this.tile = n < 4000 ? 27 : 32;
    for (let i = 0; i < n; i++) {
      const h = (k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
      // Shuffled, so what an object borrows leaves gaps everywhere and not one hole.
      const q = (i * 7919) % (side * side);
      this.seaX[i] = (((q % side) + h(1)) / side - 0.5) * L;
      this.seaZ[i] = ((Math.floor(q / side) + h(2)) / side - 0.5) * L;
      this.yaw0[i] = (h(9) - 0.5) * 0.9;
      this.seaKind[i] = Math.floor(h(3) * 255);
      const ax = new THREE.Vector3(h(4) - 0.5, h(5) - 0.5, h(6) - 0.5).normalize();
      this.axis.set([ax.x, ax.y, ax.z], i * 3);
      this.stiff[i] = 34 + h(7) * 34;
      // They fall out of the evening sky when the page opens.
      this.p.set([(h(1) - 0.5) * 15, 9 + h(8) * 15, (h(2) - 0.5) * 9], i * 3);
      this.col.set(rgb(SPECKS[i % SPECKS.length]), i * 3);
    }
  }
  private tile = 30; private sown = 0; private late = 0;
  /** How far the land itself has slid past, on the endless road. */
  private flow = new THREE.Vector2(); private flown = 0;

  /** What grows at a place: rows of paddy, mustard and marigold, the same patches the ground shows. */
  private plant(i: number, wx: number, wz: number) {
    let x = wx + this.flow.x, z = wz + this.flow.y;
    const cx = Math.floor(x / 9), cz = Math.floor(z / 9), fr = (v: number) => v - Math.floor(v);
    let a = fr(cx * 0.1031), b = fr(cz * 0.1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d;
    const pick = fr((a + b) * c);
    if (pick < 0.5) x = Math.round(x / 0.9) * 0.9; else z = Math.round(z / 0.9) * 0.9;
    const list = pick < 0.3 ? CROPS[0] : pick < 0.55 ? CROPS[1] : pick < 0.8 ? CROPS[2] : CROPS[3];
    this.wx[i] = x; this.wz[i] = z; this.room4[i] = this.rail.free(x - this.flow.x, z - this.flow.y) * (0.55 + this.seaKind[i] / 560);
    return list[this.seaKind[i] % list.length];
  }

  /** Put the auto on the road, or swap in the detailed one once it has arrived. */
  private board() {
    const h = this.hero; h.root.add(h.body, ...h.wheels.map((w) => w.mesh)); this.big = h.real ? AUTO : 0.75; // the simple one is built taller: this makes them the same size
    h.beam.position.set(h.real ? 3.3 : 3.55, 0.05, 0);
  }
  private met = false;
  private big = AUTO; private lent = false;
  freshAuto() {
    const cast = this.met ? null : realPeople();
    if (cast) { this.met = true; this.land.folk.recast(cast); }
    if (this.hero.grade === 2) return;
    const next = autoModel(); if (next.grade <= this.hero.grade) return;
    // Aftershock's twin has to match, so that stop is built again unless you're standing in it.
    const twin = this.rail.stops.findIndex((q) => q.through !== undefined);
    if (twin !== this.index) for (const k of ['p', 'l']) this.made.delete(twin + k);
    if (this.job?.i === twin) this.job = null;
    this.hero.root.remove(this.hero.body, ...this.hero.wheels.map((w) => w.mesh));
    this.hero = { ...this.hero, ...next }; this.board();
    for (const m of rickshawMaps()) this.renderer.initTexture(m);
    this.renderer.compile(this.hero.root, this.camera, this.scene);
  }

  private village() {
    const { scenes } = this.o, through = scenes.findIndex((s) => s.object === 'road'), portrait = upright(innerWidth, innerHeight);
    const slope = Math.tan(0.52);
    this.rail = new Rail(scenes.length, through, slope, (i) => (i === through ? (portrait ? 0.4 : 0.7) * Math.cos(0.52) : i === 0 || i === scenes.length - 1 ? 0.2 : portrait ? -0.7 : -0.9));
    this.land = new Land(this.rail, scenes.map((s) => s.name), scenes.map((s) => s.room.accent), this.n < 4000);
    this.scene.add(this.land.root);

    const root = new THREE.Group();
    // The headlight's pool on the road.
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d')!, g = c.createRadialGradient(20, 64, 4, 34, 64, 92);
    g.addColorStop(0, 'rgba(255,226,160,1)'); g.addColorStop(0.35, 'rgba(255,205,130,.5)'); g.addColorStop(1, 'rgba(255,190,110,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(6, 52); c.lineTo(126, 2); c.lineTo(126, 126); c.lineTo(6, 76); c.fill();
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.rotation.x = -Math.PI / 2; beam.position.set(3.55, 0.05, 0); root.add(beam);
    this.hero = { ...autoModel(), root, beam };
    this.board();
    this.scene.add(root);

    // Marigolds left along the road, a few on every leg.
    const at: { x: number; y: number; z: number; leg: number; got: number }[] = [];
    for (let leg = 0; leg < scenes.length - 1; leg++) for (let q = 0; q < 5; q++) {
      const x = this.rail.x(leg + 0.3 + q * 0.105);
      // The middle one hangs too high to drive through: hop for it.
      at.push({ x, y: q === 1 ? 2.35 : 0.8 + (q % 4 ? 0.2 : 0), z: this.rail.at(x).z, leg, got: 0 });
    }
    basket.total = at.length + basket.prize * (scenes.length - 2);
    const mesh = new THREE.InstancedMesh(marigold(), new THREE.MeshStandardMaterial({ roughness: 0.7, vertexColors: true, emissive: '#ff6a00', emissiveIntensity: 0.4 }), at.length);
    at.forEach((_, i) => mesh.setColorAt(i, new THREE.Color(['#ff7a00', '#ffb01f', '#ff9500'][i % 3])));
    mesh.frustumCulled = false; mesh.castShadow = true;
    this.trail = { mesh, at }; this.scene.add(mesh);
  }

  private build(i: number): Built {
    const portrait = upright(this.view.w, this.view.h);
    const id = i + (portrait ? 'p' : 'l');
    let b = this.made.get(id);
    if (!b) {
      for (const it = this.plan(i); !it.next().done;);
      b = this.made.get(id)!;
    }
    return b;
  }

  /** Builds one stop and gets it onto the graphics chip, a slice at a time. */
  private *plan(i: number): Generator<void> {
    const portrait = upright(this.view.w, this.view.h), id = i + (portrait ? 'p' : 'l'), s = this.o.scenes[i];
    if (this.made.has(id)) return;
    const work = objects[s.object]({ budget: Math.floor(this.n * 0.72), letters: s.letters, accent: s.room.accent, portrait, finale: i === this.o.scenes.length - 1 && i > 0 });
    let b: Built;
    if ('next' in work) { for (;;) { const q = work.next(); if (q.done) { b = q.value; break; } yield; } } else b = work;
    yield;
    b.foot ??= Math.min(...b.pieces.filter((q) => q.size > 0.02 && !q.tag).map((q) => q.y - q.size / 2));
    // Pictures go up one by one, then the shaders are prepared.
    for (const { model } of b.bodies ?? []) for (const m of this.pictures(model)) { this.renderer.initTexture(m); yield; }
    for (const { model } of b.bodies ?? []) { this.prepare(model); yield; }
    this.made.set(id, b);
  }
  private *pictures(o: THREE.Object3D): Generator<THREE.Texture> {
    const seen = new Set<THREE.Texture>();
    o.traverse((m) => { if (m instanceof THREE.Mesh || m instanceof THREE.Sprite) for (const q of [m.material].flat()) if ('map' in q && q.map instanceof THREE.Texture) seen.add(q.map); });
    yield* seen;
  }
  private prepare(o: THREE.Object3D) {
    const r = this.renderer, was = r.getRenderTarget();
    if (this.polish) r.setRenderTarget(this.polish.target);
    r.compile(o, this.camera, this.scene);
    r.setRenderTarget(was);
  }
  /** Everything along the road, ready before the first frame is shown. */
  async open() {
    for (const m of this.pictures(this.scene)) this.renderer.initTexture(m);
    // One unseen picture with everything in it: whatever is drawn for the first time is slow, so it happens here.
    const all = new THREE.Group(); all.add(...(this.build(0).bodies ?? []).map((b) => b.model));
    this.scene.add(all);
    this.prepare(this.scene);
    await new Promise((ok) => setTimeout(ok, 60));
    const seen = new Map<THREE.Object3D, [boolean, boolean]>();
    this.scene.traverse((o) => { seen.set(o, [o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    this.camera.position.set(0, 3, 14); this.camera.lookAt(0, 1, 0); this.key.position.set(-5, 9, 10); this.camera.updateMatrixWorld();
    this.sharpness(0.1); this.render(); this.sharpness(1); // small is enough for that
    seen.forEach(([v, f], o) => { o.visible = v; o.frustumCulled = f; });
    this.scene.remove(all);
  }

  private job: { i: number; it: Generator<void> } | null = null;
  private has(i: number) { return this.made.has(i + (upright(this.view.w, this.view.h) ? 'p' : 'l')); }
  /** Is stop i built? If not it goes to the front of the queue. */
  built4(i: number) {
    if (this.has(i)) return true;
    if (this.job?.i !== i) this.job = { i, it: this.plan(i) };
    return false;
  }
  /** Build a little of whatever is needed next, for at most `ms`. */
  work(ms: number) {
    const end = performance.now() + ms;
    do {
      if (!this.job) {
        const here = this.nearest, next = this.o.scenes.map((_, i) => i).filter((i) => !this.has(i)).sort((a, c) => Math.abs(a - here - 0.3) - Math.abs(c - here - 0.3))[0];
        if (next === undefined) return;
        this.job = { i: next, it: this.plan(next) };
      }
      if (this.job.it.next().done) this.job = null;
    } while (performance.now() < end);
  }

  /** Rebuild the pile into scene `i`. */
  show(i: number, stage: Stage) {
    this.stage = stage;
    if (i === this.index) return;
    const first = this.index < 0;
    this.index = i;
    const stop = this.rail.stops[i];
    const b = (this.built = this.build(i));
    const room = this.o.scenes[i].room;
    this.roomTo.dark.set(room.dark); this.roomTo.glow.set(room.glow); this.roomTo.accent.set(room.accent);
    if (first) { this.room.dark.copy(this.roomTo.dark); this.room.glow.copy(this.roomTo.glow); this.room.accent.copy(this.roomTo.accent); }

    const was = this.at.clone();
    this.at.set(stop.x, 0.1 - (b.foot ?? 0), stop.z);
    // After a long jump the pieces rain down from above instead of crossing half the country.
    if (!first && Math.abs(this.at.x - was.x) > 32) for (let k = 0; k < this.n; k++) if (this.slot[k] >= 0) {
      const a = k * 3;
      this.p[a] += this.at.x - was.x; this.p[a + 1] += 7 + (k % 23) * 0.25; this.p[a + 2] += this.at.z - was.z; this.v[a] = this.v[a + 1] = this.v[a + 2] = 0;
    }
    const m = (this.count = Math.min(b.pieces.length, this.n));
    for (let j = 0; j < m; j++) {
      this.local.set([b.pieces[j].x, b.pieces[j].y, b.pieces[j].z], j * 3);
      this.gid[j] = (b.pieces[j].group ?? -1) + 1;
    }

    // Finished models step aside while the pieces travel.
    this.table.clear();
    this.bid = new Uint8Array(m);
    this.bodies = (b.bodies ?? []).map((body, q) => {
      body.model.visible = false; body.model.matrixAutoUpdate = false;
      this.table.add(body.model);
      let n = 0;
      for (const [from, to] of body.of) for (let j = from; j < to && j < m; j++) { this.bid[j] = q + 1; n++; }
      return { b: body, whole: new Spring(190, 15), wait: this.calm ? 0 : first ? (this.arriving ? 2.6 : 1.7) : 1.5, stray: 1, n };
    });

    // Pair pieces and places from left to right, so paths cross as little as possible.
    const jitter = (k: number) => { const s = Math.sin(k * 78.233) * 43758.5; return (s - Math.floor(s) - 0.5) * 1.6; };
    const order = (k: number) => { const s = Math.sin(k * 12.9898) * 43758.5453; return s - Math.floor(s); };
    const rank = new Float32Array(this.n);
    for (let k = 0; k < this.n; k++) rank[k] = order(k) - (this.slot[k] >= 0 ? 2 : 0);
    const near = Array.from({ length: this.n }, (_, k) => k).sort((a, c) => rank[a] - rank[c]).slice(0, m);
    for (const k of near) rank[k] = this.p[k * 3] + jitter(k);
    near.sort((a, c) => rank[a] - rank[c]);
    const row = new Float32Array(m);
    for (let k = 0; k < m; k++) row[k] = this.local[k * 3] + jitter(k);
    const places = Array.from({ length: m }, (_, k) => k).sort((a, c) => row[a] - row[c]);
    this.slot.fill(-1); this.owner.fill(-1);
    for (let k = 0; k < m; k++) { this.slot[near[k]] = places[k]; this.owner[places[k]] = near[k]; }

    for (let k = 0; k < this.n; k++) {
      const j = this.slot[k];
      this.hold.set(this.p.subarray(k * 3, k * 3 + 3), k * 3);
      if (j >= 0) {
        const q = b.pieces[j];
        this.colTo.set([q.r, q.g, q.b], k * 3);
        this.glowTo[k] = q.glow; this.sizeTo[k] = q.size; this.shadeTo[k] = q.shade;
        this.startAt[k] = this.time + (first ? (this.arriving ? 0.9 : 0.3) : 0) + (q.y + b.frame.h / 2) * (first ? 0.13 : 0.09) + Math.abs(jitter(k)) * (first ? 0.4 : 0.22);
      } else {
        this.colTo.set(rgb(this.plant(k, this.seaX[k] + stop.x, this.seaZ[k] + stop.z)), k * 3);
        this.wx[k] = 1e6;
        this.glowTo[k] = 0; this.shadeTo[k] = 1;
        this.startAt[k] = this.time + (first ? Math.abs(jitter(k)) * 0.6 : Math.abs(jitter(k)) * 0.35);
      }
    }
    if (stop.through !== undefined || b.grip) { this.spin = this.spinV = 0; } else this.spinV += first ? 0 : 1.4;
    if (!first && !this.calm) for (let k = 0; k < this.n; k++) {
      // The old object comes undone in a whirl.
      if (this.slot[k] < 0 && k % 3) continue;
      const a = k * 3, w = 3 + order(k) * 6;
      this.v[a] += -(this.p[a + 2] - was.z) * w * 0.5; this.v[a + 2] += (this.p[a] - was.x) * w * 0.5; this.v[a + 1] += w * 0.8;
      this.loose[k] = Math.max(this.loose[k], 0.35 + order(k) * 0.3);
    }
    if (this.calm) {
      this.time += 1;
      this.targets(1 / 60);
      this.p.set(this.t); this.v.fill(0);
      this.col.set(this.colTo); this.glow.set(this.glowTo); this.size.set(this.sizeTo); this.shade.set(this.shadeTo);
      this.spin = 0; this.spinV = 0;
      this.room.dark.copy(this.roomTo.dark); this.room.glow.copy(this.roomTo.glow); this.room.accent.copy(this.roomTo.accent);
      this.cam.fresh = true;
    }
  }

  resize(w: number, h: number, dpr: number) {
    const was = upright(this.view.w, this.view.h);
    this.view = { w, h };
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.polish?.resize(Math.round(w * dpr), Math.round(h * dpr));
    this.camera.aspect = w / h;
    if (this.index >= 0 && was !== upright(w, h)) { const i = this.index; this.index = -2; this.show(i, this.stage); }
    this.cam.fresh = true;
  }

  // --- hands ------------------------------------------------------------
  /** Pointer over the scene, -1..1 on both axes. */
  hover(x: number, y: number, power = 1) { this.look.tx = x; this.look.ty = y; this.poke = { x, y, power }; }
  leave() { this.poke = null; this.look.tx = this.look.ty = 0; }
  /** The phone itself was tilted. */
  lean(x: number, y: number) { if (!this.poke) { this.look.tx = x; this.look.ty = y; } }
  grab() { this.grabbed = true; }
  drag(dx: number, dy: number, dt: number) {
    this.spin += dx * 0.0085; this.tilt = Math.max(-0.5, Math.min(0.6, this.tilt + dy * 0.004));
    this.spinV = this.spinV * 0.6 + (dx * 0.0085) / Math.max(0.008, dt) * 0.4;
  }
  release() { this.grabbed = false; }
  /** Scrolling blows through the pile. */
  blow(v: number) { this.wind = Math.max(-14, Math.min(14, this.wind + v)); }

  /** Is the pointer on something that answers? For the cursor. */
  over(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const { origin: o, direction: d } = this.ray.ray;
    if (this.onHero()) return true;
    const met = this.land.folk.hit(this.ray.ray);
    if (met && !this.behind(met.far)) return true;
    for (let i = 0; i < this.n; i += 2) {
      if (this.slot[i] < 0) continue;
      const k = i * 3, a = this.p[k] - o.x, b = this.p[k + 1] - o.y, c = this.p[k + 2] - o.z, s = a * d.x + b * d.y + c * d.z;
      if ((a - d.x * s) ** 2 + (b - d.y * s) ** 2 + (c - d.z * s) ** 2 < 0.05) return true;
    }
    return false;
  }
  private onHero() {
    if (!this.hero.root.visible) return false;
    const { origin: o, direction: d } = this.ray.ray, a = this.ride.x - o.x, b = 0.65 - o.y, c = this.ride.z - o.z, s = a * d.x + b * d.y + c * d.z;
    if (s < 0 || (a - d.x * s) ** 2 + ((b - d.y * s) * 1.2) ** 2 + (c - d.z * s) ** 2 > 0.62) return false;
    return !this.behind(s);
  }
  /** Does a piece of the scene stand in front of something `s` away under the finger? */
  private behind(s: number) {
    const { origin: o, direction: d } = this.ray.ray;
    for (let i = 0; i < this.n; i++) if (this.slot[i] >= 0) {
      const k = i * 3, x = this.p[k] - o.x, y = this.p[k + 1] - o.y, z = this.p[k + 2] - o.z, q = x * d.x + y * d.y + z * d.z;
      if (q > 0 && q < s - 0.8 && (x - d.x * q) ** 2 + (y - d.y * q) ** 2 + (z - d.z * q) ** 2 < 0.03) return true;
    }
    return false;
  }
  /** Paam paam. */
  honk() {
    bus.emit('honk');
    if (this.ride.y === 0) this.ride.vy = 5;
    this.ride.squash.v += 5; this.jolt = Math.max(this.jolt, 0.35);
    this.ripples.unshift({ x: this.ride.x, z: this.ride.z, age: 0, power: 0.8 });
    this.built.call?.('honk', this.live);
    this.land.folk.startle(this.ride.x, this.ride.z);
  }

  tap(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const { origin: o, direction: d } = this.ray.ray;
    if (this.onHero()) { this.honk(); return; }
    const met = this.land.folk.hit(this.ray.ray);
    if (met && !this.behind(met.far)) { this.land.folk.greet(met.who); bus.emit('pop'); bus.chat(met.who.kind); return; }
    let best = -1, score = 1e9;
    for (let i = 0; i < this.n; i++) {
      const k = i * 3, a = this.p[k] - o.x, b = this.p[k + 1] - o.y, c = this.p[k + 2] - o.z;
      const s = a * d.x + b * d.y + c * d.z;
      const e = (a - d.x * s) ** 2 + (b - d.y * s) ** 2 + (c - d.z * s) ** 2;
      const j = this.slot[i], reach = (j >= 0 && this.built.pieces[j].reach) || 0.35;
      // Small things that ask for a tap win over whatever stands in front of them.
      const near = reach > 0.35 ? s - reach * 12 : s;
      if (this.size[i] > 0.03 && e < reach * reach && near < score) { score = near; best = i; }
    }
    const hit = new THREE.Vector3();
    if (best < 0) {
      const s = -o.y / d.y;
      if (!(s > 0 && s < 60)) return;
      hit.copy(d).multiplyScalar(s).add(o);
    } else hit.fromArray(this.p, best * 3);
    this.ripples.unshift({ x: hit.x, z: hit.z, age: 0, power: 1 });
    this.ripples.length = Math.min(this.ripples.length, 4);
    const j = best < 0 ? -1 : this.slot[best];
    const answered = j >= 0 && this.built.hit?.(j, this.live);
    if (j < 0 || this.calm) return;
    if (answered !== 'solid') { if (this.bid[j]) this.undo(this.bid[j] - 1, 0.75); this.knock(hit, d); }
    if (!answered) bus.emit('knock');
  }

  /** Turn a finished model back into its pieces, for a while. */
  private undo(q: number, rest: number) {
    const o = this.bodies[q];
    if (!o || !o.b.of.length || this.calm) return;
    o.whole.x = o.whole.v = 0; o.whole.to = 0; o.wait = rest; o.stray = 1;
  }

  private knock(hit: THREE.Vector3, d: THREE.Vector3) {
    hit.addScaledVector(d, -0.35);
    for (let i = 0; i < this.n; i++) {
      const k = i * 3, a = this.p[k] - hit.x, b = this.p[k + 1] - hit.y, c = this.p[k + 2] - hit.z;
      const q = a * a + b * b + c * c;
      if (q > 4.6) continue;
      const near = 1 - q / 4.6;
      this.loose[i] = Math.max(this.loose[i], near);
      const f = (7.5 * near) / Math.sqrt(q + 0.05);
      this.v[k] += a * f + d.x * f * 0.3; this.v[k + 1] += b * f + f * 0.25; this.v[k + 2] += c * f;
    }
  }

  /** Take the whole scene apart, a different way each time, and let it find its way back. */
  chaos() {
    bus.emit('chaos');
    if (this.calm) return;
    const mode = (this.storm.mode + 1) % 3, { p, v, n } = this;
    this.storm = { t: 0, end: [0.05, 1.9, 1.15][mode], mode };
    this.jolt = 1.4;
    const party = SPECKS.map(rgb), y0 = this.at.y + (this.built.frame.y ?? 0);
    this.spinV += mode === 1 ? 7 : 3;
    this.bodies.forEach((_, q) => this.undo(q, this.storm.end + 0.9));
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const h = Math.abs(Math.sin(i * 91.7)), solid = this.slot[i] >= 0;
      if (solid || i % 2) this.col.set(party[(i * 7) % party.length], k);
      this.loose[i] = mode === 0 ? 1.15 : 0;
      if (mode !== 0) continue;
      const a = p[k] - this.at.x + this.axis[k], b = p[k + 1] - y0 + 0.8 + this.axis[k + 1], c = p[k + 2] - this.at.z + this.axis[k + 2];
      const f = ((solid ? 11 : 6) + h * 9) / Math.sqrt(a * a + b * b + c * c + 0.4);
      v[k] += a * f; v[k + 1] += Math.abs(b) * f + 4 * h; v[k + 2] += c * f;
    }
  }
  /** The kolam is finished: the whole floor dances for a while. */
  celebrate() { this.feast = 9; this.show4 = 7; if (!this.calm) { this.storm = { t: 0, end: 1.9, mode: 1 }; this.spinV += 6; this.bodies.forEach((_, q) => this.undo(q, 2.8)); } }

  // --- the ride ---------------------------------------------------------
  /** Where the page is: 2 is at stop two, 2.5 halfway to the next. */
  drive(s: number) { this.sTo = s; }
  /** Jump there without the drive. */
  place4(s: number) { this.s = this.sTo = s; this.sv = 0; this.ride.fresh = true; this.cam.fresh = true; }
  /** Open with the camera coming down over the village. */
  arrive() { if (!this.calm) { this.arriving = true; this.intro = 1; } }
  skip() { this.arriving = false; }
  /** Is the camera close enough to stop i to start building it? */
  near(i: number) { return Math.abs(this.s - i) < 0.8; }
  /** 0 at sunset, 1 at sunrise. */
  get progress() { return this.s / Math.max(1, this.o.scenes.length - 1); }
  get travelling() { return Math.abs(this.sv); }
  get nearest() { return Math.max(0, Math.min(this.o.scenes.length - 1, Math.round(this.s))); }

  // --- every frame ------------------------------------------------------
  private live: Live = {
    time: 0, dt: 0, calm: false, spin: 0,
    place: (j, x, y, z) => { const L = this.local; L[j * 3] = x; L[j * 3 + 1] = y; L[j * 3 + 2] = z; },
    size: (j, s) => { this.sizeTo[this.owner[j]] = s; },
    color: (j, c) => { const k = this.owner[j] * 3; this.colTo[k] = c[0]; this.colTo[k + 1] = c[1]; this.colTo[k + 2] = c[2]; },
    glow: (j, g) => { this.glowTo[this.owner[j]] = g; },
    jump: (j) => { const k = this.owner[j]; if (this.startAt[k] < this.time) this.startAt[k] = -1; },
    halo: (k) => this.built.halos![k],
    thump: (x, z, power) => {
      const q = this.toWorld(x, 0, z);
      this.jolt = Math.max(this.jolt, power * 0.3);
      this.ripples.unshift({ x: q.x, z: q.z, age: 0, power });
      this.ripples.length = Math.min(this.ripples.length, 4);
    },
    shake: (j, f) => { const i = this.owner[j], k = i * 3; this.loose[i] = Math.max(this.loose[i], 0.55); this.v[k] += this.axis[k] * f; this.v[k + 1] += Math.abs(this.axis[k + 1]) * f; this.v[k + 2] += this.axis[k + 2] * f; },
  };

  private turn = { c: 1, s: 0, ct: 1, st: 0 };
  /** From the object's own space to the world. */
  toWorld(x: number, y: number, z: number, out = new THREE.Vector3()) {
    const { c, s, ct, st } = this.turn;
    const X = x * c + z * s, Z = -x * s + z * c;
    return out.set(X + this.at.x, y * ct - Z * st + this.at.y, y * st + Z * ct + this.at.z);
  }
  toScreen(x: number, y: number, z: number) {
    const q = this.toWorld(x, y, z).project(this.camera);
    return { x: (q.x * 0.5 + 0.5) * this.view.w, y: (0.5 - q.y * 0.5) * this.view.h };
  }

  /** Where every piece wants to be right now. */
  private targets(dt: number) {
    const b = this.built, { time } = this;
    this.live.time = time; this.live.dt = dt; this.live.calm = this.calm; this.live.spin = this.spin;
    if (b.tick && this.index >= 0) b.tick(this.live);
    const sway = this.calm ? 0 : Math.sin(time * 0.42) * b.sway;
    const a = b.yaw + (b.grip ? 0 : this.spin) + sway;
    const T = (this.turn = { c: Math.cos(a), s: Math.sin(a), ct: Math.cos(this.tilt), st: Math.sin(this.tilt) });
    const bob = this.calm ? 0 : Math.sin(time * 0.9) * 0.05;
    const { t, slot, local, gid, axes, at, tile: L } = this, F = this.focus, W = this.flow;
    const waves = this.calm ? 0 : 1, feast = this.calm ? 0 : Math.min(1, this.feast);
    const groups = b.groups ?? [], still = b.still;
    groups.forEach((g, q) => {
      for (let e = 0; e < 9; e += 3) {
        const x = g.m[e], y = g.m[e + 1], z = g.m[e + 2], Z = -x * T.s + z * T.c;
        axes[q * 9 + e] = x * T.c + z * T.s; axes[q * 9 + e + 1] = y * T.ct - Z * T.st; axes[q * 9 + e + 2] = y * T.st + Z * T.ct;
      }
    });
    const festive = SPECKS.map(rgb);
    for (let i = 0, k = 0; i < this.n; i++, k += 3) {
      const j = slot[i];
      if (j >= 0) {
        let x = local[j * 3], y = local[j * 3 + 1], z = local[j * 3 + 2];
        const g = gid[j] ? groups[gid[j] - 1] : null;
        if (g) {
          const e = g.m, a = x - g.px, c = y - g.py, d = z - g.pz;
          x = a * e[0] + c * e[3] + d * e[6] + g.px + g.x;
          y = a * e[1] + c * e[4] + d * e[7] + g.py + g.y;
          z = a * e[2] + c * e[5] + d * e[8] + g.pz + g.z;
        }
        y += still ? 0 : bob;
        const X = x * T.c + z * T.s, Z = -x * T.s + z * T.c;
        t[k] = X + at.x; t[k + 1] = y * T.ct - Z * T.st + at.y; t[k + 2] = y * T.st + Z * T.ct + at.z;
      } else {
        // The fields go on for ever: a piece left behind is planted again ahead.
        const bx = this.seaX[i] - W.x, bz = this.seaZ[i] - W.y, nx = bx + L * Math.round((F.x - bx) / L), nz = bz + L * Math.round((F.z - bz) / L);
        if (Math.abs(nx + W.x - this.wx[i]) > 1 || Math.abs(nz + W.y - this.wz[i]) > 1) {
          const fresh = this.wx[i] > 9e5;
          this.colTo.set(rgb(this.plant(i, nx, nz)), k);
          if (!fresh) { this.startAt[i] = -1; this.size[i] = 0; }
        }
        const x = this.wx[i] - W.x, z = this.wz[i] - W.y, edge = Math.max(Math.abs(x - F.x), Math.abs(z - F.z)) / (L / 2);
        const size = 0.29 * this.room4[i] * Math.max(0, Math.min(1, (1 - edge) * 5));
        this.sizeTo[i] = size;
        let y = size * 0.42 + waves * (Math.sin(x * 0.55 + z * 0.25 + time * 1.3) + Math.sin(z * 0.7 - time * 0.9 + x * 0.3)) * 0.05;
        if (feast) {
          y += feast * Math.max(0, Math.sin(time * 5.2 - Math.hypot(x - at.x, z - at.z) * 0.9)) * 0.7;
          if (((i + Math.floor(time * 4)) & 3) === 0) { const c = festive[(i + Math.floor(time * 2)) % festive.length]; this.colTo[k] = c[0]; this.colTo[k + 1] = c[1]; this.colTo[k + 2] = c[2]; }
        }
        for (const r of this.ripples) {
          const d = Math.hypot(x - r.x, z - r.z) - r.age * 6.2;
          if (d > -1.6 && d < 1.6) y += Math.exp(-d * d * 3.2) * 0.8 * Math.exp(-r.age * 1.1) * r.power;
        }
        t[k] = x; t[k + 1] = y; t[k + 2] = z;
        const crest = Math.max(0, y - size * 0.42 - 0.12);
        this.glowTo[i] = Math.min(0.5, crest * 1.4);
      }
    }
  }
  private last = new Float32Array(0);

  step(rawDt: number) {
    if (this.index < 0) return;
    const dt = Math.min(rawDt, 1 / 24);
    this.time += dt;
    const { n, p, v, t } = this;
    const ease = (r: number) => 1 - Math.exp(-r * dt);

    if (!this.grabbed) {
      this.spin += this.spinV * dt;
      this.spinV *= Math.exp(-dt * 1.5);
      // Settles back to its best side, the short way round.
      const near = Math.round(this.spin / (Math.PI * 2)) * Math.PI * 2;
      // The endless road swings back in line with the rest of the country.
      if (!this.built.grip && (Math.abs(this.spinV) < 0.6 || this.built.travelled)) this.spin += (near - this.spin) * ease(this.built.travelled ? 3 : 0.9);
      this.tiltV += (-this.tilt * 18 - this.tiltV * 5) * dt;
      this.tilt += this.tiltV * dt;
    }
    this.look.x += (this.look.tx - this.look.x) * ease(4);
    this.look.y += (this.look.ty - this.look.y) * ease(4);
    for (const r of this.ripples) r.age += dt;
    this.feast = Math.max(0, this.feast - dt);
    const storm = this.storm, whirl = storm.t < storm.end;
    storm.t += dt;
    if (whirl && storm.t >= storm.end && storm.mode > 0) this.fall(storm.mode);
    const ground = 0.12;
    this.travel(dt);
    this.assemble(dt);
    const far0 = new Float32Array(this.bodies.length + 1), { bid } = this;
    this.ripples = this.ripples.filter((r) => r.age < 3.2);

    if (this.last.length !== n * 3) this.last = new Float32Array(t);
    this.last.set(t);
    this.targets(dt);
    this.place(ease);

    // Fingers push pieces away from the line of sight.
    let ox = 0, oy = 0, oz = 0, dx = 0, dy = 0, dz = 0, push = 0;
    if (this.poke && !this.calm) {
      this.ray.setFromCamera(new THREE.Vector2(this.poke.x, this.poke.y), this.camera);
      ({ x: ox, y: oy, z: oz } = this.ray.ray.origin);
      ({ x: dx, y: dy, z: dz } = this.ray.ray.direction);
      push = 46 * this.poke.power;
    }
    const wind = this.calm ? 0 : this.wind;
    this.wind *= Math.exp(-dt * 6);
    const R = 0.85, R2 = R * R;
    const cE = ease(storm.t < 1.2 ? 1.2 : 4.5), sE = ease(7);
    const M = this.mesh.instanceMatrix.array as Float32Array;
    const C = this.mesh.instanceColor!.array as Float32Array;
    const look = this.mesh.geometry.getAttribute('aLook') as THREE.InstancedBufferAttribute;
    const L = look.array as Float32Array;
    const { c: rc, s: rs, ct, st } = this.turn;

    let drawn = 0;
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const solid = this.slot[i] >= 0;
      let tx = t[k], ty = t[k + 1], tz = t[k + 2];
      let vx = (tx - this.last[k]) / dt, vy = (ty - this.last[k + 1]) / dt, vz = (tz - this.last[k + 2]) / dt;
      if (this.startAt[i] < 0) {
        p[k] = tx; p[k + 1] = ty; p[k + 2] = tz; v[k] = v[k + 1] = v[k + 2] = 0; this.startAt[i] = 0;
        vx = vy = vz = 0;
      }
      if (this.time < this.startAt[i]) { tx = this.hold[k]; ty = this.hold[k + 1]; tz = this.hold[k + 2]; vx = vy = vz = 0; }
      if (vx * vx + vy * vy + vz * vz > 900) vx = vy = vz = 0;
      if (whirl && storm.mode > 0 && (solid || i % 2)) {
        const h = Math.abs(Math.sin(i * 53.3));
        vx = vy = vz = 0;
        if (storm.mode === 1) {
          const a = i * GOLDEN + this.time * (9 - h * 4), up = (i % 97) / 97, r = 0.35 + up * up * 3 + h * 0.5;
          tx = this.at.x + Math.cos(a) * r; tz = this.at.z + Math.sin(a) * r; ty = ground + up * 6.4;
        } else ty += 1.2 + h * 2.4;
      }
      const free = this.loose[i];
      if (free > 0) this.loose[i] = Math.max(0, free - dt * 0.75);
      const K = this.stiff[i] * (solid ? 1.25 : 0.7) * (1 - 0.94 * Math.min(1, free * 1.4)), D = 2 * Math.sqrt(K) * 0.58;
      let ax = K * (tx - p[k]) - D * (v[k] - vx);
      let ay = K * (ty - p[k + 1]) - D * (v[k + 1] - vy);
      let az = K * (tz - p[k + 2]) - D * (v[k + 2] - vz);
      if (push) {
        const a = p[k] - ox, b = p[k + 1] - oy, c = p[k + 2] - oz;
        const s = a * dx + b * dy + c * dz;
        const ex = a - dx * s, ey = b - dy * s, ez = c - dz * s, q = ex * ex + ey * ey + ez * ez;
        if (q < R2) {
          const d = Math.sqrt(q) + 0.02, f = ((1 - d / R) * push) / d;
          ax += ex * f; ay += ey * f; az += ez * f - (1 - d / R) * push * 0.25;
        }
      }
      if (free > 0) ay -= 7 * free;
      if (wind) ay += wind * (solid ? 1.1 : 2.2) * (0.4 + ((i * 37) % 100) / 80);
      // Loose pieces land on the ground and bounce.
      if (free > 0.25 && p[k + 1] < ground && v[k + 1] < 0) { v[k + 1] *= -0.55; v[k] *= 0.8; v[k + 2] *= 0.8; }
      v[k] += ax * dt; v[k + 1] += ay * dt; v[k + 2] += az * dt;
      p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt;

      const s0 = (this.size[i] += (this.sizeTo[i] - this.size[i]) * sE);
      this.col[k] += (this.colTo[k] - this.col[k]) * cE;
      this.col[k + 1] += (this.colTo[k + 1] - this.col[k + 1]) * cE;
      this.col[k + 2] += (this.colTo[k + 2] - this.col[k + 2]) * cE;
      this.glow[i] += (this.glowTo[i] - this.glow[i]) * sE;
      this.shade[i] += (this.shadeTo[i] - this.shade[i]) * cE;

      // Away from home a piece tumbles; at home it sits square.
      const gx = t[k] - p[k], gy = t[k + 1] - p[k + 1], gz = t[k + 2] - p[k + 2];
      const far = Math.sqrt(gx * gx + gy * gy + gz * gz);
      let m0, m1, m2, m3, m4, m5, m6, m7, m8;
      const g = solid ? this.gid[this.slot[i]] : 0;
      if (g) {
        const e = (g - 1) * 9, A = this.axes;
        m0 = A[e]; m1 = A[e + 1]; m2 = A[e + 2]; m3 = A[e + 3]; m4 = A[e + 4]; m5 = A[e + 5]; m6 = A[e + 6]; m7 = A[e + 7]; m8 = A[e + 8];
      } else if (solid) { m0 = rc; m1 = -rs * -st; m2 = -rs * ct; m3 = 0; m4 = ct; m5 = st; m6 = rs; m7 = rc * -st; m8 = rc * ct; }
      else { const y = this.yaw0[i], a = Math.cos(y), b = Math.sin(y); m0 = a; m1 = 0; m2 = -b; m3 = 0; m4 = 1; m5 = 0; m6 = b; m7 = 0; m8 = a; }
      if (far > 0.05) {
        const q = Math.min(far - 0.05, 3) * 1.7, c = Math.cos(q), w = Math.sin(q), u = 1 - c;
        const X = this.axis[k], Y = this.axis[k + 1], Z = this.axis[k + 2];
        const a0 = c + X * X * u, a1 = Y * X * u + Z * w, a2 = Z * X * u - Y * w;
        const a3 = X * Y * u - Z * w, a4 = c + Y * Y * u, a5 = Z * Y * u + X * w;
        const a6 = X * Z * u + Y * w, a7 = Y * Z * u - X * w, a8 = c + Z * Z * u;
        const b0 = a0 * m0 + a3 * m1 + a6 * m2, b1 = a1 * m0 + a4 * m1 + a7 * m2, b2 = a2 * m0 + a5 * m1 + a8 * m2;
        const b3 = a0 * m3 + a3 * m4 + a6 * m5, b4 = a1 * m3 + a4 * m4 + a7 * m5, b5 = a2 * m3 + a5 * m4 + a8 * m5;
        const b6 = a0 * m6 + a3 * m7 + a6 * m8, b7 = a1 * m6 + a4 * m7 + a7 * m8, b8 = a2 * m6 + a5 * m7 + a8 * m8;
        m0 = b0; m1 = b1; m2 = b2; m3 = b3; m4 = b4; m5 = b5; m6 = b6; m7 = b7; m8 = b8;
      }
      let s = s0;
      if (solid && bid[this.slot[i]]) {
        const w = bid[this.slot[i]], whole = this.bodies[w - 1].whole.x;
        if (far > 0.22) far0[w]++;
        s *= this.bodies[w - 1].b.guest && this.hero.root.visible ? 0 : Math.max(0, 1 - whole * 1.7);
      }
      // Only what can be seen is sent to be drawn.
      if (s < 0.004) continue;
      const o = drawn * 16, u = drawn * 3;
      C[u] = this.col[k]; C[u + 1] = this.col[k + 1]; C[u + 2] = this.col[k + 2];
      L[drawn * 2] = this.glow[i]; L[drawn * 2 + 1] = this.shade[i];
      drawn++;
      M[o] = m0 * s; M[o + 1] = m1 * s; M[o + 2] = m2 * s; M[o + 3] = 0;
      M[o + 4] = m3 * s; M[o + 5] = m4 * s; M[o + 6] = m5 * s; M[o + 7] = 0;
      M[o + 8] = m6 * s; M[o + 9] = m7 * s; M[o + 10] = m8 * s; M[o + 11] = 0;
      M[o + 12] = p[k]; M[o + 13] = p[k + 1]; M[o + 14] = p[k + 2]; M[o + 15] = 1;
    }
    this.bodies.forEach((o, q) => { o.stray = o.n ? far0[q + 1] / o.n : 0; });
    this.mesh.count = drawn;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    look.needsUpdate = true;
    this.glows();
  }

  private bm = new THREE.Matrix4();
  private bn = new THREE.Matrix4();
  /** Move the finished models with their object, and let them take over once the pieces are home. */
  private assemble(dt: number) {
    const { c, s, ct, st } = this.turn, { local, built } = this;
    this.table.matrix.set(c, 0, s, this.at.x, s * st, ct, -c * st, this.at.y, -s * ct, st, c * ct, this.at.z, 0, 0, 0, 1);
    this.table.matrixWorldNeedsUpdate = true;
    setWind(this.calm ? 0 : this.time);
    const size = (j: number) => { const i = this.owner[j]; return this.sizeTo[i] / built.pieces[j].size || 0; };
    for (const o of this.bodies) {
      const { b, whole } = o;
      o.wait -= dt;
      whole.to = o.wait <= 0 && o.stray < 0.05 ? 1 : whole.to;
      if (!b.of.length) { whole.to = 1; }
      if (this.calm) whole.x = 1; else whole.step(Math.min(dt, 1 / 40));
      const w = whole.x;
      b.model.visible = w > 0.02 && !(b.guest && this.hero.root.visible);
      if (!b.model.visible) continue;
      const pop = b.guest ? 1 : b.of.length ? 0.55 + 0.45 * w : w, g = b.group === undefined ? null : built.groups![b.group];
      if (g) {
        const m = g.m;
        this.bm.set(m[0], m[3], m[6], g.px + g.x, m[1], m[4], m[7], g.py + g.y, m[2], m[5], m[8], g.pz + g.z, 0, 0, 0, 1);
        this.bm.multiply(this.bn.makeScale(pop, pop, pop)).multiply(this.bn.makeTranslation(-g.px, -g.py, -g.pz));
      } else if (b.follow !== undefined) {
        const k = b.follow * 3, q = pop * size(b.follow);
        this.bm.makeScale(q, q, q).setPosition(local[k], local[k + 1], local[k + 2]);
      } else this.bm.makeScale(pop, pop, pop);
      b.model.matrix.copy(this.bm);
      b.model.matrixWorldNeedsUpdate = true;
      b.sync?.(local, size);
    }
  }

  private fall(mode: number) {
    for (let i = 0; i < this.n; i++) {
      this.loose[i] = mode === 1 ? 0.45 : 0;
      this.v[i * 3 + 1] += mode === 1 ? 2 : -9;
    }
    if (mode === 2) { this.ripples.unshift({ x: this.at.x, z: this.at.z, age: 0, power: 2.2 }); this.jolt = 1.6; }
  }

  private slow = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

  /** The auto, the marigolds on the road, and how far along the night we are. */
  private travel(dt: number) {
    this.step1 = dt;
    const { ride: r, rail, hero } = this, last = this.o.scenes.length - 1;
    if (this.calm) { this.s = Math.round(this.sTo); this.sv = 0; }
    else {
      // The camera follows the page with some weight; a long jump becomes a fast flight.
      const most = 6.5, want = Math.max(-most, Math.min(most, (this.sTo - this.s) * 5.5));
      this.sv += (want - this.sv) * (1 - Math.exp(-dt * 9));
      this.s = Math.max(0, Math.min(last, this.s + this.sv * dt));
      if (this.intro > 0) this.intro = Math.max(0, this.intro - dt / (this.arriving ? 3.3 : 0.5));
      this.jolt *= Math.exp(-dt * 5);
    }
    const i = Math.min(last, Math.floor(this.s + 1e-4)), t = this.s - i, stopAt = Math.round(this.s), leg = Math.abs(this.s - stopAt);
    const px = rail.x(this.s), road = rail.at(px);
    let wx = px, wz = road.z, yaw = -Math.atan(road.m);
    if ((stopAt === 0 || stopAt === last) && leg < 0.2) {
      // Laps of the yard while you look around; out through the front when you go.
      const stop = rail.stops[stopAt], front = Math.PI / 2, left = (((r.lap - front) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const go = leg > 0.004;
      if (!go) r.lap -= this.calm ? 0 : (dt * (1.9 + this.push * 6)) / Math.hypot(LAP.a * Math.sin(r.lap), LAP.b * Math.cos(r.lap));
      else if (left > 0.03) r.lap -= Math.min(left, dt * (1.6 + left * 5));
      const w = go && left <= 0.03 ? 1 : 0;
      const lx = stop.x + Math.cos(r.lap) * LAP.a, lz = stop.z + LAP.z + Math.sin(r.lap) * LAP.b;
      wx = lx + (wx - lx) * w; wz = lz + (wz - lz) * w;
      if (!w) yaw = Math.atan2(LAP.b * Math.cos(r.lap), LAP.a * Math.sin(r.lap));
    } else r.lap = Math.PI / 2;
    const e = r.fresh || this.calm ? 1 : 1 - Math.exp(-dt * 14), ox = r.x, oz = r.z;
    r.x += (wx - r.x) * e; r.z += (wz - r.z) * e;
    const back = this.sv < -0.05 && leg > 0.01, dx = r.x - ox, dz = r.z - oz, gone = r.fresh ? 0 : Math.hypot(dx, dz);
    if (back) yaw += Math.PI;
    let turn = (((yaw - r.yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (r.fresh) { r.yaw = yaw; turn = 0; }
    r.yaw += turn * (1 - Math.exp(-dt * 9));
    r.v += ((dt ? gone / dt : 0) - r.v) * (1 - Math.exp(-dt * 8));
    r.lean += (Math.max(-0.22, Math.min(0.22, turn * 0.5)) - r.lean) * (1 - Math.exp(-dt * 6));
    r.roll += gone / (hero.wheels[0].r * this.big);
    r.fresh = false;
    if (r.y > 0 || r.vy > 0) { r.vy -= 13 * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = 0; r.squash.v += r.vy * 1.6; r.vy = 0; this.ripples.unshift({ x: r.x, z: r.z, age: 0, power: 0.6 }); } }
    r.squash.step(Math.min(dt, 1 / 40));
    const hop = this.calm ? 0 : Math.abs(Math.sin(this.time * (Math.PI / 1.2))) * 0.045, sq = Math.max(0.6, 1 + r.squash.x * 0.4 + hop - 0.02), wheelie = Math.min(0.5, Math.max(0, r.v - 13) * 0.016 * (1 - this.push) + this.push * 0.17);
    // Aftershock's block road stands a little higher, so it drives up onto it.
    const climb = rail.stops[stopAt].through === undefined ? 0 : this.slow((0.15 - leg) / 0.11) * (upright(this.view.w, this.view.h) ? 0.23 : 0.205);
    hero.root.position.set(r.x, 0.05 + r.y + climb, r.z); hero.root.rotation.set(0, r.yaw, 0);
    // Rockets: fire behind, nose up, sparks all over the road.
    this.lit = Math.max(0, this.lit - dt); this.push += ((this.lit > 0 ? 1 : 0) - this.push) * (1 - Math.exp(-dt * (this.lit > 0 ? 9 : 5)));
    const f4 = hero.flames; f4.visible = this.push > 0.04;
    if (f4.visible) {
      f4.children.forEach((f, i) => { const n = this.push * (0.75 + 0.25 * Math.sin(this.time * 47 + i * 2.3) + 0.2 * Math.sin(this.time * 83 + i)); f.scale.set(0.8 + 0.3 * n, Math.max(0.01, n), 0.8 + 0.3 * n); });
      const cs = Math.cos(r.yaw), sn = Math.sin(r.yaw), B = this.big;
      if (this.lit > 0) for (const s of [-1, 1]) this.fire.spray(r.x - cs * 1.05 * B + sn * s * 0.3 * B, 1.75 * B + r.y, r.z + sn * 1.05 * B + cs * s * 0.3 * B, -cs * 3.2, sn * 3.2, this.time, 3);
    }
    // One size for the whole journey: only the body moves on its springs.
    hero.root.scale.setScalar(this.big);
    // It sits back when it pulls away, dips when it slows, and shivers with its engine.
    if (dt > 0 && !this.calm) { const pull = Math.max(-1, Math.min(1, (r.v - r.was) / dt / 26)); r.was = r.v; r.dip.to = pull * 0.075; r.dip.step(Math.min(dt, 1 / 40)); r.steer += (Math.max(-0.5, Math.min(0.5, turn * 1.5)) - r.steer) * (1 - Math.exp(-dt * 7)); }
    const shiver = this.calm ? 0 : Math.sin(this.time * 61) * 0.0022;
    hero.body.rotation.set(r.lean + Math.sin(this.time * 47) * shiver, 0, r.vy * 0.05 + wheelie + r.dip.x); hero.body.position.y = wheelie * 0.8 + shiver + Math.max(-0.07, Math.min(0.05, (sq - 1) * 0.35));
    for (const w of hero.wheels) { w.mesh.rotation.z = -r.roll; if (w.front) w.mesh.rotation.y = hero.real ? r.steer : 0; w.mesh.position.y = w.r - (hero.real ? 0 : 0.01) + (w.front ? wheelie * 1.7 : 0); }
    (hero.beam.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - Math.min(1, this.heaven.keyPower > 4 ? (this.heaven.keyPower - 4) * 1.6 : 0)) * (r.y > 0.05 ? 0.4 : 1);
    // In Aftershock the auto on the moving road takes over.
    // It waits for its twin to be whole, and then stays away until you leave.
    const at4 = rail.stops[stopAt].through !== undefined && leg < 0.012 && stopAt === this.index;
    this.lent = at4 && (this.lent || this.calm || this.bodies.some((o) => o.b.guest && o.whole.x > 0.97));
    hero.root.visible = !this.lent;

    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), z = new THREE.Vector3();
    this.trail.at.forEach((f, k) => {
      if (!f.got && !this.calm && leg > 0.01 && Math.abs(f.x - r.x) < 0.85 && (f.y < 2 || r.y > 0.4 || this.push > 0.3)) { f.got = 1e-3; basket.count++; bus.emit('trail'); r.squash.v += 1.4; }
      if (f.got) f.got = Math.min(1, f.got + dt * 1.6);
      const near = Math.abs(f.x - this.focus.x) < 24 ? 1 : 0, size = near * (f.got ? Math.max(0, 1 - f.got) * (1 + f.got * 2) : 1) * 1.55;
      this.trail.mesh.setMatrixAt(k, m.compose(v.set(f.x + f.got * 0.8, f.y + f.got * 2.2 + (this.calm ? 0 : Math.sin(this.time * 2.4 + k) * 0.07), f.z), q.setFromAxisAngle(z.set(0.2, 1, 0).normalize(), this.time * 1.3 + k + f.got * 9), z.setScalar(size)));
    });
    this.trail.mesh.instanceMatrix.needsUpdate = true;

    if (this.show4 > 0 && !this.calm) {
      const before = Math.floor(this.show4 * 1.7); this.show4 -= dt;
      if (Math.floor(this.show4 * 1.7) !== before) { const k = this.show4 * 91.7, a = Math.sin(k), b = Math.cos(k * 1.7); this.fire.burst(this.at.x + a * 3.4, 6 + b * 0.9, this.at.z - 3 + b * 1.5, this.time, SPECKS[Math.abs(Math.floor(k)) % SPECKS.length]); bus.emit('rocket'); }
    }
  }

  /** A button on the page wants something from the current scene. */
  ask(what: string) { this.built.call?.(what, this.live); }

  /** Rockets over the current stop. */
  /** Light the rockets on the roof for a while. */
  boost(seconds: number) { this.lit = this.calm ? 0 : seconds; this.ride.vy = Math.max(this.ride.vy, 2.2); bus.emit('rocket'); }
  /** Put them out, when somebody takes over the scrolling. */
  unboost() { this.lit = Math.min(this.lit, 0.25); }
  private lit = 0; private push = 0;
  rockets(seconds: number) { this.show4 = Math.max(this.show4, seconds); }

  /** Camera, sky and light. */
  private place(ease: (r: number) => number) {
    const { cam, camera, view, stage, built: b, at, ride: r } = this;
    const stopAt = Math.round(this.s), leg = Math.abs(this.s - stopAt);
    // How much the camera belongs to the road rather than to the stop.
    const away = this.calm ? 0 : this.slow((leg - 0.02) / 0.24), settled = this.index === stopAt;
    const e = cam.fresh || away > 0.98 ? 1 : ease(3.2);
    cam.fresh = false;
    const BASE = 35, half = Math.tan((BASE * Math.PI) / 360);
    const dist = Math.max((b.frame.h * view.h) / stage.h, (b.frame.w * view.h) / stage.w) / (2 * half) + 1.2;
    cam.dist += (dist - cam.dist) * e;
    cam.ox += (view.w / 2 - (stage.x + stage.w / 2) - cam.ox) * e;
    cam.oy += (view.h / 2 - (stage.y + stage.h / 2) - cam.oy) * e;
    cam.pitch += ((b.pitch ?? 0.17) - cam.pitch) * e;
    cam.y += (at.y + (b.frame.y ?? 0) - cam.y) * e;
    const breathe = this.calm ? 0 : Math.sin(this.time * 0.23) * 0.045;
    const yaw = this.calm ? 0 : this.look.x * 0.16 + breathe, pitch = Math.max(0.09, cam.pitch + (this.calm ? 0 : this.look.y * 0.07));
    const stop = this.rail.stops[stopAt], cx = settled ? at.x : stop.x, cz = settled ? at.z : stop.z;
    const P = new THREE.Vector3(cx + Math.sin(yaw) * Math.cos(pitch) * cam.dist, cam.y + Math.sin(pitch) * cam.dist, cz + Math.cos(yaw) * Math.cos(pitch) * cam.dist);
    const look = new THREE.Vector3(cx, cam.y, cz);

    // Behind the auto, a little to one side, looking up the road.
    const portrait = view.w < view.h, ahead = this.rail.at(r.x + 3), l = Math.hypot(1, ahead.m), hx = 1 / l, hz = ahead.m / l, fast = Math.min(1, Math.max(0, Math.abs(this.sv) - 1.5) / 3);
    const chase = new THREE.Vector3(r.x - hx * 6.6 - hz * 1.5, 2.9 + fast * 7, r.z - hz * 6.6 + hx * 1.5 + fast * 5);
    const upRoad = new THREE.Vector3(r.x + hx * 4.2, 1.15 - fast * 0.6, r.z + hz * 4.2);
    P.lerp(chase, away); look.lerp(upRoad, away);
    P.y += Math.sin(away * Math.PI) * 1.4;
    if (this.intro > 0) { const k = this.intro, q = k * k * (3 - 2 * k) * (this.arriving ? 1 : 0); P.x += q * -13; P.y += q * 11; P.z += q * 9; look.y += q * 1.4; }
    if (this.jolt > 0.01 && !this.calm) { const k = this.jolt * 0.09, w = this.time * 47; P.x += Math.sin(w) * k; P.y += Math.sin(w * 1.31 + 1) * k; }
    camera.fov = BASE + (portrait ? 26 : 13) * away + fast * 9 * away + this.push * 9 * away;
    camera.up.set(Math.sin(-r.lean * 0.55 * away) * hz, 1, Math.sin(r.lean * 0.55 * away)).normalize();
    camera.position.copy(P); camera.lookAt(look);
    const free = 1 - away;
    camera.setViewOffset(view.w, view.h, cam.ox * free, cam.oy * free, view.w, view.h);
    camera.updateMatrixWorld();
    // The fields are planted around what the camera looks at.
    this.focus.set(look.x + (look.x - P.x) * 0.12, 0, look.z + (look.z - P.z) * 0.12);
    // On the endless road the fields slide by as fast as the road does.
    const ran = b.travelled?.() ?? this.flown, d = ran - this.flown; this.flown = ran;
    if (d > 0 && d < 2 && b.travelled) this.late = 14;
    // Keep the road clear as the fields slide.
    if (this.late > 0) { this.late--; for (let i = this.sown = (this.sown + 1) % 12; i < this.n; i += 12) if (this.slot[i] < 0) this.room4[i] = this.rail.free(this.wx[i] - this.flow.x, this.wz[i] - this.flow.y) * (0.55 + this.seaKind[i] / 560); }
    if (d > 0 && d < 2 && b.travelled) { this.flow.x += d * Math.cos(0.52); this.flow.y += d * Math.sin(0.52); }
    this.land.flow.value.copy(this.flow);
    this.land.folk.tick(this.focus.x, r, this.time, this.step1, this.calm);
    this.land.tick(this.focus.x, this.focus.z, this.time, !this.calm);

    const c = this.calm ? 1 : ease(2.4), sky = skyAt(this.s / Math.max(1, this.o.scenes.length - 1), this.heaven), u = this.sky.uniforms;
    this.room.dark.lerp(this.roomTo.dark, c); this.room.glow.lerp(this.roomTo.glow, c); this.room.accent.lerp(this.roomTo.accent, c);
    // Each stop tints its own evening a little.
    const tint = 0.42 * free * (stopAt === 0 || stopAt === this.o.scenes.length - 1 ? 0 : 1);
    sky.low.lerp(this.room.glow, tint); sky.mid.lerp(this.room.glow, tint * 0.5);
    for (const k of ['top', 'mid', 'low', 'sunTone'] as const) (u[k].value as THREE.Color).copy(sky[k]).convertLinearToSRGB();
    (u.hill.value as THREE.Color).copy(sky.top).lerp(sky.mid, 0.3).convertLinearToSRGB();
    u.sun.value = sky.sun; u.stars.value = sky.stars; u.moon.value = sky.moon; u.time.value = this.calm ? 0 : this.time;
    (u.back.value as THREE.Matrix4).copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    this.fog.color.copy(sky.low).lerp(sky.mid, 0.3).multiplyScalar(0.55 + 0.3 * Math.min(1, Math.max(0, sky.keyPower - 3.4)));
    this.fog.density = sky.fog * 1.55;
    this.hemi.color.copy(sky.fill); this.hemi.groundColor.copy(sky.ground); this.hemi.intensity = 0.85;
    const lx = cx + (r.x + hx * 3 - cx) * away, lz = cz + (r.z + hz * 3 - cz) * away;
    this.key.color.copy(sky.key); this.key.intensity = sky.keyPower;
    this.key.position.set(lx - 5 + this.look.x * 3, 9 + this.look.y * 2, lz + 10); this.key.target.position.set(lx, 0.8, lz);
    this.rim.position.set(6, 4, -8);
    this.rim.color.copy(this.room.accent);
    this.uAccent.value.copy(this.room.accent);
    this.scene.environmentIntensity = 0.38 + 0.2 * Math.max(0, sky.keyPower - 3.2);
    this.fire.tick(this.time, (this.view.h * this.renderer.getPixelRatio() * (this.polish?.sharp ?? 1)) / (2 * Math.tan((camera.fov * Math.PI) / 360)));
  }

  private glows() {
    const g = this.halos.geometry, P = g.getAttribute('position'), T = g.getAttribute('tone'), W = g.getAttribute('wide');
    const list: Halo[] = this.built.halos ?? [];
    const q = new THREE.Vector3(), c = new THREE.Color();
    // The headlight and the two nearest street lamps glow as well.
    const night = Math.max(0, 1 - Math.max(0, this.heaven.keyPower - 3.4) * 0.9), extra: [number, number, number, number, string, number][] = [];
    const rr = this.ride, nose = this.hero.real ? 1.03 * this.big : 0.95, eyes = this.hero.real ? [-0.29 * this.big, 0.29 * this.big] : [0];
    if (this.hero.root.visible) for (const e of eyes) extra.push([rr.x + Math.cos(rr.yaw) * nose + Math.sin(rr.yaw) * e, 0.77 * this.big + 0.05 + rr.y, rr.z - Math.sin(rr.yaw) * nose + Math.cos(rr.yaw) * e, eyes.length > 1 ? 0.95 : 1.5, '#ffe0a0', (0.5 + 0.35 * night) / Math.sqrt(eyes.length)]);
    const lamps = this.land.lamps.filter((l) => Math.abs(l.x - this.focus.x) < 15).slice(0, 4 - extra.length);
    for (const l of lamps) extra.push([l.x, 2.9, l.z, 2.4, '#ffc878', 0.15 + 0.4 * night]);
    for (let i = 4; i < 8; i++) {
      const h = extra[i - 4];
      if (!h) { W.setX(i, 0); T.setXYZW(i, 0, 0, 0, 0); continue; }
      P.setXYZ(i, h[0], h[1], h[2]); c.set(h[4]).convertLinearToSRGB(); T.setXYZW(i, c.r, c.g, c.b, h[5]); W.setX(i, h[3]);
    }
    for (let i = 0; i < 4; i++) {
      const h = list[i];
      if (!h) { W.setX(i, 0); T.setXYZW(i, 0, 0, 0, 0); continue; }
      this.toWorld(h.x, h.y, h.z, q);
      P.setXYZ(i, q.x, q.y, q.z);
      c.set(h.color).convertLinearToSRGB();
      const since = Math.min(1, Math.max(0, this.time - this.shown()) / 1.2);
      T.setXYZW(i, c.r, c.g, c.b, h.power * since);
      W.setX(i, h.size);
    }
    P.needsUpdate = T.needsUpdate = W.needsUpdate = true;
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    this.haloMat.uniforms.px.value = (this.view.h * this.renderer.getPixelRatio() * (this.polish?.sharp ?? 1)) / (2 * half);
  }
  private since = { i: -1, t: 0 };
  private shown() { if (this.since.i !== this.index) this.since = { i: this.index, t: this.time + 0.5 }; return this.since.t; }

  shadows(on: boolean) { this.key.castShadow = on; }
  /** Fewer pixels when the screen can't keep up, more again when it can. False if there is no such dial here. */
  sharpness(k: number) { if (!this.polish) return false; this.polish.sharp = k; return true; }
  /** Steps that cost no rebuilding: 1 leaves out the glow, 2 also draws the shadows every other frame. */
  relief(level: number) { if (this.polish) this.polish.lean = level > 0; this.half = level > 1; }
  private step1 = 0;
  private half = false; private odd = false;
  render() {
    this.odd = !this.odd;
    this.renderer.shadowMap.autoUpdate = !this.half || this.odd;
    if (this.polish) this.polish.render(this.scene, this.camera, this.calm ? 0 : this.time); else this.renderer.render(this.scene, this.camera);
  }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.polish?.dispose(); dropFinishes(); this.renderer.dispose(); }
}
