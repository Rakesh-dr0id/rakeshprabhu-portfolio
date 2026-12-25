import * as THREE from 'three';
import { bus } from '../events';
import { ball, box, Kit, painted, pipe, rod, slab, turned } from '../models/kit';
import { blocksOfPaint } from '../models/blocks';
import type { Ask, Built, Live } from '../objects';
import { Scenery, shuffled, smooth, spot, type Prop } from './set';

/** Lanternfall: four leather puppets dance on a lit cloth, and one of them is out of step. */
const BEAT = 0.6, SX = 4.3, SY = 2.55, Y0 = 0.86;
type Who = 'drummer' | 'dancer' | 'fisherman' | 'farmer';
const who: Who[] = ['drummer', 'dancer', 'fisherman', 'farmer'];
const tones: Record<Who, [string, string, string]> = { drummer: ['#c8202f', '#ffb52e', '#1c6b58'], dancer: ['#0e8f86', '#ff5c86', '#ffd23f'], fisherman: ['#2456a8', '#ff8a2a', '#f3e2b8'], farmer: ['#3f8a2c', '#ffd23f', '#c8202f'] };

/** Cut leather: a filled shape with a dark edge, punched full of small holes. */
function hide(w: number, h: number, draw: (c: CanvasRenderingContext2D, part: (col: string, f: () => void) => void, punch: (x: number, y: number, r: number) => void) => void) {
  const cv = document.createElement('canvas'), k = 150; cv.width = w * k; cv.height = h * k;
  const c = cv.getContext('2d', { willReadFrequently: true })!; c.scale(k, k); c.lineJoin = c.lineCap = 'round';
  const part = (col: string, f: () => void) => { c.beginPath(); f(); c.fillStyle = col; c.fill(); c.strokeStyle = '#2a0d10'; c.lineWidth = 0.028; c.stroke(); };
  const punch = (x: number, y: number, r: number) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); };
  draw(c, part, punch);
  return cv;
}
function face(c: CanvasRenderingContext2D, part: (col: string, f: () => void) => void, punch: (x: number, y: number, r: number) => void, x: number, y: number, skin: string) {
  // In profile, with one big eye, the way the leather ones are cut.
  part(skin, () => { c.moveTo(x - 0.17, y - 0.16); c.quadraticCurveTo(x + 0.06, y - 0.25, x + 0.15, y - 0.09); c.lineTo(x + 0.25, y + 0.03); c.lineTo(x + 0.15, y + 0.06); c.quadraticCurveTo(x + 0.17, y + 0.17, x + 0.03, y + 0.2); c.lineTo(x - 0.14, y + 0.17); c.closePath(); });
  part('#fff6e2', () => c.ellipse(x + 0.05, y - 0.04, 0.066, 0.04, 0.1, 0, 7)); punch(x + 0.065, y - 0.04, 0.02);
}
function bodyOf(name: Who): HTMLCanvasElement {
  const [a, b, d] = tones[name], skin = '#a8552b';
  return hide(1.0, 2.0, (c, part, punch) => {
    const legs = (cloth: string, wide: number) => { for (const s of [-1, 1]) { part(skin, () => c.roundRect(0.5 + s * 0.15 - 0.05, 1.55, 0.1, 0.34, 0.03)); part(skin, () => c.ellipse(0.55 + s * 0.15, 1.9, 0.1, 0.042, 0, 0, 7)); } part(cloth, () => { c.moveTo(0.33, 1.08); c.lineTo(0.67, 1.08); c.lineTo(0.5 + wide, 1.66); c.quadraticCurveTo(0.5, 1.74, 0.5 - wide, 1.66); c.closePath(); }); for (let i = 0; i < 6; i++) punch(0.5 - wide * 0.75 + (i * wide * 1.5) / 5, 1.58, 0.017); for (let i = 0; i < 4; i++) punch(0.41 + i * 0.06, 1.2, 0.014); };
    const torso = (col: string) => { part(col, () => { c.moveTo(0.34, 0.62); c.quadraticCurveTo(0.5, 0.56, 0.66, 0.62); c.lineTo(0.64, 1.12); c.lineTo(0.36, 1.12); c.closePath(); }); for (let i = 0; i < 3; i++) for (let q = 0; q < 3; q++) punch(0.43 + q * 0.07, 0.74 + i * 0.12, 0.015); };
    if (name === 'drummer') { legs(b, 0.25); torso(a); part(d, () => c.roundRect(0.18, 1.0, 0.64, 0.3, 0.09)); part('#f3e2b8', () => c.ellipse(0.2, 1.15, 0.06, 0.15, 0, 0, 7)); part('#f3e2b8', () => c.ellipse(0.8, 1.15, 0.06, 0.15, 0, 0, 7)); for (let i = 0; i < 4; i++) punch(0.35 + i * 0.1, 1.15, 0.022); face(c, part, punch, 0.5, 0.4, skin); part(b, () => { c.moveTo(0.3, 0.3); c.quadraticCurveTo(0.34, 0.08, 0.52, 0.1); c.quadraticCurveTo(0.7, 0.12, 0.67, 0.29); c.closePath(); }); part(a, () => c.ellipse(0.3, 0.27, 0.07, 0.1, 0.5, 0, 7)); }
    if (name === 'dancer') { legs(a, 0.36); torso(b); part(d, () => c.roundRect(0.33, 1.05, 0.34, 0.08, 0.03)); face(c, part, punch, 0.5, 0.4, skin); part('#1d1014', () => { c.ellipse(0.4, 0.33, 0.16, 0.17, 0, 0, 7); }); face(c, part, punch, 0.52, 0.4, skin); part('#1d1014', () => { c.moveTo(0.33, 0.24); c.quadraticCurveTo(0.5, 0.08, 0.66, 0.29); c.quadraticCurveTo(0.5, 0.24, 0.33, 0.3); }); part('#1d1014', () => { c.moveTo(0.3, 0.38); c.quadraticCurveTo(0.16, 0.7, 0.26, 1.02); c.lineTo(0.31, 1.0); c.quadraticCurveTo(0.26, 0.7, 0.37, 0.48); }); for (let i = 0; i < 5; i++) part(i % 2 ? '#fff6e2' : '#ff8a12', () => c.arc(0.35 - i * 0.02, 0.2 + i * 0.05, 0.035, 0, 7)); }
    if (name === 'fisherman') { legs(d, 0.23); torso(a); face(c, part, punch, 0.5, 0.42, skin); part(b, () => { c.moveTo(0.18, 0.32); c.quadraticCurveTo(0.5, 0.0, 0.84, 0.32); c.quadraticCurveTo(0.5, 0.25, 0.18, 0.32); }); for (let i = 0; i < 4; i++) punch(0.38 + i * 0.08, 0.215, 0.014); part('#c9d6dc', () => { c.ellipse(0.79, 1.25, 0.07, 0.15, 0, 0, 7); c.moveTo(0.72, 1.44); c.lineTo(0.79, 1.36); c.lineTo(0.86, 1.44); c.closePath(); }); punch(0.79, 1.16, 0.016); }
    if (name === 'farmer') { legs('#fff6e2', 0.26); torso(a); part(b, () => { c.moveTo(0.38, 0.6); c.lineTo(0.48, 0.58); c.lineTo(0.62, 1.12); c.lineTo(0.52, 1.14); c.closePath(); }); face(c, part, punch, 0.5, 0.42, skin); part('#fff6e2', () => { c.moveTo(0.42, 0.52); c.quadraticCurveTo(0.62, 0.5, 0.68, 0.55); c.quadraticCurveTo(0.55, 0.62, 0.42, 0.56); }); part(d, () => { c.ellipse(0.47, 0.22, 0.21, 0.12, -0.12, 0, 7); }); part(b, () => c.ellipse(0.45, 0.17, 0.15, 0.07, -0.1, 0, 7)); }
  });
}
/** An arm, hung from the shoulder at the top of the picture. */
const armOf = (name: Who) => hide(0.34, 0.86, (c, part, punch) => {
  const [, b] = tones[name];
  part('#a8552b', () => c.roundRect(0.12, 0.06, 0.1, 0.6, 0.045)); part(b, () => c.roundRect(0.09, 0.05, 0.16, 0.2, 0.05)); part('#a8552b', () => c.ellipse(0.17, 0.72, 0.075, 0.1, 0, 0, 7)); punch(0.17, 0.12, 0.018); part('#ffd23f', () => c.roundRect(0.105, 0.55, 0.13, 0.05, 0.015));
});

