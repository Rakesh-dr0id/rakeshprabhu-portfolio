import * as THREE from 'three';
import { bus } from '../events';
import { ball, box, Kit, painted, panel, pipe, rod, slab, turned } from '../models/kit';
import type { Ask, Built, Live } from '../objects';
import { Scenery, shuffled, smooth, type Prop } from './set';

/** The asset platform as a game: nine things on a rack that keep moving, and an audit to pass. */
const steel = '#dfe7ee', ink = '#1d2530';

const things: [string, string, () => THREE.Group][] = [
  ['monitor', 'The monitor. Two desks, three owners, zero dead pixels.', () => {
    const k = new Kit().add('paint', box(1.02, 0.68, 0.09, 0.04), ink, { y: 0.62 }).add('steel', rod(0.05, 0.26), steel, { y: 0.18 }).add('steel', box(0.46, 0.05, 0.3, 0.02), steel, { y: 0.03 });
    const art = painted(256, 160, 1, (c, w, h) => { c.fillStyle = '#0d2b45'; c.fillRect(0, 0, w, h); const t = ['#8fd3ff', '#ffb01f', '#5fe0a0', '#ff5c86']; for (let i = 0; i < 4; i++) { c.fillStyle = t[i]; c.beginPath(); c.roundRect(18, 20 + i * 33, 60 + ((i * 53) % 90), 20, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.roundRect(190, 20 + i * 33, 46, 20, 6); c.fill(); } });
    const p = panel(0.92, 0.57, art, { y: 0.62, z: 0.047 }); Object.assign(p.material as THREE.MeshStandardMaterial, { emissiveMap: art, emissiveIntensity: 0.7 }); (p.material as THREE.MeshStandardMaterial).emissive.set('#fff'); p.userData.tone = '#8fd3ff';
    return k.keep(p).build();
  }],
  ['carton', 'The carton. Nobody remembers what’s in it. The system does.', () => new Kit().add('matte', box(0.88, 0.66, 0.68, 0.03), '#c98f4e', { y: 0.33 }).add('paint', box(0.16, 0.67, 0.69, 0.01), '#f0d9ae', { y: 0.333 }).add('matte', box(0.2, 0.14, 0.02), '#fff6e2', { x: 0.27, y: 0.2, z: 0.35 }).add('matte', box(0.14, 0.02, 0.022), ink, { x: 0.27, y: 0.22, z: 0.352 }).build()],
  ['coffee machine', 'The coffee machine. The most audited thing here.', () => new Kit().add('paint', box(0.62, 0.95, 0.5, 0.06), '#c8323f', { y: 0.475 }).add('matte', box(0.42, 0.36, 0.2, 0.02), '#16181d', { y: 0.36, z: 0.18 }).add('steel', rod(0.05, 0.1), steel, { y: 0.52, z: 0.24 }).add('paint', rod(0.075, 0.13, 0.09, 16), '#fff6e2', { y: 0.27, z: 0.24 }).add('steel', box(0.44, 0.03, 0.24, 0.01), steel, { y: 0.19, z: 0.2 }).add('lamp', ball(0.03, 8), '#5fe0a0', { x: -0.16, y: 0.76, z: 0.255 }).add('steel', turned([[0, 0], [0.1, 0], [0.11, 0.05], [0, 0.05]], 18), steel, { x: 0.14, y: 0.76, z: 0.25, rx: Math.PI / 2 }).build()],
  ['fan', 'The fan. Checked every summer, twice in May.', () => {
    const k = new Kit().add('paint', turned([[0, 0], [0.26, 0], [0.26, 0.04], [0.08, 0.09], [0, 0.09]], 24), '#0f8b8d').add('steel', rod(0.035, 0.34), steel, { y: 0.24 }).add('paint', ball(0.12, 14), '#0f8b8d', { y: 0.62, z: -0.06, s: [1, 1, 1.4] });
    for (let i = 0; i < 4; i++) k.add('paint', slab(new THREE.Shape([new THREE.Vector2(0.03, -0.03), new THREE.Vector2(0.3, -0.12), new THREE.Vector2(0.34, 0.08), new THREE.Vector2(0.04, 0.05)]), 0.03, 0.008, 4), '#ffd23f', { y: 0.62, z: 0.12, rz: i * 1.57 });
    for (const r of [0.2, 0.3, 0.385]) k.add('steel', new THREE.TorusGeometry(r, 0.011, 6, 30), steel, { y: 0.62, z: 0.2 });
    for (let i = 0; i < 10; i++) k.add('steel', rod(0.006, 0.36, 0.006, 5), steel, { x: Math.cos(i * 0.628) * 0.2, y: 0.62 + Math.sin(i * 0.628) * 0.2, z: 0.2, rz: i * 0.628 - 1.57 });
    return k.add('steel', new THREE.TorusGeometry(0.39, 0.02, 8, 34), steel, { y: 0.62, z: 0.09 }).build();
  }],
  ['printer', 'The printer. Says it has no paper. It has paper.', () => new Kit().add('paint', box(0.98, 0.42, 0.66, 0.05), '#e9eef2', { y: 0.27 }).add('matte', box(0.7, 0.06, 0.5, 0.02), '#2a3340', { y: 0.51 }).add('matte', box(0.66, 0.02, 0.36), '#ffffff', { y: 0.18, z: 0.42, rx: 0.12 }).add('matte', box(0.74, 0.05, 0.02), ink, { y: 0.24, z: 0.335 }).add('matte', box(0.6, 0.42, 0.02), '#ffffff', { y: 0.68, z: -0.2, rx: -0.3 }).add('lamp', box(0.09, 0.04, 0.01), '#5fe0a0', { x: 0.36, y: 0.4, z: 0.335 }).add('paint', box(0.86, 0.06, 0.6, 0.02), '#8a97a6', { y: 0.04 }).build()],
  ['chair', 'The chair. Squeaks in F sharp.', () => {
    const k = new Kit().add('matte', box(0.6, 0.11, 0.56, 0.05), '#7a5cc2', { y: 0.45 }).add('matte', box(0.54, 0.54, 0.09, 0.045), '#8c6fd6', { y: 0.82, z: -0.27, rx: -0.12 }).add('steel', rod(0.04, 0.26), steel, { y: 0.28 });
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; k.add('steel', box(0.32, 0.04, 0.05, 0.015), steel, { x: Math.cos(a) * 0.15, y: 0.13, z: Math.sin(a) * 0.15, ry: -a }).add('matte', ball(0.05, 10), ink, { x: Math.cos(a) * 0.3, y: 0.055, z: Math.sin(a) * 0.3 }); }
    for (const s of [-1, 1]) k.add('matte', pipe([[s * 0.3, 0.46, 0.1], [s * 0.38, 0.62, 0.1], [s * 0.36, 0.67, -0.02], [s * 0.36, 0.67, -0.2]], 0.025, 12), ink);
    return k.build();
  }],
  ['red drum', 'The red drum. Heavy. Ask how we know.', () => new Kit().add('paint', turned([[0, 0], [0.33, 0], [0.35, 0.02], [0.35, 0.24], [0.37, 0.27], [0.35, 0.3], [0.35, 0.54], [0.37, 0.57], [0.35, 0.6], [0.35, 0.82], [0.33, 0.85], [0.3, 0.83], [0, 0.83]], 32), '#e0402f').add('steel', rod(0.045, 0.03), steel, { x: 0.15, y: 0.845 }).add('matte', box(0.3, 0.3, 0.01), '#ffd23f', { y: 0.43, z: 0.352, rz: 0.785 }).build()],
  ['toolbox', 'The toolbox. The 10 mm spanner is a separate case.', () => new Kit().add('paint', box(0.92, 0.36, 0.44, 0.03), '#1f8fd6', { y: 0.18 }).add('paint', box(0.95, 0.15, 0.47, 0.04), '#ffb01f', { y: 0.43 }).add('steel', pipe([[-0.24, 0.5, 0], [-0.22, 0.64, 0], [0.22, 0.64, 0], [0.24, 0.5, 0]], 0.028, 16), steel).add('steel', box(0.1, 0.13, 0.02, 0.01), steel, { x: -0.27, y: 0.35, z: 0.235 }).add('steel', box(0.1, 0.13, 0.02, 0.01), steel, { x: 0.27, y: 0.35, z: 0.235 }).build()],
  ['gear', 'The gear. From a machine that retired with honours.', () => {
    const s = new THREE.Shape(), n = 10; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, r = i % 4 < 2 ? 0.46 : 0.36; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); }
    const h = new THREE.Path(); h.absarc(0, 0, 0.13, 0, Math.PI * 2, true); s.holes.push(h);
    return new Kit().add('steel', slab(s, 0.2, 0.02, 12), '#ffc14d', { y: 0.48 }).add('steel', new THREE.TorusGeometry(0.24, 0.025, 8, 28), '#d98f1f', { y: 0.48, z: 0.1 }).add('matte', box(0.5, 0.08, 0.32, 0.02), '#2c4a63', { y: 0.04 }).build();
  }],
];

