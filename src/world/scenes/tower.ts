import * as THREE from 'three';
import { bus } from '../events';
import { ball, box, Kit, painted, panel, pipe, rod } from '../models/kit';
import type { Ask, Built, Live } from '../objects';
import { Scenery, smooth, type Prop } from './set';

/** The jobs before this one, as a building: swing a floor over, drop it, get it straight. */
const floors: [string, string, string][] = [
  ['React', '#35b6dd', '#0d4a63'], ['TypeScript', '#5a7dff', '#1f2f7a'], ['Node.js', '#46b85a', '#17532a'], ['MongoDB', '#ffb01f', '#7a4606'], ['AWS', '#ff6a4a', '#7a1f12'],
];
const H = 0.74, W = 2.0, D = 1.3;

function floorModel([name, tone, dark]: [string, string, string], i: number) {
  const k = new Kit();
  k.add('paint', box(W, H - 0.06, D, 0.04), tone, { y: H / 2 }).add('paint', box(W + 0.12, 0.07, D + 0.12, 0.02), '#fff3dc', { y: H - 0.03 });
  for (const s of [-1, 1]) {
    k.add('lamp', box(0.3, 0.3, 0.02, 0.01), i % 2 ? '#ffb24a' : '#ffd58a', { x: s * 0.72, y: 0.36, z: D / 2 + 0.006 }).add('matte', box(0.34, 0.035, 0.05), '#fff3dc', { x: s * 0.72, y: 0.19, z: D / 2 + 0.02 }).add('matte', box(0.02, 0.3, 0.03), dark, { x: s * 0.72, y: 0.36, z: D / 2 + 0.012 });
    for (const z of [-0.3, 0.3]) k.add('lamp', box(0.02, 0.3, 0.3, 0.01), '#ffc46a', { x: s * (W / 2 + 0.006), y: 0.36, z }).add('matte', box(0.03, 0.3, 0.02), dark, { x: s * (W / 2 + 0.012), y: 0.36, z });
  }
  const art = painted(270, 86, 1.5, (c, w, h) => {
    c.fillStyle = dark; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff3dc'; c.lineWidth = 4; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 10); c.stroke();
    c.fillStyle = '#fff3dc'; c.textAlign = 'center'; c.textBaseline = 'middle'; let z = 52; do c.font = `760 ${z--}px "Anek Latin", sans-serif`; while (c.measureText(name).width > w - 34); c.fillText(name, w / 2, h / 2 + 4);
  });
  const p = panel(0.98, 0.32, art, { y: 0.36, z: D / 2 + 0.012 }), m = p.material as THREE.MeshStandardMaterial; m.emissive.set('#fff'); m.emissiveMap = art; m.emissiveIntensity = 0.35; p.userData.tone = dark;
  return k.keep(p).build();
}

