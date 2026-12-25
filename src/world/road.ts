import * as THREE from 'three';
import { fit, Group, inBox, rgb, solid, Spring, type Cell, type Piece } from './build';
import { bus } from './events';
import type { Ask, Body, Built, Live } from './objects';
import { autoModel, AUTO } from './models/auto';
import { marigold, nutModel, palmModel } from './models/green';
import { stallModel, stoneModel } from './models/things';
import { dot, marigolds, palm, stall, stone } from './props';

/**
 * Aftershock's scene: an auto-rickshaw on an endless road. The bumps are real
 * bumps for a real (small) suspension model, the phone on the dashboard reads
 * the shaking it causes, and a simplified copy of the app's rules decides what
 * it was. Nothing is scripted: drive too slowly and the app stays unsure.
 */

export type Bump = 'breaker' | 'pothole';
export interface Found { kind: Bump | 'unsure'; why: string; kmh: number }

export interface RoadControls {
  add(kind: Bump): void;
  cruise(kmh: number): void;
  /** Make the auto jump. */
  jump(): void;
  onScore?: (s: { flowers: number; mapped: number }) => void;
  onFound?: (f: Found) => void;
  debug?: (e: unknown) => void;
  onSpeed?: (kmh: number) => void;
  /** Where the newest pin is, in the object's own space (for the floating label). */
  pin?: { kind: Bump; x: number; y: number; z: number; age: number } | null;
}
export const roadControls: RoadControls = { add() {}, cruise() {}, jump() {} };

const UNITS_PER_KMH = 0.1;
const WIDTH = { breaker: 0.75, pothole: 0.62 };
const orange = rgb('#ff9228'), purple = rgb('#b26bff'), calmLine = rgb('#5fd0c4');

/** The app's thresholds: g is up-and-down shaking with gravity taken out. */
export function judge(e: { peak: number; low: number; high: number; kmh: number; slowedBy: number }): Found {
  const kmh = Math.round(e.kmh);
  if (e.kmh <= 25 && e.slowedBy >= 6 && e.high >= 0.15 && e.low <= -0.15)
    return { kind: 'breaker', kmh, why: `Slowed to ${kmh} km/h, then a smooth up and down` };
  if (e.kmh >= 15 && e.peak >= 0.6) return { kind: 'pothole', kmh, why: `A sharp jolt at ${kmh} km/h` };
  if (e.kmh < 15) return { kind: 'unsure', kmh, why: `Only ${kmh} km/h, too slow to tell` };
  return { kind: 'unsure', kmh, why: 'A bump, but no slowing down first' };
}