const leather = (cv: HTMLCanvasElement, w: number, h: number) => {
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.55 }));
  return m;
};

export function* puppets({ budget, portrait }: Ask): Generator<void, Built> {
  const set = new Scenery(), k = new Kit(), red = '#9c1f38', gold = '#f0a92a';
  // The booth: posts, a painted skirt, a scalloped roof.
  for (const s of [-1, 1]) {
    k.add('paint', rod(0.1, 3.9, 0.085, 16), red, { x: s * 2.42, y: 1.95 }).add('paint', ball(0.16, 14), gold, { x: s * 2.42, y: 3.98 });
    for (let i = 0; i < 6; i++) k.add('paint', new THREE.TorusGeometry(0.105, 0.03, 8, 18), i % 2 ? gold : '#0f8b8d', { x: s * 2.42, y: 0.95 + i * 0.5, rx: Math.PI / 2 });
    for (let i = 0; i < 4; i++) k.add('matte', pipe([[s * (2.3 - i * 0.05), 3.4, 0.1 + i * 0.02], [s * (2.1 - i * 0.1), 2.7, 0.16], [s * (2.24 - i * 0.03), 1.9, 0.12], [s * (2.26 - i * 0.04), 0.9, 0.12]], 0.085, 16, 7), i % 2 ? red : '#c32b49');
  }
  k.add('matte', box(5.1, 0.76, 0.5, 0.04), '#7c1440', { y: 0.38 }).add('paint', box(5.24, 0.1, 0.66, 0.03), gold, { y: 0.79 }).add('paint', box(5.1, 0.24, 0.3, 0.03), red, { y: 3.62 });
  for (let i = 0; i < 12; i++) k.add('matte', slab(new THREE.Shape([new THREE.Vector2(-0.215, 0), new THREE.Vector2(0.215, 0), new THREE.Vector2(0.16, -0.24), new THREE.Vector2(0, -0.34), new THREE.Vector2(-0.16, -0.24)]), 0.05, 0.012, 4), i % 2 ? gold : '#0f8b8d', { x: -2.365 + i * 0.43, y: 3.52, z: 0.2 }).add('lamp', ball(0.035, 8), '#ffe9a8', { x: -2.365 + i * 0.43, y: 3.15, z: 0.21 });
  for (let i = 0; i < 9; i++) k.add('paint', box(0.36, 0.36, 0.04, 0.02), i % 2 ? '#ffb52e' : '#0f8b8d', { x: -2.0 + i * 0.5, y: 0.38, z: 0.25, rz: Math.PI / 4 }).add('paint', ball(0.07, 10), '#ffe9c0', { x: -2.0 + i * 0.5, y: 0.38, z: 0.28 });
  yield;
  const booth = k.build();
  yield;
  set.prop('booth', booth, [0, 0, 0], Math.floor(budget * 0.4));
  yield;

  // The cloth, lit from behind.
  const cloth = painted(SX * 100, SY * 100, 1, (c, w, h) => { const g = c.createRadialGradient(w / 2, h * 0.46, 10, w / 2, h / 2, w * 0.62); g.addColorStop(0, '#fff3cf'); g.addColorStop(0.35, '#ffd485'); g.addColorStop(0.75, '#ef8f3e'); g.addColorStop(1, '#7c2c1c'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 0.05; c.strokeStyle = '#5a2010'; for (let i = 0; i < h; i += 3) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } });
  const lit = new THREE.MeshBasicMaterial({ map: cloth, fog: false }), screen = new THREE.Mesh(new THREE.PlaneGeometry(SX, SY), lit); screen.position.set(0, Y0 + SY / 2, -0.06);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(SX + 0.4, SY + 0.2), new THREE.MeshStandardMaterial({ color: '#4a1524', roughness: 0.9 })); back.position.set(0, Y0 + SY / 2, -0.1); back.rotation.y = Math.PI;
  const glow = spot('#ff9a3a', 7, 0.35, true); glow.position.set(0, 2.1, 0.3);
  set.extra(screen, back, glow);
  // The lantern that lights it, hung in front where you can swing it.
  const l = new Kit().add('steel', turned([[0, 0.62], [0.05, 0.6], [0.24, 0.44], [0.26, 0.4], [0, 0.4]], 24), '#e2a13a').add('steel', turned([[0, 0], [0.2, 0], [0.24, 0.05], [0.18, 0.1], [0, 0.1]], 24), '#e2a13a').add('lamp', turned([[0, 0.1], [0.07, 0.14], [0.085, 0.2], [0.03, 0.33], [0, 0.37]], 14), '#ffe08a').add('glass', turned([[0.17, 0.1], [0.2, 0.24], [0.17, 0.4]], 20), '#fff').add('steel', new THREE.TorusGeometry(0.1, 0.015, 6, 18), '#e2a13a', { y: 0.7 });
  for (let i = 0; i < 4; i++) l.add('steel', rod(0.012, 0.32, 0.012, 6), '#e2a13a', { x: Math.cos(i * 1.57 + 0.78) * 0.2, y: 0.25, z: Math.sin(i * 1.57 + 0.78) * 0.2 });
  const hung = new THREE.Group(), body = l.build(); body.position.y = -0.8; hung.add(body);
  const lamp = set.prop('lantern', hung, [0, 4.35, 0.75], Math.floor(budget * 0.08), { reach: 0.45 });
  const flare = spot('#ffd28a', 1.7, 0.7, true); set.extra(flare);

  yield;
  // The players: a body, two arms on rods.
  const X = [-1.5, -0.5, 0.5, 1.5], bw = 1.0, bh = 2.0, scale = 0.98;
  const make = (n: Who, i: number) => {
    const cb = bodyOf(n), ca = armOf(n), step = budget > 3000 ? 0.085 : 0.105, foot: [number, number, number] = [X[i], Y0 + 0.06, 0.06];
    const g = new THREE.Group(), m = leather(cb, bw, bh); m.position.y = bh / 2; g.add(m);
    const body = set.prop(n, g, foot, 0, { reach: 0.42, blocks: blocksOfPaint(cb, bw, bh, step).map((p) => ({ ...p, y: p.y + bh / 2 })) });
    const arms = [-1, 1].map((s) => { const a = new THREE.Group(), am = leather(ca, 0.34, 0.86); am.position.y = -0.31; a.add(am); return set.prop(n, a, [X[i] + s * 0.15, Y0 + 0.06 + 1.3, s > 0 ? 0.12 : 0.03], 0, { reach: 0.42, blocks: blocksOfPaint(ca, 0.34, 0.86, step).map((p) => ({ ...p, y: p.y - 0.31 })) }); });
    return { n, body, arms, hop: 0, hopV: 0, spin: 0, seat: i };
  };
  const cast: ReturnType<typeof make>[] = [];
  for (const [i, n] of who.entries()) { cast.push(make(n, i)); yield; }
  const seats = [0, 1, 2, 3];
  let round = 0, liar = -1, state: 'idle' | 'play' | 'shown' | 'won' = 'idle', t = 0, dim = 0, caught = -1, slide = 9, seen = 0, swing = 0, swingV = 0;
  const old = [0, 1, 2, 3];
  const deal = () => { seats.forEach((s, i) => (old[i] = s)); shuffled(seats).forEach((s, i) => (seats[i] = s)); slide = 0; liar = Math.floor(Math.random() * 4); state = 'play'; t = 0; bus.emit('whoosh'); };
  const lines = ['One of the four is lying. Watch the hands.', 'Another liar, and this one’s better. Watch the feet.', 'Last one, and it’s only half a beat late. Listen with your eyes.'];
  const begin = () => { if (state === 'play') { bus.say(lines[round]); return; } round = 0; caught = -1; deal(); bus.say(lines[0]); };
  const accuse = (i: number, live: Live) => {
    const a = cast[i];
    if (state !== 'play') { a.hopV = 3.6; a.spin = 1; bus.emit('letter'); bus.say(`The ${a.n}. ${['Loud on purpose.', 'Never misses a beat. Usually.', 'Says the fish was this big.', 'Up before everybody.'][i]}`); return; }
    if (slide < 0.7) return;
    if (i !== liar) { dim = 1; a.hopV = 2.4; bus.emit('wrong'); bus.say(`Not the ${a.n}. Look again.`); return; }
    caught = i; a.hopV = 5; a.spin = 3; live.thump(a.body.x, 0.4, 0.8); round++; t = 0; seen++;
    if (round === 3) { state = 'won'; liar = -1; bus.emit('win'); bus.say(`The ${a.n} it was. Three liars found, and the light is safe.`); return; }
    state = 'shown'; bus.emit('right'); bus.say(`It was the ${a.n}!`);
  };
  return {
    pieces: set.pieces, groups: set.groups, bodies: set.bodies, props: set.props, debug: () => ({ liar: state === 'play' && slide > 0.7 ? who[liar] : null, round }), foot: 0, still: true,
    frame: portrait ? { w: 5.2, h: 4.8, y: 2.1 } : { w: 5.9, h: 5, y: 2.1 }, floor: 0, yaw: 0, sway: 0.07, pitch: 0.1,
    halos: [{ x: 0, y: 2.1, z: 0.4, size: 6, color: '#ff8d2e', power: 0.22 }],
    tick(live) {
      const { dt, time } = live, still = live.calm && state !== 'play', beat = (time / BEAT) * Math.PI;
      t += dt; slide += dt; dim *= Math.exp(-dt * 1.6);
      if (state === 'shown' && t > 2.1) { deal(); bus.say(lines[round]); }
      const sl = smooth(slide / 0.7);
      cast.forEach((a, i) => {
        const x = X[old[i]] + (X[seats[i]] - X[old[i]]) * sl, lie = i === liar && state === 'play' && slide > 0.7;
        const hands = beat + (lie ? [Math.PI, Math.PI * 0.15, Math.PI * 0.5][round] : 0), feet = beat + (lie && round > 0 ? [0, Math.PI * 0.5, Math.PI * 0.5][round] : 0);
        a.hopV -= 14 * dt; a.hop += a.hopV * dt; if (a.hop < 0) { a.hop = 0; a.hopV = 0; }
        a.spin = Math.max(0, a.spin - dt * 2.2);
        const bob = still ? 0 : Math.abs(Math.sin(feet)) * 0.13, tilt = still ? 0 : Math.sin(feet) * 0.07, w = Math.cos(a.spin * Math.PI * 2);
        const b = a.body; b.x = x; b.y = Y0 + 0.06 + bob + a.hop * 0.4; b.lean = 0; b.tip = tilt; b.turn = Math.acos(Math.max(-1, Math.min(1, w))) * (a.spin > 0 ? 1 : 0); b.s = scale;
        a.arms.forEach((p, q) => { const s = q ? 1 : -1, lift = still ? 0.5 : 0.95 + Math.sin(hands + (q ? 0 : Math.PI)) * 0.85; p.x = x + Math.cos(b.turn) * s * 0.15 - Math.sin(tilt) * 1.28; p.y = b.y + 1.27; p.tip = s * lift + tilt; p.turn = b.turn; p.s = scale; });
        const guilty = state !== 'play' && i === caught && (state === 'shown' || t < 2.5);
        for (const p of [a.body, ...a.arms]) p.model.traverse((o) => { if (o instanceof THREE.Mesh) ((o.material as THREE.MeshStandardMaterial).emissive.set(guilty ? '#ff5a3a' : '#ffffff'), (o.material as THREE.MeshStandardMaterial).emissiveIntensity = guilty ? 1.3 : 0.55 - dim * 0.4); });
      });
      swingV += (-swing * 14 - swingV * 0.5) * dt + (still ? 0 : Math.sin(time * 3.7) * 0.02); swing += swingV * dt; swing = Math.max(-1, Math.min(1, swing));
      lamp.tip = swing; lamp.squash = 0;
      const flick = 0.92 + 0.08 * Math.sin(time * 13) * Math.sin(time * 7.1), k = (1 - dim * 0.75) * flick;
      lit.color.setScalar(1.12 * k); (glow.material as THREE.SpriteMaterial).opacity = 0.3 * k;
      flare.position.set(Math.sin(swing) * 0.55, 4.35 - Math.cos(swing) * 0.55, 0.78); (flare.material as THREE.SpriteMaterial).opacity = 0.75 * k;
      set.pose(live);
    },
    hit(j, live) {
      const p = set.find(j); if (!p) return undefined;
      if (p === lamp) { swingV += 5; dim = 0.8; bus.emit('pop'); return 'solid'; }
      const i = cast.findIndex((a) => a.body === p || a.arms.includes(p as Prop)); if (i >= 0) { accuse(i, live); return 'solid'; }
      return 'yes';
    },
    call(what) { if (what === 'play') begin(); },
  };
}
