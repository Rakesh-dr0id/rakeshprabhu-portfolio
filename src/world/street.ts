import * as THREE from 'three';
import { bitmap, Group, rgb, Spring, type Piece } from './build';
import { bus } from './events';
import type { Ask, Body, Built, Live } from './objects';
import { marigold, nutModel, palmModel } from './models/green';
import { davaraModel, kiteModel, kolamModel, letterModel, tumblerModel, yardModel } from './models/things';
import { dot, kite, marigolds, palm } from './props';
import { loopPoints } from '@/play/kolam';

/**
 * The opening: a small street in Tamil Nadu at dusk that nods to one shared
 * beat. A name standing in the yard, two coconut trees, an auto doing rounds,
 * a kolam being drawn and one tumbler of filter coffee. Everything answers a tap.
 */

/** Seconds per beat. The buttons on the page keep the same time (see --beat). */
export const BEAT = 0.6;

/** Which loops of the kolam are lit: one for each thing the visitor has found. */
export const kolamLit: { count: number } = { count: 0 };

/** Marigolds picked up on the way here. They fill the garland at the last stop. */
export const basket = { count: 0, total: 1, /** What winning at a stop is worth. */ prize: 5 };

/** The auto's round of the yard, for whoever drives it. */
export const LAP = { a: 4.4, b: 3.2, z: 0.25 };

const FACES: [string, string][] = [['#ff9500', '#a33208'], ['#f2145a', '#6f1243'], ['#fff3dc', '#0d8a86'], ['#0fb0e6', '#17427e'], ['#ff4a08', '#7c1f3a']];

let puff: THREE.Texture | null = null;
function soft() {
  if (puff) return puff;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,244,230,1)'); g.addColorStop(0.4, 'rgba(255,240,226,.45)'); g.addColorStop(1, 'rgba(255,240,226,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return (puff = new THREE.CanvasTexture(cv));
}