export function auto(step: number): Piece[] {
  const yellow = '#ffb400', black = '#1c1a1d', glass = '#9fd6e0';
  return solid(step, [-1.4, 0, -0.75], [1.45, 1.95, 0.75], (x, y, z): Cell => {
    const az = Math.abs(z);
    // Wheels: one in front, two behind.
    for (const [wx, wz, id] of [[0.98, 0, 1], [-0.85, 0.56, 2], [-0.85, -0.56, 2]] as const) {
      const r = Math.hypot(x - wx, y - 0.29);
      if (r < 0.3 && Math.abs(z - wz) < 0.11) {
        const spoke = Math.abs(((Math.atan2(y - 0.29, x - wx) / Math.PI) * 2 + 4) % 1 - 0.5) < 0.2;
        return { c: r > 0.17 ? '#141416' : spoke ? '#f0efe9' : '#6b6e75', tag: id };
      }
    }
    // Nose, narrowing towards the front.
    const nose = 0.62 - Math.max(0, x - 0.55) * 0.55;
    if (x > 0.45 && x < 1.3 && y > 0.42 && y < 1.0 - Math.max(0, x - 0.95) * 0.7 && az < nose) {
      if (x > 1.12 && Math.hypot(y - 0.72, z) < 0.13) return { c: '#fff3cf', glow: 2.4 };
      return y < 0.52 ? black : yellow;
    }
    // Floor, sides and back.
    if (x > -1.3 && x <= 0.5 && y > 0.32 && y < 0.46 && az < 0.66) return black;
    if (x > -1.3 && x < -0.28 && y >= 0.46 && y < 0.98 && az > 0.54 && az < 0.7) return y > 0.85 ? '#2f8f4e' : yellow;
    if (x > -1.32 && x < -1.17 && y >= 0.46 && y < 1.62 && az < 0.7)
      return inBox(0, y, z, 0, 1.28, 0, 1, 0.16, 0.34) ? glass : y < 0.98 ? yellow : black;
    // Hood.
    const crown = 1.78 - z * z * 0.2 - Math.max(0, x - 0.35) * 0.22;
    if (x > -1.32 && x < 0.86 && az < 0.72 && y < crown && y > crown - 0.15) return x > 0.62 ? yellow : black;
    if (az > 0.56 && az < 0.7 && y >= 0.95 && y < 1.7 && (Math.abs(x - 0.62) < 0.075 || Math.abs(x + 0.36) < 0.075)) return black;
    // Windscreen.
    if (Math.abs(x - 0.72 + (y - 1) * 0.12) < 0.06 && y > 0.98 && y < 1.6 && az < 0.56) return az > 0.48 || Math.abs(z) < 0.04 ? black : null;
    // The phone on the dashboard, listening.
    if (inBox(x, y, z, 0.56, 1.13, 0.2, 0.07, 0.14, 0.1)) return { c: '#6ff5e2', glow: 2.2, tag: 9 };
    // Seat and driver, in khaki.
    if (inBox(x, y, z, -0.85, 0.66, 0, 0.3, 0.16, 0.5) || inBox(x, y, z, -1.08, 0.95, 0, 0.08, 0.26, 0.5)) return '#8d2f33';
    if (inBox(x, y, z, 0.02, 0.62, 0, 0.18, 0.14, 0.24)) return '#4a3b2a';
    if (inBox(x, y, z, 0.02, 1.0, 0, 0.12, 0.26, 0.2)) return '#c2a46a';
    if (inBox(x, y, z, 0.3, 1.0, 0, 0.24, 0.05, 0.26) && az > 0.14) return '#c2a46a';
    if (Math.hypot(x - 0.04, y - 1.42, z) < 0.17) return y > 1.46 ? '#17110d' : '#8a5636';
    return null;
  });
}

