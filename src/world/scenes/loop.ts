import * as THREE from 'three';
import { bus } from '../events';
import { ball, box, Kit, painted, panel, pipe, rod, turned } from '../models/kit';
import type { Ask, Built } from '../objects';
import { Scenery, smooth, spot, type Prop } from './set';

/** Afterloop: a ball goes round and round. One small step at a time, there's a way out. */
const R = 1.62, CY = 2.05, GATE = -0.62; // where the loop opens, lower right

export function* loop({ budget, portrait }: Ask): Generator<void, Built> {
  const set = new Scenery(), cx = portrait ? -0.75 : -0.9, dark = '#0f5a57', mint = '#8ff0dd', gold = '#ffd36b';
  // The loop: a channel standing on its edge, with a piece missing.
  const open = 0.3, arc = (r: number, z: number, thick: number, from = GATE + open, to = GATE - open + Math.PI * 2, n = 72) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z); })), n * 2, thick, 9);
  const k = new Kit().add('paint', arc(R + 0.26, 0, 0.1), '#1d8f88').add('paint', arc(R + 0.2, 0.2, 0.06), mint).add('paint', arc(R + 0.2, -0.2, 0.06), mint).add('matte', arc(R + 0.31, 0, 0.07), dark);
  for (let i = 0; i < 26; i++) { const a = GATE + open + 0.12 + (i * (Math.PI * 2 - open * 2 - 0.24)) / 25; k.add('lamp', ball(0.032, 8), i % 2 ? '#d9fff6' : gold, { x: Math.cos(a) * (R + 0.27), y: Math.sin(a) * (R + 0.27), z: 0.24 }); }
  yield;
  const hoop = k.build();
  yield;
  const ring = set.prop('loop', hoop, [cx, CY, 0], Math.floor(budget * 0.4));
  yield;
  const f = new Kit();
  for (const s of [-1, 1]) f.add('matte', pipe([[s * 0.95, 0.05, 0.42 * 0.6], [s * 0.7, 0.5, 0.2], [s * 0.52, 0.42, 0]], 0.07, 10, 8), '#b9793f').add('matte', pipe([[s * 0.95, 0.05, -0.42 * 0.6], [s * 0.7, 0.5, -0.2], [s * 0.52, 0.42, 0]], 0.07, 10, 8), '#b9793f');
  f.add('matte', box(2.3, 0.1, 0.9, 0.04), '#8a5a35', { y: 0.05 });
  set.prop('stand', f.build(), [cx, 0, 0], Math.floor(budget * 0.08));
  yield;
  // The gate, which gives a little with every step.
  const gate = set.prop('gate', new Kit().add('paint', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const a = GATE - open + (i * open * 2) / 8; return new THREE.Vector3(Math.cos(a) * (R + 0.26) - Math.cos(GATE - open) * (R + 0.26), Math.sin(a) * (R + 0.26) - Math.sin(GATE - open) * (R + 0.26), 0); })), 18, 0.12, 9), '#ff7a5a').build(), [cx + Math.cos(GATE - open) * (R + 0.26), CY + Math.sin(GATE - open) * (R + 0.26), 0], Math.floor(budget * 0.04));
  // Five stones, one for each step, down to a pot.
  const px = portrait ? 1.95 : 2.35, exit = [cx + Math.cos(GATE) * R, CY + Math.sin(GATE) * R] as const;
  const stone = (i: number) => {
    const t = (i + 0.6) / 5.4, x = exit[0] + 0.12 + (px - 0.35 - exit[0]) * t, y = 0.16 + (exit[1] - 0.35) * (1 - t) ** 1.25;
    const art = painted(80, 80, 1.5, (c, w, h) => { c.fillStyle = '#fff3dc'; c.fillRect(0, 0, w, h); c.fillStyle = dark; c.font = '800 60px "Anek Latin", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), w / 2, h / 2 + 5); });
    const q = new Kit().add('paint', box(0.36, y, 0.7, 0.03).translate(0, -y / 2, 0), ['#2f9c95', '#35ab9c', '#46bba6', '#62ccb3', '#84dec4'][i]).add('paint', box(0.4, 0.07, 0.76, 0.02), '#fff3dc');
    const p = panel(0.22, Math.min(0.22, y * 0.8), art, { y: -Math.min(0.2, y * 0.5), z: 0.353 }); p.userData.tone = '#fff3dc';
    return set.prop(`step${i}`, q.keep(p).build(), [x, y, 0], Math.floor((budget * 0.2) / 5));
  };
  const stones: Prop[] = [];
  for (let i = 0; i < 5; i++) { stones.push(stone(i)); if (i % 2) yield; }
  const pot = new Kit().add('matte', turned([[0, 0], [0.24, 0], [0.33, 0.42], [0.38, 0.42], [0.38, 0.52], [0.3, 0.52], [0.28, 0.45], [0, 0.45]], 28), '#b4532e').add('matte', turned([[0, 0.46], [0.29, 0.46]], 20), '#3a2118');
  set.prop('pot', pot.build(), [px, 0, 0], Math.floor(budget * 0.06));
  yield;
  const plant = new Kit().add('paint', pipe([[0, 0, 0], [0.04, 0.35, 0], [-0.03, 0.75, 0], [0, 1.1, 0]], 0.035, 16, 7), '#3fae55');
  for (const [y, s] of [[0.32, 1], [0.52, -1], [0.72, 1]] as const) plant.add('paint', ball(0.2, 12), '#57c063', { x: s * 0.2, y, s: [1, 0.24, 0.5], rz: s * 0.55 });
  for (let i = 0; i < 9; i++) plant.add('paint', ball(0.15, 10), i % 2 ? '#ff8a2a' : '#ffb01f', { x: Math.cos(i * 0.698) * 0.2, y: 1.2 + Math.sin(i * 0.698) * 0.2, s: [1, 1, 0.45] });
  plant.add('lamp', ball(0.12, 12), '#ffe9a8', { y: 1.2, z: 0.06 });
  const flower = set.prop('plant', plant.build(), [px, 0.46, 0], Math.floor(budget * 0.12), { reach: 0.4 });
  yield;
  const orb = set.prop('ball', new Kit().add('paint', ball(0.2, 20), '#ff7a5a').add('lamp', new THREE.TorusGeometry(0.2, 0.02, 6, 24), '#ffe9c0').add('lamp', new THREE.TorusGeometry(0.2, 0.02, 6, 24), '#ffe9c0', { ry: Math.PI / 2 }).build(), [cx + R, CY, 0], Math.floor(budget * 0.04), { reach: 0.5 });
  const shine = spot('#ff9a6a', 1.5, 0.6, true), trail = Array.from({ length: 9 }, (_, i) => spot('#ff9a6a', 0.5 - i * 0.045, 0.32 - i * 0.03, true));
  const zone = spot(mint, 1.1, 0.5, true); zone.position.set(...exit, 0.1); set.extra(shine, zone, ...trail);

  let a = 1.2, speed = 2.5, steps = 0, playing = false, free = 0, bump = 0, bloom = 0.35, twirl = 0, laps = 0; const put = [9, 9, 9, 9, 9];
  const far = () => Math.abs(((a - GATE + Math.PI * 5) % (Math.PI * 2)) - Math.PI);
  const step = () => {
    if (free > 0) { free = 0; steps = 0; laps = 0; playing = true; a = 1.2; put.fill(9); bus.emit('whoosh'); bus.say('Round again. That happens, and it’s fine.'); return; }
    if (!playing) { playing = true; steps = 0; bus.emit('pop'); bus.say('Press as the ball passes the glow. One small step each time.'); return; }
    if (far() > 0.62) { bump = 0.6; bus.emit('wrong'); bus.say('Not yet. Wait for it to come round.'); return; }
    put[steps] = 0; steps++; bump = 1;
    if (steps === 5) { bus.emit('right'); bus.say('Five steps. The next time round, it keeps going.'); return; }
    bus.emit('right'); bus.say(['One step. That’s the hard one.', 'Two. It’s starting to give.', 'Three. More than half way.', 'Four. Nearly out.'][steps - 1]);
  };
  const path = (t: number): [number, number] => { // Over the stones, one hop each, then a last one to the pot.
    const pts: [number, number][] = [[...exit], ...stones.map((s) => [s.home[0], s.home[1] + 0.24] as [number, number]), [px, 1.72]], u = Math.min(pts.length - 1.001, t), i = Math.floor(u), f = u - i, p = pts[i], q = pts[i + 1];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f + Math.sin(Math.PI * f) * (i === pts.length - 2 ? 0.7 : 0.3)];
  };
  return {
    pieces: set.pieces, groups: set.groups, bodies: set.bodies, props: set.props, debug: () => ({ steps, far: far(), free }), foot: 0, still: true,
    frame: portrait ? { w: 5.4, h: 4.9, y: 2.05 } : { w: 6, h: 5, y: 2.05 }, floor: 0, yaw: -0.12, sway: 0.08, pitch: 0.13,
    halos: [{ x: cx, y: CY, z: -0.3, size: 5, color: '#3fd0c0', power: 0.16 }],
    tick(live) {
      const { dt, calm, time } = live, go = calm && !playing && free === 0 ? 0 : 1;
      bump *= Math.exp(-dt * 5); twirl += dt * go;
      let x = 0, y = 0;
      if (free > 0) {
        const was = free; free += dt * 2.3; [x, y] = path(free - 0.001);
        if (Math.floor(was) !== Math.floor(free) && free < 6.5) { const s = stones[Math.floor(free) - 1]; if (s) s.squash = -0.3; bus.emit('pop'); }
        if (was < 6 && free >= 6) { bus.emit('win'); bus.say('Out of the loop, five small steps at a time.'); live.thump(px, 0, 1); playing = false; }
        if (free > 6) { y = 1.72 + Math.abs(Math.sin((free - 6) * 1.6)) * 0.25; x = px; }
      } else {
        const before = far(); a -= speed * dt * go * (0.82 + 0.28 * Math.cos(a - 0.2) * -1); if (a < -Math.PI * 2) { a += Math.PI * 2; laps++; }
        x = cx + Math.cos(a) * R; y = CY + Math.sin(a) * R;
        if (steps === 5 && put[4] > 0.5 && before > 0.1 && far() <= 0.1) free = 0.001;
      }
      orb.x = x; orb.y = y; orb.tip = free > 0 ? -free * 3 : a * 7; orb.turn = 0.5;
      orb.s = 1 + bump * 0.25;
      shine.position.set(x, y, 0.1);
      trail.forEach((s, i) => { if (free > 0) { const [tx, ty] = free < 6 ? path(Math.max(0, free - 0.1 * (i + 1))) : [x, y]; s.position.set(tx, ty, 0); } else { const b = a + (i + 1) * 0.12; s.position.set(cx + Math.cos(b) * R, CY + Math.sin(b) * R, 0); } });
      const close = playing && free === 0 && steps < 5 ? 1 : 0; (zone.material as THREE.SpriteMaterial).opacity = close * (far() < 0.62 ? 0.95 : 0.3 + 0.12 * Math.sin(time * 5)); zone.scale.setScalar(1.15 + (far() < 0.62 ? 0.5 : 0) * close);
      gate.tip = -(steps / 5) * 1.9 - bump * 0.12; gate.squash = 0;
      stones.forEach((s, i) => { put[i] += dt; const inn = i < steps, e = inn ? smooth(put[i] / 0.5) : 0; s.y = s.home[1] - (1 - e) * (s.home[1] + 0.12); s.squash += (0 - s.squash) * Math.min(1, dt * 8) ; s.show = 0.001 + e; if (s.show > 1) s.show = 1; if (inn && put[i] < 0.05) s.squash = 0.4; });
      const grown = 0.4 + steps * 0.08 + (free > 6 ? 0.55 : 0); bloom += (grown - bloom) * Math.min(1, dt * 4); flower.s = bloom; flower.tip = go * Math.sin(time * 1.6) * 0.05; flower.turn = free > 6 ? Math.sin(time * 3) * 0.3 * go : 0;
      ring.squash = bump * 0.04; ring.lean = 0;
      set.pose(live);
    },
    hit(j) { const p = set.find(j); if (!p) return undefined; if (p.name === 'plant' || p.name === 'pot') { flower.squash = 0.3; bus.emit('pop'); bus.say('It grows a little with every step.'); return 'solid'; } step(); return 'solid'; },
    call(what) { if (what === 'play') step(); },
  };
}