export function* street({ letters: word, portrait, finale }: Ask): Generator<void, Built> {
  const pieces: Piece[] = [], groups: Group[] = [];
  const group = (x = 0, y = 0, z = 0) => groups.push(new Group(x, y, z)) - 1;
  const what: string[] = [];
  const bodies: Body[] = [];
  const push = (list: Piece[], name: string) => { const from = pieces.length; for (const p of list) { pieces.push(p); what.push(name); } return from; };

  // --- the name ---------------------------------------------------------
  const rows = portrait ? 11 : 14, depth = 3, wide = portrait ? 6.1 : 6.5;
  const maps = [...word].map((ch) => bitmap(ch, rows));
  const cols = maps.reduce((a, m) => a + m[0].length + 1, -1), step = wide / cols;
  let left = -wide / 2;
  const cast = (map: boolean[][], q: number) => {
    const w = map[0].length * step, h = map.length, g = group(left + w / 2, 0, 0), [face, side] = FACES[q % FACES.length];
    const list: Piece[] = [];
    map.forEach((line, r) => line.forEach((on, c) => {
      if (!on) return;
      for (let k = 0; k < depth; k++) list.push(dot({
        x: left + (c + 0.5) * step, y: (h - r - 0.5) * step, z: (1 - k) * step, size: step * 0.95, group: g,
        shade: k ? 0.85 : 1, glow: k ? 0.08 : 0.26,
      }, k === 0 ? face : side));
    }));
    const model = new THREE.Group(), solid = letterModel(word[q], h * step, w + step * 0.12, depth * step * 1.02, face, side);
    solid.position.x = left + w / 2; model.add(solid);
    left += w + step;
    const from = push(list, `letter${q}`);
    bodies.push({ model, of: [[from, pieces.length]], group: g });
    return { g, hop: new Spring(150, 7), tip: new Spring(120, 5), squash: new Spring(260, 9), y: 0, vy: 0, home: groups[g].px };
  };
  const glyphs: ReturnType<typeof cast>[] = [];
  for (const [q, map] of maps.entries()) { glyphs.push(cast(map, q)); yield; }
  yield;
  const tall = Math.max(...pieces.map((p) => p.y));

  // --- coconut trees ------------------------------------------------------
  const treeX = portrait ? 2.75 : 3.45;
  const trees = [
    { x: -treeX, z: -1.25, h: portrait ? 3.7 : 3.9, lean: 0.35, turn: 0.2 },
    { x: treeX, z: -1.5, h: portrait ? 4.3 : 4.5, lean: -0.55, turn: 0.75 },
  ].map((o, q) => {
    const g = group(o.x, 0, o.z), { tree, nuts } = palm({ ...o, group: g, fine: !portrait });
    const at = push(tree, `tree${q}`), model = new THREE.Group(), grown = palmModel({ h: o.h, lean: o.lean, turn: o.turn, fine: !portrait });
    grown.position.set(o.x, 0, o.z); model.add(grown);
    bodies.push({ model, of: [[at, pieces.length]], group: g });
    const from = push(nuts, `nut${q}`);
    nuts.forEach((_, i) => bodies.push({ model: nutModel(i % 2 === 1), of: [[from + i, from + i + 1]], follow: from + i }));
    return { ...o, g, tip: new Spring(26, 1.6), nuts: nuts.map((p, i) => ({ j: from + i, p, x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, state: 'up' as 'up' | 'down', since: 0 })) };
  });

  yield;
  // --- marigolds and bulbs strung between them -----------------------------
  const chase = new Float32Array(60).fill(1);
  const nString = portrait ? 34 : 46, stringFrom = pieces.length;
  const flowers = Array.from({ length: nString }, (_, i) => i).filter((i) => i % 4 !== 2);
  /** How many flowers hang there: all of them at home, only what you brought at the end. */
  const fill = () => (finale ? Math.round((basket.count / basket.total) * flowers.length) : flowers.length);
  push(Array.from({ length: nString }, (_, i) => dot({ x: 0, y: 3, z: -1, size: i % 4 === 2 ? 0.17 : 0.2, glow: 0.4 }, i % 4 === 2 ? '#fff0b8' : marigolds[i % 3])), 'garland');

  {
    const model = new THREE.Group(), mesh = new THREE.InstancedMesh(marigold(), new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true }), flowers.length * 2);
    const m = new THREE.Matrix4(), e = new THREE.Euler(), qt = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    flowers.forEach((i, k) => { for (const d of [0, 1]) mesh.setColorAt(k * 2 + d, new THREE.Color(marigolds[(i + d) % 3])); });
    mesh.castShadow = true; mesh.frustumCulled = false;
    model.add(mesh);
    // Bulbs between the flowers, each on its own beat.
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ fog: false }), nString - flowers.length);
    lamps.frustumCulled = false; model.add(lamps);
    const glow = new THREE.Color(), bulbs = Array.from({ length: nString }, (_, i) => i).filter((i) => i % 4 === 2);
    bodies.push({
      model, of: [[stringFrom, pieces.length]],
      sync(local) {
        const full = fill();
        flowers.forEach((i, k) => {
          one.setScalar(k < full ? 1 : 0.0001);
          const j = (stringFrom + i) * 3, n = (stringFrom + Math.min(nString - 1, i + 1)) * 3;
          for (const d of [0, 1]) { // two flowers per place, so the string looks full
            v.set(local[j] + (local[n] - local[j]) * d * 0.5, local[j + 1] + (local[n + 1] - local[j + 1]) * d * 0.5, local[j + 2] + (local[n + 2] - local[j + 2]) * d * 0.5);
            mesh.setMatrixAt(k * 2 + d, m.compose(v, qt.setFromEuler(e.set(i + d, i * 1.7, d)), one));
          }
        });
        bulbs.forEach((i, k) => { const j = (stringFrom + i) * 3; lamps.setMatrixAt(k, m.makeTranslation(local[j], local[j + 1], local[j + 2])); lamps.setColorAt(k, glow.set('#ffd98a').multiplyScalar(0.5 + chase[i])); });
        mesh.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
        if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;
      },
    });
  }

  yield;
  // --- the kolam -----------------------------------------------------------
  const unit = portrait ? 0.46 : 0.5, kolamZ = 1.72;
  const flour = new THREE.Color('#fdf6e8'), lit = new THREE.Color('#ffa51f');
  const kolam = kolamModel(unit, kolamZ);
  const A = (LAP.a = portrait ? 3.5 : 4.4), B = LAP.b, Z = LAP.z, lane = 1.05;
  {
    const model = yardModel(A + 1.05, B + 1.05, { a: A, b: B, w: lane });
    model.position.z = Z;
    const ground = new THREE.Group(); ground.add(model, kolam.group);
    bodies.push({ model: ground, of: [] });
  }

  yield;
  // --- filter coffee: a tumbler, a davara, and a very long pour --------------
  const cx = portrait ? 2.2 : 2.95, cz = 1.6, cs = 0.84, tumbler = group(cx, 0.35 * cs, cz), steel = ['#dfe8ee', '#b9c7d2', '#f7fbff'];
  const cup: Piece[] = [];
  for (let r = 0; r < 5; r++) for (let a = 0; a < 11; a++) {
    const q = ((a + r * 0.5) / 11) * Math.PI * 2, rad = 0.27 + (r === 4 ? 0.05 : r * 0.008);
    cup.push(dot({ x: cx + Math.cos(q) * rad * cs, y: (0.3 + r * 0.15) * cs, z: cz + Math.sin(q) * rad * cs, size: 0.165 * cs, glow: 0.12, group: tumbler }, steel[(a + r) % 3]));
  }
  for (let a = 0; a < 5; a++) cup.push(dot({ x: cx + Math.cos(a * 1.256) * 0.12 * cs, y: 0.86 * cs, z: cz + Math.sin(a * 1.256) * 0.12 * cs, size: 0.16 * cs, glow: 0.15, group: tumbler }, a % 2 ? '#c98a55' : '#e9c39a'));
  {
    const from = push(cup, 'coffee'), model = new THREE.Group(), t = tumblerModel();
    t.scale.setScalar(cs * 1.12); t.position.set(cx, 0.2 * cs, cz); model.add(t);
    bodies.push({ model, of: [[from, pieces.length]], group: tumbler });
  }
  const bowl: Piece[] = [];
  for (let r = 0; r < 2; r++) for (let a = 0; a < 16; a++) {
    const q = ((a + r * 0.5) / 16) * Math.PI * 2, rad = 0.46 + r * 0.05;
    bowl.push(dot({ x: cx + Math.cos(q) * rad * cs, y: (0.02 + r * 0.15) * cs, z: cz + Math.sin(q) * rad * cs, size: 0.17 * cs }, steel[(a + r) % 3]));
  }
  {
    const from = push(bowl, 'coffee'), model = new THREE.Group(), t = davaraModel();
    t.scale.setScalar(cs * 1.12); t.position.set(cx, 0, cz); model.add(t);
    bodies.push({ model, of: [[from, pieces.length]] });
  }
  // The pour is one stretched ribbon; the steam is soft.
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.05, 1, 10, 1).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#9a5a2c', roughness: 0.25 }));
  stream.visible = false; stream.castShadow = true;
  const puffs = Array.from({ length: 5 }, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), transparent: true, depthWrite: false, opacity: 0, fog: false })));
  { const model = new THREE.Group(); model.add(stream, ...puffs); bodies.push({ model, of: [] }); }

  yield;
  // --- a kite --------------------------------------------------------------
  const kg = group(), kiteFrom = push(kite(kg), 'kite'), tailFrom = kiteFrom + pieces.slice(kiteFrom).findIndex((p) => p.tag === 100);
  {
    const model = new THREE.Group(); model.add(kiteModel());
    bodies.push({ model, of: [[kiteFrom, tailFrom]], group: kg });
  }
  const fly = { x: 0, y: 5, z: -0.5, caught: 9 };
  const tail = Array.from({ length: 6 }, () => ({ x: 0, y: 5, z: 0 }));

  const letter = (q: number, live: Live) => {
    const l = glyphs[q];
    if (l.y === 0) l.vy = 5.2;
    l.tip.v += (q % 2 ? 1 : -1) * 7; l.squash.v += 6;
    for (const d of [-1, 1]) { const n = glyphs[q + d]; if (n) { n.tip.v += d * 3.4; if (n.y === 0) n.vy = 2.2; } }
    live.thump(l.home, 0, 0.8);
    bus.emit('letter');
  };
  const drop = (q: number, live: Live) => {
    const t = trees[q];
    t.tip.v += (q ? 1 : -1) * 1.1;
    const n = t.nuts.find((c) => c.state === 'up');
    if (!n) return;
    n.state = 'down'; n.since = 0; n.vy = 0.6; n.vx = (q ? -1 : 1) * (0.5 + ((n.j * 37) % 10) / 14); n.vz = 1.3 + ((n.j * 53) % 10) / 9;
    live.size(n.j, 0.3);
    bus.emit('coconut');
  };
  let pour = 9;
  let began = -1;

  const tick = (live: Live) => {
    const { time, dt, calm } = live, full = fill();
    if (began < 0) began = time;
    const on = calm ? 0 : 1, beat = time / BEAT, down = Math.abs(Math.sin(beat * Math.PI / 2));

    glyphs.forEach((l, q) => {
      const g = groups[l.g];
      // A nod on every other beat, passed along the word.
      const nod = on * Math.abs(Math.sin((beat / 2 - q * 0.13) * Math.PI));
      if (l.y > 0 || l.vy > 0) {
        l.vy -= 15 * dt; l.y += l.vy * dt;
        if (l.y <= 0) { l.y = 0; if (l.vy < -3) live.thump(l.home, 0, 0.45); l.squash.v += l.vy * 1.3; l.vy = l.vy < -3.4 ? -l.vy * 0.38 : 0; }
      }
      l.tip.step(dt); l.squash.step(dt);
      const s = Math.max(0.55, Math.min(1.5, 1 + l.squash.x * 0.5 + (nod - 0.5) * 0.07 * on));
      g.y = l.y;
      g.set(Math.sin(beat * 0.4 + q) * 0.05 * on, l.tip.x * 0.3 + Math.sin((beat / 2 - q * 0.13) * Math.PI) * 0.025 * on, 0, 1 / Math.sqrt(s), s);
    });

    trees.forEach((t, q) => {
      t.tip.step(dt);
      const g = groups[t.g];
      g.set(0, t.tip.x * 0.16 + on * Math.sin(time * 0.9 + q * 2) * 0.03, on * Math.sin(time * 0.7 + q) * 0.02);
      for (const n of t.nuts) {
        if (n.state === 'up') {
          [n.x, n.y, n.z] = g.at(n.p.x, n.p.y, n.p.z);
          n.since += dt;
          live.size(n.j, 0.3 * Math.min(1, n.since * 0.8 + (time - began < 2 ? 1 : 0)));
        } else {
          n.since += dt;
          n.vy -= 11 * dt;
          n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt;
          if (n.y < 0.15 && n.vy < 0) {
            n.y = 0.15;
            if (n.vy < -1.2) { live.thump(n.x, n.z, Math.min(1.2, -n.vy * 0.16)); if (n.vy < -4) bus.emit('land'); }
            n.vy = n.vy < -1 ? -n.vy * 0.42 : 0; n.vx *= 0.75; n.vz *= 0.75;
          }
          if (n.since > 6) live.size(n.j, Math.max(0, 0.3 * (1 - (n.since - 6) * 2)));
          if (n.since > 6.6) { n.state = 'up'; n.since = 0; live.jump(n.j); }
        }
        live.place(n.j, n.x, n.y, n.z);
      }
    });

    const [ax, ay, az] = groups[trees[0].g].at(trees[0].x + trees[0].lean, trees[0].h - 0.1, trees[0].z);
    const [bx, by, bz] = groups[trees[1].g].at(trees[1].x + trees[1].lean, trees[1].h - 0.35, trees[1].z);
    for (let i = 0; i < nString; i++) {
      const s = i / (nString - 1), sag = Math.sin(Math.PI * s), j = stringFrom + i;
      const swing = on * Math.sin(time * 1.4 + s * 3) * 0.12 * sag;
      live.place(j, ax + (bx - ax) * s, ay + (by - ay) * s - sag * (portrait ? 0.85 : 0.75), az + (bz - az) * s + 0.35 * sag + swing);
      if (finale && i % 4 !== 2) live.size(j, i < (full / flowers.length) * nString ? 0.2 : 0);
      if (i % 4 === 2) live.glow(j, (chase[i] = calm ? 1.2 : 0.5 + 1.7 * Math.max(0, Math.sin((beat / 2 - i / 4 * 0.33) * Math.PI * 2))));
    }

    kolam.loops.forEach((loop, i) => {
      // Drawn loop by loop as the page opens; found loops turn marigold.
      const t = calm ? 1 : Math.max(0, Math.min(1, (time - began - 1.6 - i * 0.24) / 0.7)), done = i < kolamLit.count, m = loop.material as THREE.MeshStandardMaterial;
      loop.geometry.setDrawRange(0, Math.floor(t * 90) * 36);
      m.color.copy(done ? lit : flour); m.emissive.copy(m.color);
      m.emissiveIntensity = done ? 0.9 + 0.7 * down * on : 0.2;
    });

    // The coffee.
    pour += dt;
    const g = groups[tumbler], up = Math.min(1, Math.max(0, Math.min(pour / 0.55, (3.5 - pour) / 0.6))), lift = up * up * (3 - 2 * up);
    g.x = lift * -0.55; g.y = lift * 1.75; g.set(0, -lift * 1.95);
    const lip = g.at(cx + 0.3 * cs, 1.0 * cs, cz), pouring = pour > 0.6 && pour < 2.95;
    stream.visible = pouring;
    if (pouring) {
      const start = Math.min(1, (pour - 0.6) / 0.22), end = Math.max(0, (pour - 2.75) / 0.2), h = lip[1] - 0.12;
      stream.position.set(lip[0] + (cx - lip[0]) * 0.55, lip[1] - h * end, lip[2]);
      stream.scale.set(1 + Math.sin(time * 23) * 0.12, Math.max(0.01, h * (start - end)), 1 + Math.cos(time * 19) * 0.12);
      stream.rotation.z = (cx - lip[0]) * 0.35;
    }
    puffs.forEach((p, i) => {
      const f = calm ? 0.2 + i * 0.13 : (i / puffs.length + time * 0.2) % 1;
      p.position.set(cx + Math.sin(time * 1.3 * on + i * 2.1) * 0.12 * (0.4 + f), (pour < 3.6 ? 0.45 : 0.95) + f * 1.25, cz + 0.05);
      p.scale.setScalar(0.28 + f * 0.55);
      (p.material as THREE.SpriteMaterial).opacity = 0.3 * Math.sin(Math.PI * f) ** 1.5;
    });

    // The kite.
    fly.caught += dt;
    const top = portrait ? 4.75 : 4.9;
    let kx = Math.sin(time * 0.43) * (portrait ? 1.5 : 2.6), ky = top + Math.sin(time * 0.9) * 0.3, kz = -0.4;
    if (fly.caught < 1.6) { kx = Math.sin(fly.caught * 5) * 0.5; ky = tall + 1.1; kz = 2; }
    else if (fly.caught < 4.5) { kx = 7; ky = 8; kz = -4; }
    const e = calm ? 1 : 1 - Math.exp(-dt * 3.2), px = fly.x;
    fly.x += (kx - fly.x) * e; fly.y += (ky - fly.y) * e; fly.z += (kz - fly.z) * e;
    const kq = groups[kg];
    kq.x = fly.x; kq.y = fly.y; kq.z = fly.z;
    const vx = dt ? (fly.x - px) / dt : 0;
    kq.set(Math.sin(time) * 0.35 * on + (fly.caught < 1.6 ? fly.caught * 8 : 0), 0.35 * Math.sin(time * 1.3) * on - vx * 0.15, 0.25);
    let q = kq.at(0, -0.5, 0);
    tail.forEach((n, i) => {
      const k = calm ? 1 : 1 - Math.exp(-dt * 9);
      n.x += (q[0] + Math.sin(time * 5 - i) * 0.05 * on - n.x) * k; n.y += (q[1] - 0.2 - n.y) * k; n.z += (q[2] - n.z) * k;
      live.place(tailFrom + i, n.x, n.y, n.z);
      q = [n.x, n.y, n.z];
    });

  };

  return {
    pieces, groups, bodies, tick, still: true, foot: 0.06,
    frame: portrait ? { w: 6.7, h: 6.6, y: 2.05 } : { w: 8.7, h: 6.4, y: 2.05 },
    floor: -0.55, yaw: 0, sway: 0.1, pitch: 0.14,
    halos: [
      { x: 0, y: 3.4, z: -1, size: 5, color: '#ff9a3d', power: 0.16 },
    ],
    hit(j, live) {
      const name = what[j], q = +name.slice(-1);
      if (name.startsWith('letter')) { letter(q, live); return 'yes'; }
      if (name.startsWith('tree') || name.startsWith('nut')) { drop(q, live); return 'solid'; }
      if (name === 'coffee') { if (pour > 3.6) { pour = 0; bus.emit('coffee'); } return 'solid'; }
      if (name === 'kite') { if (fly.caught > 4.5) { fly.caught = 0; bus.emit('kite'); } return 'solid'; }
      if (name === 'garland') { for (let i = 0; i < nString; i += 1) live.shake(stringFrom + i, 5); return 'yes'; }
      return undefined;
    },
    // The name jumps out of the way of the horn.
    call(name) { if (name === 'honk') glyphs.forEach((l, i) => { l.squash.v -= 3 + i * 0.4; }); },
  };
}