export function* road({ budget, portrait }: Ask): Generator<void, Built> {
  const step = portrait ? 0.32 : 0.29;
  const cols = portrait ? 40 : 50, rows = 11;
  const len = cols * step, x0 = -len / 2;
  const pieces: Piece[] = [];
  const add = (p: Partial<Piece>) => pieces.push({ x: 0, y: 0, z: 0, r: 1, g: 1, b: 1, glow: 0, size: step * 0.94, shade: 1, ...p });

  // Road surface.
  const base: [number, number, number][] = [];
  for (let i = 0; i < cols; i++)
    for (let k = 0; k < rows; k++) {
      const edge = k === 0 || k === rows - 1, mid = k === (rows - 1) / 2;
      const grain = 0.8 + ((i * 7919 + k * 104729) % 97) / 240;
      const c = edge ? rgb(Math.floor(i / 2) % 2 ? '#f3ead8' : '#1b1719') : mid && i % 10 < 5 ? rgb('#f3ead8')
        : rgb('#3d3b47').map((v) => v * grain) as [number, number, number];
      base.push(c);
      add({ x: x0 + (i + 0.5) * step, z: (k - (rows - 1) / 2) * step, y: edge ? 0.1 : 0, r: c[0], g: c[1], b: c[2] });
    }
  const nRoad = pieces.length;

  // The shaking, drawn as a line of pieces above the road.
  const nLine = portrait ? 44 : 60, lineStep = (len * 0.72) / nLine;
  for (let i = 0; i < nLine; i++) add({ x: x0 + len * 0.14 + i * lineStep, y: 3, z: -rows * step * 0.5 - 0.5, size: 0.1, glow: 0.8, r: calmLine[0], g: calmLine[1], b: calmLine[2] });
  const nPins = 4, perPin = 15, pinFrom = pieces.length;
  for (let i = 0; i < nPins * perPin; i++) add({ x: 0.5, y: 1.1, z: 0.2, size: 0 });

  // What goes past: coconut trees, a tea stall, a milestone, and marigolds in the air.
  const groups: Group[] = [];
  const group = (x: number, z: number) => groups.push(new Group(x, 0, z)) - 1;
  const far = -rows * step * 0.5 - 1.5, P = len + 4;
  const passing: { g: number; off: number; from: number; to: number; tip?: Spring; nuts?: { j: number; p: Piece; y: number; vy: number; down: number }[] }[] = [];
  const bodies: Body[] = [];
  const pass = (off: number, make: (g: number) => Piece[], real: THREE.Object3D, tip = false) => {
    const g = group(0, far), from = pieces.length;
    pieces.push(...make(g));
    const model = new THREE.Group(); model.add(real); bodies.push({ model, of: [[from, pieces.length]], group: g });
    passing.push({ g, off: off * P, from, to: pieces.length, tip: tip ? new Spring(30, 1.8) : undefined });
    return passing[passing.length - 1];
  };
  const stand = (o: THREE.Object3D, z: number) => { o.position.z = z; return o; };
  const coconut = (off: number, h: number, lean: number) => {
    let nuts: Piece[] = [];
    const p = pass(off, (g) => { const t = palm({ x: 0, z: far, h, lean, fine: false, group: g, turn: off * 5 }); nuts = t.nuts; return t.tree; }, stand(palmModel({ h, lean, turn: off * 5, fine: !portrait }), far), true);
    p.nuts = nuts.map((q, i) => { const j = pieces.push(q) - 1; bodies.push({ model: nutModel(i % 2 === 1), of: [[j, j + 1]], follow: j }); return { j, p: q, y: 0, vy: 0, down: 0 }; });
  };
  yield;
  coconut(0.05, 3.3, 0.5);
  yield;
  pass(0.33, (g) => stall(0, far + 0.1, portrait ? 0.17 : 0.15, g), stand(stallModel(), far + 0.1));
  yield;
  coconut(0.6, 3.9, -0.5);
  yield;
  pass(0.82, (g) => stone(0, far + 0.9, 0.14, g), stand(stoneModel(), far + 0.9));
  const flowerFrom = pieces.length, bunches = 3, perBunch = 4;
  const flowers = Array.from({ length: bunches }, (_, q) => ({ at: 9 + q * 7.5, got: 0 }));
  for (let i = 0; i < bunches * perBunch; i++) add({ ...dot({ x: 9, y: 2.5, z: 0 }, marigolds[i % 3]), size: 0.24, glow: 0.5 });
  {
    const model = new THREE.Group(), mesh = new THREE.InstancedMesh(marigold(true), new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true, emissive: '#ff5a00', emissiveIntensity: 0.12 }), bunches * perBunch);
    const m = new THREE.Matrix4(), e = new THREE.Euler(), qt = new THREE.Quaternion(), v = new THREE.Vector3(), z = new THREE.Vector3();
    for (let i = 0; i < bunches * perBunch; i++) mesh.setColorAt(i, new THREE.Color(marigolds[i % 3]));
    mesh.castShadow = true; mesh.frustumCulled = false; model.add(mesh);
    bodies.push({ model, of: [[flowerFrom, pieces.length]], sync(local, size) {
      for (let i = 0; i < bunches * perBunch; i++) { const k = (flowerFrom + i) * 3; mesh.setMatrixAt(i, m.compose(v.set(local[k], local[k + 1], local[k + 2]), qt.setFromEuler(e.set(0.4, travelled * 0.7 + i, 0.3)), z.setScalar(Math.max(0.001, size(flowerFrom + i) * 1.35)))); }
      mesh.instanceMatrix.needsUpdate = true;
    } });
  }
  yield;
  const autoFrom = pieces.length;
  const body = fit(Math.min(budget - autoFrom, 1100), portrait ? 0.125 : 0.112, auto);
  pieces.push(...body);
  yield;
  const ag = groups.push(new Group(0, 0.3, 0)) - 1, made = autoModel();
  { const model = new THREE.Group(), sized = new THREE.Group(); sized.add(made.body, ...made.wheels.map((w) => w.mesh)); sized.scale.setScalar(made.real ? AUTO : 0.75); model.add(sized); bodies.push({ model, of: [[autoFrom, pieces.length]], group: ag, guest: true }); }
  const air = { y: 0, vy: 0, squash: new Spring(280, 11) };
  const score = { flowers: 0, mapped: 0 };

  // --- the ride ---------------------------------------------------------
  let travelled = 0, kmh = 30, cruise = 32, clock = 0, nextRandom = 1.6, wasFast = 32, calmRun = 0, lastTold = -1;
  const bumps: { at: number; kind: Bump; z: number }[] = [];
  const pins: { at: number; kind: Bump; born: number }[] = [];
  const wheel = { f: 0, vf: 0, r: 0, vr: 0 };
  const line: { g: number; c: [number, number, number] }[] = Array.from({ length: nLine }, () => ({ g: 0, c: calmLine }));
  let landed = false, rest = 0, lineClock = 0, event: { peak: number; low: number; high: number; kmh: number; quiet: number; at: number } | null = null;
  const wrapped = new Int32Array(nRoad);
  const carX = portrait ? 0.4 : 0.7, ahead = len / 2 + 0.4;

  const height = (s: number, z: number) => {
    let h = 0;
    for (const b of bumps) {
      const d = (s - b.at) / WIDTH[b.kind];
      if (d <= -1 || d >= 1) continue;
      const k = 0.5 + 0.5 * Math.cos(d * Math.PI);
      if (b.kind === 'breaker') h += 0.36 * k;
      else h -= 0.42 * Math.min(1, k * 1.7) * Math.max(0, Math.min(1, (1.15 - Math.abs(z - b.z)) * 2.4));
    }
    return h;
  };
  roadControls.add = (kind) => {
    const at = travelled + Math.min(portrait ? 4.3 : 5.2, ahead - 1);
    if (bumps.some((b) => b.kind === kind && Math.abs(b.at - at) < 1.2)) return;
    // What the visitor asks for wins over whatever the road had planned there.
    for (let i = bumps.length - 1; i >= 0; i--) if (Math.abs(bumps[i].at - at) < 4.2 && bumps[i].at - travelled > carX + 1.4) bumps.splice(i, 1);
    bumps.push({ at, kind, z: 0 });
    nextRandom = clock + 9;
    calmRun = 7;
  };
  roadControls.cruise = (v) => { cruise = v; calmRun = Math.max(calmRun, 3); };
  roadControls.jump = () => {
    if (air.y > 0) return;
    air.vy = 5.4; air.squash.v += 5; calmRun = Math.max(calmRun, 3);
    bus.emit('jump');
  };
  roadControls.pin = null;

  const ride = (dt: number, time: number) => {
    // The driver sees a breaker and slows down, like anyone would.
    const front = travelled + carX + 0.98;
    const slow = bumps.some((b) => b.kind === 'breaker' && b.at - front < 3.4 && b.at - front > -2.6);
    const want = slow ? Math.min(cruise, 15.5) : cruise;
    kmh += Math.max(-60 * dt, Math.min(9 * dt, want - kmh));
    wasFast = Math.max(kmh, wasFast - 2.2 * dt);
    travelled += kmh * UNITS_PER_KMH * dt;

    // Two springs: front wheel, rear axle.
    if (air.y > 0 || air.vy > 0) {
      air.vy -= 12 * dt; air.y += air.vy * dt;
      if (air.y <= 0) { air.y = 0; air.squash.v += air.vy * 1.4; air.vy = 0; landed = true; rest = Math.max(rest, 0.5); event = null; }
    }
    const up = air.y > 0.12 ? 0 : 1;
    if (!up) { rest = Math.max(rest, 0.12); event = null; }
    const hf = height(travelled + carX + 0.98, 0) * up, hr = height(travelled + carX - 0.85, 0) * up;
    const k = 95, c = 6.5;
    const af = k * (hf - wheel.f) - c * wheel.vf, ar = k * (hr - wheel.r) - c * wheel.vr;
    wheel.vf += af * dt; wheel.f += wheel.vf * dt;
    wheel.vr += ar * dt; wheel.r += wheel.vr * dt;
    const g = (af * 0.68 + ar * 0.32) / 17 + (Math.sin(time * 31) + Math.sin(time * 47.3)) * 0.0009 * kmh;

    lineClock += dt;
    if (lineClock > 0.045) {
      lineClock = 0;
      line.shift();
      line.push({ g, c: Math.abs(g) > 0.6 ? purple : Math.abs(g) > 0.13 ? orange : calmLine });
    }
    // Listen until the rules are sure, or until both axles are over it.
    rest -= dt;
    if (rest > 0) return;
    if (Math.abs(g) > 0.13) event ??= { peak: 0, low: 0, high: 0, kmh, quiet: 0, at: front };
    if (!event) return;
    event.peak = Math.max(event.peak, Math.abs(g));
    event.low = Math.min(event.low, g);
    event.high = Math.max(event.high, g);
    event.quiet = Math.abs(g) > 0.1 ? 0 : event.quiet + dt;
    const axles = 1.83 / Math.max(0.6, kmh * UNITS_PER_KMH);
    const found = judge({ ...event, slowedBy: wasFast - event.kmh });
    if (found.kind === 'unsure' && event.quiet < axles + 0.35) return;
    const at = event.at;
    const near = bumps.find((b) => Math.abs(b.at - at) < 1.8);
    if (found.kind !== 'unsure') pins.push({ at: near?.at ?? at, kind: found.kind, born: time });
    if (pins.length > nPins) pins.shift();
    if (found.kind !== 'unsure') { score.mapped++; bus.emit(found.kind); roadControls.onScore?.(score); }
    roadControls.onFound?.(found);
    roadControls.debug?.(event);
    event = null;
    rest = found.kind === 'unsure' ? 0.3 : axles + 1.2;
  };

  const tick = (live: Live) => {
    const { dt } = live;
    const moving = !live.calm || calmRun > 0;
    if (moving) {
      calmRun -= dt;
      clock += dt;
      for (let left = dt; left > 1e-5; left -= 1 / 120) ride(Math.min(left, 1 / 120), clock);
      if (!live.calm && clock > nextRandom) {
        const at = travelled + ahead + 1;
        if (!bumps.some((b) => Math.abs(b.at - at) < 3)) bumps.push({ at, kind: Math.random() < 0.5 ? 'breaker' : 'pothole', z: 0 });
        nextRandom = clock + 4.5 + Math.random() * 3;
      }
      while (bumps.length && bumps[0].at < travelled - len / 2 - 2) bumps.shift();
      bumps.sort((a, b) => a.at - b.at);
    }
    if (Math.round(kmh) !== lastTold) roadControls.onSpeed?.((lastTold = Math.round(kmh)));

    // Road pieces ride backwards; at the tail they drop off, at the front they rise.
    for (let j = 0; j < nRoad; j++) {
      const p = pieces[j];
      const turn = Math.floor((p.x - x0 - travelled) / len);
      const x = p.x - travelled - turn * len;
      const s = x + travelled;
      const tail = Math.max(0, 1 - (x - x0) / 1.7), nose = Math.max(0, 1 - (x0 + len - x) / 1.7);
      const scatter = 0.6 + ((j * 7919) % 101) / 101;
      const h = height(s, p.z);
      live.place(j, x, p.y + h - (tail * tail * 2.4 + nose * nose * 2.1) * scatter, p.z * (1 + (tail * tail + nose * nose) * 0.35 * scatter));
      live.size(j, step * 0.94 * (1 - 0.75 * Math.max(tail, nose) ** 2));
      if (wrapped[j] !== turn) { wrapped[j] = turn; live.jump(j); }
      const on = h > 0.05 ? (Math.floor((p.z + 9) / (step * 2)) % 2 ? rgb('#ffcf33') : rgb('#f6f0e2')) : h < -0.06 ? rgb('#171013') : base[j];
      live.color(j, on);
    }
    if (landed) { landed = false; live.thump(carX, 0, 1); }
    for (const o of passing) {
      const x = ((((o.off - travelled) % P) + P) % P) - P / 2, g = groups[o.g];
      if (x > g.x + 1) for (let j = o.from; j < o.to; j++) live.jump(j);
      const back = x > g.x + 1;
      g.x = x;
      // Grow in at one end of the road, sink at the other.
      const edge = Math.max(0, Math.min(1, (P / 2 - Math.abs(x)) / 1.6));
      o.tip?.step(dt);
      g.y = (edge - 1) * 2.5;
      g.set(0, (o.tip ? o.tip.x * 0.16 : 0) + kmh * 0.0009, live.calm ? 0 : Math.sin(live.time * 0.9 + o.off) * 0.02, edge * edge * (3 - 2 * edge) + 0.001);
      for (const n of o.nuts ?? []) {
        const [nx, ny, nz] = g.at(n.p.x, n.p.y, n.p.z);
        if (n.down > 0) {
          n.down -= dt; n.vy -= 11 * dt; n.y += n.vy * dt;
          if (n.y < 0.15 && n.vy < 0) { n.y = 0.15; if (n.vy < -3) { live.thump(nx, nz + 0.7, 0.8); bus.emit('land'); } n.vy = n.vy < -1 ? -n.vy * 0.4 : 0; }
          live.place(n.j, nx, n.y, nz + 0.7);
        } else { n.y = ny; live.place(n.j, nx, ny, nz); }
        live.size(n.j, 0.28 * edge);
        if (back) live.jump(n.j);
      }
    }
    flowers.forEach((f, q) => {
      if (f.at < travelled - len / 2) { f.at += Math.ceil((travelled + ahead + 2 - f.at) / (bunches * 7.5)) * bunches * 7.5; f.got = 0; }
      const x = f.at - travelled, near = Math.min(1, Math.max(0, (len / 2 - Math.abs(x)) / 1.5));
      if (!f.got && air.y > 0.3 && Math.abs(x - carX) < 1.25) { f.got = 0.001; score.flowers += perBunch; bus.emit('flower'); roadControls.onScore?.(score); }
      if (f.got) f.got += dt;
      for (let i = 0; i < perBunch; i++) {
        const j = flowerFrom + q * perBunch + i, s = i / (perBunch - 1) - 0.5, a = f.got * 9 + i * 1.57;
        if (f.got) live.place(j, x + Math.cos(a) * (0.5 + f.got * 1.6), 2.9 + f.got * 2.4, Math.sin(a) * (0.5 + f.got * 1.6));
        else live.place(j, x + s * 1.5, 2.62 - s * s * 1.4 + (live.calm ? 0 : Math.sin(live.time * 3 + i) * 0.06), 0);
        live.size(j, 0.24 * near * Math.max(0, 1 - f.got * 1.3));
        if (near === 0) live.jump(j);
      }
    });
    for (let i = 0; i < nLine; i++) {
      const j = nRoad + i, q = line[i], p = pieces[j];
      live.place(j, p.x, (portrait ? 2.35 : 2.6) + Math.max(-0.95, Math.min(1.1, q.g * 0.85)), p.z);
      live.color(j, q.c);
      live.glow(j, 0.45 + Math.min(0.5, Math.abs(q.g)));
      live.size(j, (0.085 + Math.min(0.09, Math.abs(q.g) * 0.09)) * Math.min(1, (i + 2) / 12));
    }
    roadControls.pin = null;
    for (let q = 0; q < nPins; q++) {
      const pin = pins[q], from = pinFrom + q * perPin;
      const x = pin ? pin.at - travelled : 0;
      const show = pin && x > x0 + 0.6;
      const c = pin?.kind === 'pothole' ? purple : orange;
      const zz = rows * step * 0.5 + 0.12;
      for (let i = 0; i < perPin; i++) {
        const j = from + i;
        if (!show) { live.size(j, 0); live.place(j, carX + 0.9, 1.15 + wheel.f, 0.2); continue; }
        // A stem and a diamond on top.
        if (i < 5) live.place(j, x, 0.2 + i * 0.2, zz);
        else {
          const m = i - 5, a = (m / 8) * Math.PI * 2;
          if (m < 8) live.place(j, x + Math.cos(a) * 0.23, 1.45 + Math.sin(a) * 0.23, zz);
          else live.place(j, x, 1.45 + (m - 8.5) * 0.17, zz);
        }
        live.size(j, i < 5 ? 0.09 : 0.17);
        live.color(j, c);
        live.glow(j, i < 5 ? 0.25 : 0.55);
      }
      if (show && (!roadControls.pin || clock - pin.born < roadControls.pin.age))
        roadControls.pin = { kind: pin.kind, x, y: 1.9, z: zz, age: clock - pin.born };
    }
    // The auto rides on its springs.
    const mid = (wheel.f + wheel.r) / 2, pitch = Math.atan2(wheel.f - wheel.r, 1.83);
    const roll = travelled / 0.3;
    const buzz = moving ? Math.sin(clock * 38) * 0.008 : 0;
    const top = step / 2 + air.y, onRoad = air.y > 0.12 ? 0 : 1;
    air.squash.step(dt);
    const sq = Math.max(0.95, Math.min(1.04, 1 + air.squash.x * 0.08)), sl = 1 / Math.sqrt(sq), nose0 = air.vy * 0.05;
    const Cp = Math.cos(pitch + nose0), Sp = Math.sin(pitch + nose0);
    const car = groups[ag];
    car.x = carX; car.y = top + mid + buzz; car.set(0, pitch + nose0, 0, sl, sq, sl);
    for (const w of made.wheels) {
      const ground = height(travelled + (w.front ? carX + 0.98 : carX - 0.85), 0) * onRoad;
      w.mesh.rotation.z = -travelled / w.r;
      // Wheels stay on the road while the body rides on its springs.
      w.mesh.position.y = w.r - (made.real ? 0 : 0.01) + (onRoad ? Math.max(-0.2, Math.min(0.2, ground - mid - (w.front ? 0.98 : -0.85) * Math.sin(pitch + nose0))) : -0.08);
    }
    for (let i = 0; i < body.length; i++) {
      const p = body[i], j = autoFrom + i;
      let { x, y } = p;
      if (p.tag === 1 || p.tag === 2) {
        const wx = p.tag === 1 ? 0.98 : -0.85, dx = x - wx, dy = y - 0.29, cr = Math.cos(-roll), sr = Math.sin(-roll);
        x = wx + dx * cr - dy * sr;
        y = 0.29 + dx * sr + dy * cr;
        const ground = p.tag === 1 ? (height(travelled + carX + 0.98, 0)) * onRoad : height(travelled + carX - 0.85, 0) * onRoad;
        const lift = (p.tag === 1 ? 0.98 : -0.85) * Sp * (1 - onRoad);
        live.place(j, carX + x, top + y + ground + lift, p.z);
        continue;
      }
      {
        const X = x * sl, Y = (y - 0.3) * sq;
        live.place(j, carX + X * Cp - Y * Sp, top + 0.3 + X * Sp + Y * Cp + mid + buzz, p.z * sl);
      }
      if (p.tag === 9) live.glow(j, event ? 4 : 2);
    }
    const hl = live.halo(0);
    hl.y = 0.9 + wheel.f + air.y;
    const ph = live.halo(1);
    ph.y = 1.3 + mid + air.y;
    ph.power = event ? 0.9 : 0.35;
  };

  return {
    pieces, groups, bodies, frame: portrait ? { w: 5.4, h: 5.9, y: 1.05 } : { w: 8.8, h: 6, y: 1.05 }, floor: -1.9,
    yaw: -0.52, sway: 0, foot: -0.02, still: true, pitch: portrait ? 0.27 : 0.23,
    halos: [
      { x: carX + 1.4, y: 0.9, z: 0, size: 2.4, color: '#ffe0a0', power: 0.75 },
      { x: carX + 0.56, y: 1.3, z: 0.2, size: 1.3, color: '#6ff5e2', power: 0.35 },
    ],
    tick, travelled: () => travelled,
    hit(j) {
      if (j >= autoFrom || (j >= flowerFrom)) { roadControls.jump(); return 'solid'; }
      const o = passing.find((q) => (j >= q.from && j < q.to) || q.nuts?.some((n) => n.j === j));
      if (o?.nuts && o.tip) {
        o.tip.v += 1.4;
        const n = o.nuts.find((c) => c.down <= 0);
        if (n) { n.down = 5; n.vy = 0.5; bus.emit('coconut'); }
        return 'solid';
      }
      return undefined;
    },
    call(name) { if (name === 'honk') air.squash.v += 5; },
  };
}
