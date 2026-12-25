import * as THREE from 'three';
import { bus } from '../events';
import { box, ball, Kit, painted, panel, pipe, rod, slab } from '../models/kit';
import type { Ask, Built } from '../objects';
import { Scenery, shuffled, smooth, spot, type Prop } from './set';

/** PostBuild AI: a README goes in, a launch kit flies out. Catch all five parts. */
const sun = '#ffd91f', ink = '#2b2005', paper = '#fff6dd';
const names = ['store screenshots', 'store text', 'privacy policy', 'landing page', 'press kit'];

function sheet(w: number, h: number, back: string, tone: string, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const art = painted(w * 220, h * 220, 1, draw), k = new Kit().add('paint', box(w, h, 0.07, 0.03), back), p = panel(w - 0.07, h - 0.07, art, { z: 0.037 }), m = p.material as THREE.MeshStandardMaterial;
  m.emissive.set('#fff'); m.emissiveMap = art; m.emissiveIntensity = 0.3; p.userData.tone = tone;
  return { k, p };
}
const bars = (c: CanvasRenderingContext2D, x: number, y: number, w: number, n: number, col: string, gap = 20) => { c.fillStyle = col; for (let i = 0; i < n; i++) { c.beginPath(); c.roundRect(x, y + i * gap, w * [1, 0.86, 0.95, 0.6][i % 4], gap * 0.42, 4); c.fill(); } };

const kinds: (() => THREE.Group)[] = [
  () => { // Screenshots: two phones.
    const out = new THREE.Group();
    for (const [x, z, t, a, b] of [[-0.2, -0.1, 0.16, '#ff8f5a', '#7c1f3a'], [0.17, 0.05, -0.1, '#62c4b5', '#0d3b45']] as const) {
      const { k, p } = sheet(0.52, 1.0, '#17151b', a, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(w / 2, h * 0.34, w * 0.23, 0, 7); c.fill(); bars(c, w * 0.18, h * 0.58, w * 0.64, 3, 'rgba(255,255,255,.75)'); c.fillStyle = sun; c.beginPath(); c.roundRect(w * 0.2, h * 0.84, w * 0.6, h * 0.08, 9); c.fill(); });
      const g = k.keep(p).build(); g.position.set(x, 0, z); g.rotation.z = t; out.add(g);
    }
    return out;
  },
  () => { const { k, p } = sheet(0.82, 0.96, '#f27da0', paper, (c, w, h) => { c.fillStyle = paper; c.fillRect(0, 0, w, h); c.fillStyle = '#c21d57'; c.beginPath(); c.roundRect(18, 20, 46, 46, 12); c.fill(); bars(c, 76, 26, w - 100, 2, ink, 22); c.fillStyle = '#ffb01f'; for (let i = 0; i < 5; i++) { c.beginPath(); for (let q = 0; q < 10; q++) { const r = q % 2 ? 5 : 11, a = (q / 10) * 6.283 - 1.57; c.lineTo(32 + i * 28 + Math.cos(a) * r, 92 + Math.sin(a) * r); } c.fill(); } bars(c, 20, 122, w - 40, 4, '#bfae86', 19); }); return k.keep(p).build(); },
  () => { // Privacy: a shield with a tick.
    const s = new THREE.Shape(); s.moveTo(0, 0.52); s.quadraticCurveTo(0.24, 0.38, 0.46, 0.36); s.bezierCurveTo(0.46, -0.1, 0.32, -0.36, 0, -0.54); s.bezierCurveTo(-0.32, -0.36, -0.46, -0.1, -0.46, 0.36); s.quadraticCurveTo(-0.24, 0.38, 0, 0.52);
    const t = new THREE.Shape(s.getPoints(12).map((v) => v.multiplyScalar(0.78)));
    return new Kit().add('paint', slab(s, 0.18, 0.04, 14), '#0f8b8d').add('paint', slab(t, 0.08, 0.02, 10), '#62d8c4', { z: 0.08 }).add('paint', pipe([[-0.17, 0, 0.14], [-0.04, -0.14, 0.14], [0.2, 0.17, 0.14]], 0.045, 12, 8), paper).build();
  },
  () => { const { k, p } = sheet(1.16, 0.84, '#33280f', '#8fd3ff', (c, w, h) => { c.fillStyle = paper; c.fillRect(0, 0, w, h); c.fillStyle = '#33280f'; c.fillRect(0, 0, w, 24); ['#ff5f57', '#ffbd2e', '#28c840'].forEach((t, i) => { c.fillStyle = t; c.beginPath(); c.arc(16 + i * 17, 12, 5, 0, 7); c.fill(); }); const g = c.createLinearGradient(0, 24, w, h); g.addColorStop(0, '#8a5cf6'); g.addColorStop(1, '#35c4e8'); c.fillStyle = g; c.fillRect(0, 24, w, h * 0.52); c.fillStyle = '#fff'; c.font = '800 34px "Anek Latin", sans-serif'; c.fillText('It’s live!', 18, 72); c.fillStyle = sun; c.beginPath(); c.roundRect(18, 86, 74, 20, 8); c.fill(); for (let i = 0; i < 3; i++) { c.fillStyle = ['#ffb01f', '#5fe0a0', '#ff5c86'][i]; c.beginPath(); c.roundRect(16 + i * 76, 134, 64, 36, 8); c.fill(); } }); return k.keep(p).build(); },
  () => new Kit().add('paint', new THREE.CylinderGeometry(0.4, 0.13, 0.62, 28, 1, true), '#ff5230', { x: 0.12, rz: -Math.PI / 2 }).add('matte', new THREE.CylinderGeometry(0.385, 0.12, 0.6, 28, 1, true).scale(-1, 1, 1), '#7a1a0c', { x: 0.125, rz: -Math.PI / 2 }).add('paint', new THREE.TorusGeometry(0.4, 0.035, 8, 30), paper, { x: 0.43, ry: Math.PI / 2 }).add('paint', rod(0.14, 0.3, 0.14, 20), paper, { x: -0.32, rz: Math.PI / 2 }).add('paint', ball(0.14, 16), sun, { x: -0.47 }).add('paint', box(0.1, 0.32, 0.1, 0.03), ink, { x: -0.28, y: -0.24, rz: 0.2 }).add('lamp', ball(0.07, 10), '#ffe9a8', { x: 0.2 }).build(),
];