export function* shelf({ budget, portrait }: Ask): Generator<void, Built> {
  const set = new Scenery(), levels = [0.36, 1.72, 3.08], xs = [-1.34, 0, 1.34], top = 4.25;
  const k = new Kit(), post = '#2f5d86', wood = '#b9793f';
  for (const x of [-2.06, 2.06]) for (const z of [-0.46, 0.46]) k.add('paint', box(0.1, top, 0.1, 0.015), post, { x, y: top / 2, z }).add('matte', box(0.2, 0.05, 0.2, 0.01), '#1b3a55', { x, y: 0.025, z });
  for (const y of levels) {
    k.add('matte', box(4.16, 0.07, 1.06, 0.02), wood, { y: y - 0.04 }).add('paint', box(4.2, 0.13, 0.05, 0.012), '#ff8a2a', { y: y - 0.05, z: 0.54 }).add('paint', box(4.2, 0.13, 0.05, 0.012), '#ff8a2a', { y: y - 0.05, z: -0.54 });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add('steel', pipe([[s * 2.06, 0.3 + i * 1.3, -0.46], [s * 2.06, 1.5 + i * 1.25, 0.46]], 0.018, 2, 6), '#9db4c6');
  k.add('steel', pipe([[-2, 0.4, -0.5], [2, 4.1, -0.5]], 0.018, 2, 6), '#9db4c6').add('steel', pipe([[2, 0.4, -0.52], [-2, 4.1, -0.52]], 0.018, 2, 6), '#9db4c6');
  yield;
  set.prop('rack', k.build(), [0, 0, 0], Math.floor(budget * 0.34));
  yield;
  const spot3 = (s: number) => [xs[s % 3], levels[2 - Math.floor(s / 3)], 0] as [number, number, number];
  const items: Prop[] = [];
  for (const [i, [name, , make]] of things.entries()) { const m = make(); m.scale.setScalar(1.06); yield; items.push(set.prop(name, m, spot3(i), Math.floor((budget * 0.64) / 9), { reach: 0.4 })); yield; }
  // A small light on the edge under each place.
  const lights = Array.from({ length: 9 }, (_, s) => { const m = new THREE.Mesh(box(0.42, 0.075, 0.03, 0.01), new THREE.MeshBasicMaterial({ fog: false })), [x, y] = spot3(s); m.position.set(x, y - 0.05, 0.58); return m; });
  set.extra(...lights);
  const tone = new THREE.Color();

  const place = items.map((_, i) => i), from = items.map((_, i) => i);
  const kick = items.map(() => ({ v: 0, x: 0 }));
  let moving = 9, target = -1, found = 0, clock = 0, flash = 0, flashAt = -1, ok = false;
  const done = new Set<number>();
  const shuffle = () => { place.forEach((p, i) => (from[i] = p)); shuffled(place).forEach((p, i) => (place[i] = p)); moving = 0; bus.emit('whoosh'); };
  const ask = () => { const left = items.map((_, i) => i).filter((i) => !done.has(i)); target = left[Math.floor(Math.random() * left.length)]; };
  const start = () => { found = 0; clock = 0; done.clear(); shuffle(); ask(); bus.say(`Everything moved. Find the ${things[target][0]}.`); };
  const pick = (i: number, live: Live) => {
    kick[i].v += 3.4; flashAt = place[i]; flash = 0.9;
    if (target < 0) { ok = true; bus.say(things[i][1]); bus.emit('pop'); return; }
    ok = i === target;
    if (!ok) { bus.emit('wrong'); bus.say(`That’s the ${things[i][0]}. Find the ${things[target][0]}.`); return; }
    done.add(i); found++; live.thump(items[i].x, 0.6, 0.5);
    if (found === 3) { target = -1; bus.say(`Three out of three, in ${Math.round(clock)} seconds. Audit passed.`); bus.emit('win'); return; }
    bus.emit('right'); shuffle(); ask(); bus.say(`Found it. Now the ${things[target][0]}.`);
  };
  return {
    pieces: set.pieces, groups: set.groups, bodies: set.bodies, props: set.props, debug: () => ({ target }), foot: 0, still: true,
    frame: portrait ? { w: 4.9, h: 4.7, y: 2.1 } : { w: 5.4, h: 5, y: 2.1 }, floor: 0, yaw: -0.3, sway: 0.05, pitch: 0.12,
    tick(live) {
      const { dt, time } = live;
      moving += dt; if (target >= 0) clock += dt; flash = Math.max(0, flash - dt);
      items.forEach((p: Prop, i) => {
        const a = spot3(from[i]), b = spot3(place[i]), t = live.calm ? 1 : smooth((moving - i * 0.05) / 0.85), arc = Math.sin(Math.PI * t);
        p.x = a[0] + (b[0] - a[0]) * t; p.y = a[1] + (b[1] - a[1]) * t + arc * 0.25; p.z = arc * (1.1 + (i % 3) * 0.35);
        const q = kick[i]; q.v += (-q.x * 160 - q.v * 9) * dt; q.x += q.v * dt;
        p.squash = q.x * 0.5; p.turn = arc * (i % 2 ? 1 : -1) * 1.2 + q.x * 0.5 + (live.calm ? 0 : Math.sin(time * 0.8 + i) * 0.04);
      });
      lights.forEach((m, s) => {
        const who = place.indexOf(s), hit = flash > 0 && s === flashAt;
        tone.set(hit ? (ok ? '#5fe0a0' : '#ff3b30') : done.has(who) ? '#5fe0a0' : '#ffb648').multiplyScalar(hit ? 2.4 : done.has(who) ? 1.6 : 0.55 + 0.35 * Math.max(0, Math.sin(time * 1.6 - s * 0.7)));
        (m.material as THREE.MeshBasicMaterial).color.copy(tone);
      });
      set.pose(live);
    },
    hit(j, live) { const p = set.find(j), i = p ? items.indexOf(p) : -1; if (i < 0) return undefined; if (moving > 0.9) pick(i, live); return 'solid'; },
    call(what) { if (what === 'play') { if (target >= 0) { kick[target].v += 5; bus.say(`Psst. The ${things[target][0]} just moved a little.`); } else start(); } },
  };
}