export function* tower({ budget, portrait }: Ask): Generator<void, Built> {
  const set = new Scenery(), topY = 5.15, base = 0.3;
  const k = new Kit().add('matte', box(2.7, 0.16, 1.9, 0.04), '#c9b79a', { y: 0.08 }).add('paint', box(2.4, 0.16, 1.65, 0.03), '#8d3f2c', { y: 0.22 });
  for (let i = 0; i < 3; i++) k.add('matte', box(0.7, 0.06, 0.16, 0.01), '#e6d6b8', { y: 0.05 + i * 0.09, z: 1.12 - i * 0.12 });
  set.prop('plinth', k.build(), [0.25, 0, 0], Math.floor(budget * 0.12));
  yield;
  // The crane, on its own feet at the left.
  const c = new Kit(), yellow = '#ffc21f', cx = -2.05, cz = -0.85;
  for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) c.add('paint', rod(0.035, topY, 0.035, 8), yellow, { x, y: topY / 2, z });
  for (let i = 0; i < 13; i++) { const y = 0.2 + i * 0.385, s = i % 2 ? 1 : -1; c.add('paint', pipe([[-0.14 * s, y, 0.14], [0.14 * s, y + 0.36, 0.14]], 0.018, 2, 5), yellow).add('paint', pipe([[0.14, y, -0.14 * s], [0.14, y + 0.36, 0.14 * s]], 0.018, 2, 5), yellow); }
  c.add('matte', box(0.8, 0.14, 0.8, 0.03), '#2b2a31', { y: 0.07 }).add('paint', box(0.42, 0.42, 0.42, 0.04), '#f2145a', { x: 0.02, y: topY - 0.05, z: 0.3 }).add('glass', box(0.3, 0.24, 0.02), '#fff', { x: 0.02, y: topY, z: 0.52 });
  for (const [y, z] of [[0.22, 0.1], [0.22, -0.1], [0.52, 0]]) c.add('paint', rod(0.03, 5.5, 0.03, 8), yellow, { x: 1.75, y: topY + y, z, rz: Math.PI / 2 });
  for (let i = 0; i < 13; i++) { const x = -0.8 + i * 0.4, s = i % 2 ? 1 : 0; c.add('paint', pipe([[x, topY + 0.22 + 0.3 * s, 0.1 * (1 - s)], [x + 0.4, topY + 0.52 - 0.3 * s, 0.1 * s]], 0.015, 2, 5), yellow); }
  c.add('matte', box(0.5, 0.5, 0.42, 0.04), '#5b5f6b', { x: -0.85, y: topY + 0.12 }).add('lamp', ball(0.06, 10), '#ff3b30', { x: 4.5, y: topY + 0.62 });
  yield;
  const crane = c.build();
  yield;
  set.prop('crane', crane, [cx, 0, cz], Math.floor(budget * 0.24));
  const slabs: Prop[] = [];
  for (const [i, f] of floors.entries()) { yield; slabs.push(set.prop(f[0], floorModel(f, i), [0.25, base + i * H, 0], Math.floor((budget * 0.56) / 5))); }
  yield;
  // Flag and water tank for the roof.
  const r = new Kit().add('matte', rod(0.24, 0.4, 0.24, 18), '#17151b', { x: -0.5, y: 0.28 }).add('matte', rod(0.12, 0.06), '#2b2a31', { x: -0.5, y: 0.5 }).add('steel', rod(0.02, 0.95), '#dfe7ee', { x: 0.55, y: 0.48 }).add('paint', box(0.52, 0.3, 0.02, 0.005), '#ff5c86', { x: 0.82, y: 0.78 }).add('lamp', ball(0.045, 8), '#ffd98a', { x: 0.55, y: 0.98 });
  const roof = set.prop('roof', r.build(), [0.25, base + 5 * H, 0], Math.floor(budget * 0.05)); roof.show = 0;
  // Trolley, cable and hook.
  const steelMat = new THREE.MeshStandardMaterial({ color: '#2b2a31', roughness: 0.4 }), cable = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 6).translate(0, -0.5, 0), steelMat), trolley = new THREE.Mesh(box(0.34, 0.12, 0.3, 0.03), steelMat);
  const slings = [-1, 1].map(() => new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5).translate(0, -0.5, 0), steelMat));
  set.extra(cable, trolley, ...slings);

  const at = floors.map(() => ({ x: 0.25, y: 0, v: 0, vx: 0, lean: 0, mode: 'wait' as 'wait' | 'hang' | 'fall' | 'set' | 'lost' | 'leave', t: 0 }));
  const kick = floors.map(() => ({ v: 0, x: 0 }));
  let n = 0, swing = 0, won = 0, sway = 0, straight = 0, tries = 0;
  at[0].mode = 'hang';
  const under = () => (n === 0 ? 0.25 : at[n - 1].x);
  const drop = () => {
    if (won > 0) { won = 0; straight = 0; tries = 0; at.forEach((a) => { a.mode = 'leave'; a.v = 5 + Math.random() * 3; a.vx = (Math.random() - 0.5) * 7; a.t = 0; }); n = 0; bus.emit('whoosh'); bus.say('Clear site. Start again from the ground floor.'); return; }
    const a = at[n]; if (a.mode !== 'hang') return;
    a.mode = 'fall'; a.v = 0; bus.emit('jump');
  };
  const settle = (live: Live) => {
    const a = at[n], off = a.x - under();
    if (Math.abs(off) > 0.92) { a.mode = 'lost'; a.vx = Math.sign(off) * 1.8; a.v = 1.6; a.t = 0; tries++; bus.emit('wrong'); bus.say(`${floors[n][0]} missed. Try that one again.`); return; }
    const dead = Math.abs(off) < 0.14; if (dead) { a.x = under(); straight++; }
    a.mode = 'set'; a.t = 0; for (let i = 0; i <= n; i++) kick[i].v -= 4.5 - (n - i) * 0.6;
    sway = off * 0.35; live.thump(a.x, 0, 0.8); n++;
    if (n === 5) { won = 0.001; bus.emit('win'); bus.say(straight >= 4 ? 'Five floors, nearly dead straight. You’re hired.' : tries ? 'Five floors up. Nobody saw the ones that fell.' : 'Five floors up, first try. It leans, but it ships.'); return; }
    at[n].mode = 'hang'; at[n].t = 0;
    bus.emit(dead ? 'right' : 'land'); bus.say(dead ? `${floors[n - 1][0]}, dead straight. Next: ${floors[n][0]}.` : `${floors[n - 1][0]} holds. Next: ${floors[n][0]}.`);
  };
  return {
    pieces: set.pieces, groups: set.groups, bodies: set.bodies, props: set.props, debug: () => ({ n, won, hang: at[n]?.mode === 'hang' && at[n].t > 0.4, x: at[n]?.x, under: under() }), foot: 0, still: true,
    frame: portrait ? { w: 5.2, h: 5.6, y: 2.8 } : { w: 6, h: 6.1, y: 2.75 }, floor: 0, yaw: 0.2, sway: 0.05, pitch: 0.1,
    tick(live) {
      const { dt, calm, time } = live;
      swing += dt * (calm ? 0.55 : 1) * (1.15 + n * 0.22);
      sway *= Math.exp(-dt * 1.4);
      const hang = 0.25 + Math.sin(swing) * 1.75, load = at[n], cy = topY - 0.95;
      at.forEach((a, i) => {
        const p: Prop = slabs[i], q = kick[i]; a.t += dt;
        q.v += (-q.x * 190 - q.v * 11) * dt; q.x += q.v * dt; p.squash = q.x * 0.5; p.show = 1; p.lean = 0;
        if (a.mode === 'wait') { p.show = 0; a.x = 0.25; a.y = cy; }
        else if (a.mode === 'hang') { a.x = hang; a.y = cy - H; a.lean = 0; p.show = smooth(a.t * 3); p.tip = Math.cos(swing) * 0.09; }
        else if (a.mode === 'fall') { a.v -= 17 * dt; a.y += a.v * dt; p.tip *= 0.9; const floor = base + n * H; if (a.y <= floor) { a.y = floor; settle(live); } }
        else if (a.mode === 'set') { a.y = base + i * H; p.tip = 0; }
        else { // Falls off, or is cleared away.
          a.v -= 13 * dt; a.x += a.vx * dt; a.y += a.v * dt; p.tip -= Math.sign(a.vx) * dt * 3.2;
          if (a.y < 0.5 && a.v < 0) { if (a.v < -3) { live.thump(a.x, 0.6, 0.9); bus.emit('land'); } a.v *= -0.35; a.y = 0.5; a.vx *= 0.6; }
          p.show = Math.max(0, 1 - Math.max(0, a.t - 1.1) * 2.5);
          if (p.show === 0) { a.x = 0.25; p.tip = 0; a.mode = i === n ? 'hang' : 'wait'; a.t = 0; }
        }
        const wob = a.mode === 'set' ? Math.sin(time * 5) * sway * (i + 1) * 0.12 + (won > 0 && !calm ? Math.sin(time * 5.2 + i * 0.6) * 0.05 : 0) : 0;
        p.x = a.x + wob; p.y = a.y; if (a.mode !== 'set' && a.mode !== 'wait') p.z = a.mode === 'lost' || a.mode === 'leave' ? p.z + dt * 1.1 : 0; else p.z = 0;
      });
      if (won > 0) won += dt;
      roof.show = won > 0 ? smooth(won * 2) : 0; roof.x = slabs[4].x; roof.y = base + 5 * H + (won > 0 ? (1 - smooth(won * 2)) * 1.2 : 0);
      const holding = load?.mode === 'hang' ? load.t : 0, tx = holding ? load.x : hang, hook = holding ? cy + 0.32 : cy + 0.6;
      trolley.position.set(tx, topY + 0.16, 0); cable.position.set(tx, topY + 0.1, 0); cable.scale.y = topY + 0.1 - hook;
      // The jib sits behind the load, so the trolley reaches forward to it.
      slings.forEach((m, i) => { m.visible = holding > 0.1; const s = i ? 0.8 : -0.8, h = 0.34; m.position.set(tx, hook, 0); m.scale.y = Math.hypot(s, h); m.rotation.z = Math.atan2(s, h); });
      set.pose(live);
    },
    hit(j) { const p = set.find(j); if (!p || p.name === 'crane' || p.name === 'plinth') { if (won === 0 && p?.name === 'crane') { drop(); return 'solid'; } return undefined; } drop(); return 'solid'; },
    call(what) { if (what === 'play') drop(); },
  };
}