export function* launch({ budget, portrait }: Ask): Generator<void, Built> {
  const set = new Scenery(), bx = -0.15, bw = 1.9, bh = 1.2, bd = 1.35;
  const k = new Kit(), card = '#e8b21a', dark = '#c98f0c';
  k.add('matte', box(bw, 0.06, bd, 0.02), dark, { y: 0.03 });
  for (const s of [-1, 1]) k.add('matte', box(0.06, bh, bd, 0.02), card, { x: s * (bw / 2 - 0.03), y: bh / 2 }).add('matte', box(bw, bh, 0.06, 0.02), s > 0 ? sun : dark, { y: bh / 2, z: s * (bd / 2 - 0.03) });
  k.add('matte', box(bw - 0.14, 0.02, bd - 0.14), '#3a2606', { y: bh - 0.42 });
  const label = painted(420, 200, 1, (c, w, h) => { c.fillStyle = sun; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.font = '800 64px "Anek Latin", sans-serif'; c.textAlign = 'center'; c.fillText('PostBuild', w / 2, 92); c.font = '620 30px "Anek Latin", sans-serif'; c.fillText('README in, launch kit out', w / 2, 138); });
  const lp = panel(1.5, 0.71, label, { y: 0.56, z: bd / 2 + 0.004 }); lp.userData.tone = ink; k.keep(lp);
  const crate = set.prop('box', k.build(), [bx, 0, 0], Math.floor(budget * 0.32));
  yield;
  const flapL = set.prop('flap', new Kit().add('matte', box(0.86, 0.05, bd - 0.04, 0.015).translate(-0.43, 0, 0), card).build(), [bx - bw / 2 + 0.03, bh, 0], Math.floor(budget * 0.05));
  const flapR = set.prop('flap', new Kit().add('matte', box(0.86, 0.05, bd - 0.04, 0.015).translate(0.43, 0, 0), card).build(), [bx + bw / 2 - 0.03, bh, 0], Math.floor(budget * 0.05));
  yield;
  const read = (() => { const { k: q, p } = sheet(0.72, 0.92, '#ffffff', '#ffffff', (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.font = '800 30px "Anek Latin", sans-serif'; c.fillText('README', 16, 44); bars(c, 16, 64, w - 34, 6, '#9aa3ad', 20); }); return q.keep(p).build(); })();
  const doc = set.prop('README', read, [-1.95, 1.9, 0.2], Math.floor(budget * 0.07));
  const items: Prop[] = [];
  for (const [i, make] of kinds.entries()) { yield; const m = make(); yield; items.push(set.prop(names[i], m, [0, 3, 0], Math.floor((budget * 0.42) / 5), { reach: 0.55 })); }
  yield;
  // The folder everything ends up in.
  const zip = (() => { const q = new Kit().add('paint', box(1.05, 0.78, 0.16, 0.05), '#35c4e8', { y: 0.39 }).add('paint', box(0.42, 0.16, 0.14, 0.04), '#1c93b8', { x: -0.28, y: 0.8, z: -0.01 }).add('steel', box(0.09, 0.8, 0.18, 0.02), '#f4d06a', { x: 0.26, y: 0.4 }); for (let i = 0; i < 7; i++) q.add('matte', box(0.13, 0.035, 0.19, 0.008), i % 2 ? '#7a5a12' : '#ffe9a8', { x: 0.26, y: 0.12 + i * 0.09 }); const a = painted(150, 80, 1.5, (c, w, h) => { c.fillStyle = '#35c4e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#04222c'; c.font = '800 54px "Anek Latin", sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('ZIP', w / 2, h / 2 + 4); }), p = panel(0.56, 0.3, a, { x: -0.16, y: 0.38, z: 0.083 }); p.userData.tone = '#04222c'; return q.keep(p).build(); })();
  const zx = portrait ? 1.85 : 2.05, folder = set.prop('ZIP', zip, [zx, 0, 0.75], Math.floor(budget * 0.08));
  const shine = spot('#ffe27a', 3.4, 0, true); shine.position.set(bx, bh, 0); set.extra(shine);

  type State = 'float' | 'in' | 'inside' | 'air' | 'caught' | 'kept';
  const st = items.map(() => ({ s: 'float' as State, t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  let phase: 'idle' | 'load' | 'shake' | 'throw' | 'won' = 'idle', t = 9, next = 0, queue: number[] = [], shake = 0, lid = 1, got = 0, dropped = 0, plump = 0, plumpV = 0;
  const begin = () => { if (phase !== 'idle' && phase !== 'won') return; phase = 'load'; t = 0; got = 0; dropped = 0; st.forEach((q, i) => { q.s = 'in'; q.t = -i * 0.12; [q.x, q.y, q.z] = [items[i].x, items[i].y, items[i].z]; }); bus.emit('whoosh'); bus.say('README in. Stand by to catch.'); };
  const grab = (i: number) => {
    const q = st[i];
    if (q.s === 'float') { plumpV -= 2; bus.emit('pop'); bus.say(phase === 'won' ? 'That kit is ready to launch.' : `The ${names[i]}. Press Launch and catch it for real.`); return; }
    if (q.s !== 'air') return;
    q.s = 'caught'; q.t = 0; [q.x, q.y, q.z] = [items[i].x, items[i].y, items[i].z]; got++;
    if (got < 5) { bus.emit('right'); bus.say(`Caught the ${names[i]}. ${5 - got} to go.`); }
  };
  return {
    pieces: set.pieces, groups: set.groups, bodies: set.bodies, props: set.props, debug: () => ({ phase }), foot: 0, still: true,
    frame: portrait ? { w: 5, h: 4.8, y: 2.05 } : { w: 5.8, h: 5.4, y: 2.1 }, floor: 0, yaw: 0.16, sway: 0.05, pitch: 0.15,
    halos: [{ x: bx, y: 1.3, z: 0.2, size: 2.6, color: '#ffd84a', power: 0.25 }],
    tick(live) {
      const { dt, time, calm } = live, on = calm && phase === 'idle' ? 0 : 1;
      t += dt;
      plumpV += (-plump * 180 - plumpV * 10) * dt; plump += plumpV * dt;
      if (phase === 'load' && t > 1.35) { phase = 'shake'; t = 0; bus.emit('pop'); }
      if (phase === 'shake' && t > 1.15) { phase = 'throw'; t = 0; next = 0; queue = shuffled([0, 1, 2, 3, 4]); plumpV += 7; live.thump(bx, 0, 1); }
      if (phase === 'throw') {
        next -= dt;
        if (next <= 0 && queue.length) {
          const i = queue.shift()!, q = st[i]; q.s = 'air'; q.t = 0; q.x = bx; q.y = 1; q.z = 0.1; q.vy = 5.3 + Math.random() * 0.5; q.vx = (Math.random() - 0.5) * 1.5; q.vz = 0.35; plumpV -= 5; next = 1.15; bus.emit('jump');
        }
      }
      shake = phase === 'shake' ? Math.min(1, t * 2) : shake * Math.exp(-dt * 8);
      const shut = phase === 'load' ? smooth((t - 1) * 4) : phase === 'shake' ? 1 : 0; lid += ((1 - shut) - lid) * Math.min(1, dt * 12);
      crate.squash = plump * 0.5 + shake * Math.sin(time * 41) * 0.05; crate.lean = 0; crate.turn = shake * Math.sin(time * 33) * 0.04; crate.x = bx + shake * Math.sin(time * 57) * 0.05; crate.y = shake * Math.abs(Math.sin(time * 27)) * 0.09;
      const up = bh * (1 + plump * 0.5) + crate.y, flap = on * Math.sin(time * 2) * 0.05;
      flapL.x = crate.x - bw / 2 + 0.03; flapR.x = crate.x + bw / 2 - 0.03; flapL.y = flapR.y = up; flapL.tip = lid * (0.45 + flap) - Math.PI * (1 - lid); flapR.tip = -lid * (0.45 - flap) + Math.PI * (1 - lid);
      const dive = phase === 'load' ? smooth(t / 0.9) : phase === 'shake' || phase === 'throw' ? 1 : 0;
      doc.x = -1.95 + (bx + 1.95) * dive; doc.y = 1.9 + Math.sin(Math.PI * dive) * 1.7 - dive * 1.2 + on * Math.sin(time * 1.5) * 0.06; doc.turn = 0.35 + dive * 5; doc.show = 1 - smooth((dive - 0.8) * 5);
      items.forEach((p, i) => {
        const q = st[i]; q.t += dt; p.show = 1;
        const a = (i / 5) * Math.PI * 2 + time * 0.35 * on, fx = bx + 0.1 + Math.cos(a) * 1.75, fz = Math.sin(a) * 0.75, fy = 3.0 + Math.sin(a * 2 + time) * 0.18;
        if (q.s === 'float') { const e = Math.min(1, dt * 4); p.x += (fx - p.x) * e; p.y += (fy - p.y) * e; p.z += (fz - p.z) * e; p.turn = Math.sin(time * 0.8 + i) * 0.35 * on; p.lean = 0; p.tip = 0; p.s = 1; }
        else if (q.s === 'in') { const e = smooth(q.t / 0.8); p.x = q.x + (bx - q.x) * e; p.y = q.y + (0.7 - q.y) * e + Math.sin(Math.PI * e) * 0.9; p.z = q.z * (1 - e); p.turn = e * 6; p.show = 1 - smooth((e - 0.75) * 4); if (q.t > 0.85) q.s = 'inside'; }
        else if (q.s === 'inside') p.show = 0;
        else if (q.s === 'air') {
          q.vy -= 4.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; p.x = q.x; p.y = q.y; p.z = q.z; p.turn = Math.sin(q.t * 2.4) * 0.5; p.tip = q.t * 1.2 * Math.sign(q.vx || 1) * 0.6; p.show = smooth(q.t * 5); p.s = 1.12;
          if (q.y < 0.45 && q.vy < 0) { q.s = 'inside'; queue.push(i); dropped++; live.thump(q.x, q.z, 0.7); bus.emit('land'); bus.say(`Dropped the ${names[i]}. It’s going round again.`); }
        } else if (q.s === 'caught') {
          const e = smooth(q.t / 0.6); p.x = q.x + (zx - q.x) * e; p.y = q.y + (0.7 - q.y) * e + Math.sin(Math.PI * e) * 0.8; p.z = q.z + (0.75 - q.z) * e; p.turn = e * 6; p.tip *= 1 - e; p.s = 1.12 - e * 0.5; p.show = 1 - smooth((e - 0.8) * 5);
          if (q.t > 0.62) { q.s = 'kept'; folder.squash = -0.35; if (got === 5 && phase === 'throw') { phase = 'won'; t = 0; bus.emit('win'); bus.say(dropped ? `Launch kit zipped, with ${dropped} dropped on the way.` : 'Launch kit zipped, nothing dropped.'); } }
        } else p.show = 0;
      });
      if (phase === 'won' && t > 1.6) st.forEach((q, i) => { if (q.s === 'kept') { q.s = 'float'; items[i].x = zx; items[i].y = 0.8; items[i].z = 0.7; } });
      folder.squash += (0 - folder.squash) * Math.min(1, dt * 7); folder.y = phase === 'won' && !calm ? Math.abs(Math.sin(t * 5)) * 0.35 * Math.exp(-t * 0.5) : 0; folder.turn = -0.3;
      (shine.material as THREE.SpriteMaterial).opacity = 0.1 + (phase === 'throw' ? 0.25 : 0) + shake * 0.5;
      set.pose(live);
    },
    hit(j) { const p = set.find(j), i = p ? items.indexOf(p) : -1; if (i >= 0) { grab(i); return 'solid'; } if (p === crate || p === doc || p === flapL || p === flapR) { begin(); if (phase === 'throw') plumpV -= 2; return 'solid'; } return p ? 'solid' : undefined; },
    call(what) { if (what === 'play') begin(); },
  };
}
