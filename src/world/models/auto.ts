import * as THREE from 'three';
import { paint, paints } from '@/play/paint';
import { ball, box, Kit, painted, panel, pipe, rod, shaped, slab, turned } from './kit';
import { head } from './village';
import { realDriver, rickshaw } from './rickshaw';

/** An auto-rickshaw, front towards +x, wheels on y = 0. Same size and place as the block one. */
export interface AutoModel { real?: boolean; /** 0 the simple one, 1 the detailed one, 2 with the detailed driver too. */ grade: number; flames: THREE.Group; body: THREE.Group; wheels: { mesh: THREE.Object3D; front: boolean; r: number }[] }

const yellow = '#ffc800', black = '#17151b', green = '#0f8f52', maroon = '#8f1f34', chrome = '#e6edf2';

function tyre() {
  const k = new Kit();
  k.add('matte', new THREE.TorusGeometry(0.215, 0.082, 12, 28), '#15151a');
  k.add('steel', turned([[0, -0.05], [0.09, -0.055], [0.12, -0.035], [0.165, -0.05], [0.175, 0], [0.165, 0.05], [0.12, 0.035], [0.09, 0.055], [0, 0.05]], 24), chrome, { rx: Math.PI / 2 });
  for (let i = 0; i < 6; i++) k.add('matte', box(0.03, 0.07, 0.115, 0.012), '#2b2a31', { x: Math.cos(i * 1.047) * 0.115, y: Math.sin(i * 1.047) * 0.115, rz: i * 1.047 });
  k.add('paint', ball(0.04, 10), '#f2145a', { s: [1, 1, 1.6] });
  return k.build();
}

/** The simple driver, for when the detailed one hasn't arrived. */
function driver(k: Kit) {
  const khaki = '#b98f4e', skin = '#b8764a';
  k.add('matte', shaped(new THREE.CapsuleGeometry(0.135, 0.26, 5, 14), (p) => { p.x *= 0.78; p.z *= 1 + Math.max(0, p.y) * 0.5; }), khaki, { x: 0.13, y: 0.87, rz: -0.05 });
  for (let i = 0; i < 3; i++) k.add('matte', ball(0.01, 6), '#5a3a1c', { x: 0.245, y: 0.8 + i * 0.08 });
  k.add('matte', box(0.012, 0.07, 0.075, 0.004), '#a67d40', { x: 0.24, y: 0.95, z: -0.07 }).add('matte', rod(0.045, 0.1, 0.045, 10), skin, { x: 0.15, y: 1.13 });
  k.add('matte', new THREE.TorusGeometry(0.075, 0.024, 8, 18), '#d8344f', { x: 0.15, y: 1.1, rx: Math.PI / 2 }).add('matte', pipe([[0.21, 1.09, 0.03], [0.255, 1.0, 0.045], [0.25, 0.92, 0.04]], 0.02, 8, 6), '#d8344f');
  head(k, { skin, hair: '#17100c', style: 'short', moustache: true }, { x: 0.17, y: 1.285, ry: Math.PI / 2, s: 0.94 });
  for (const s of [-1, 1]) {
    k.add('matte', ball(0.062, 10), khaki, { x: 0.13, y: 1.02, z: s * 0.155 }).add('matte', pipe([[0.13, 1.02, s * 0.165], [0.2, 0.9, s * 0.24]], 0.05, 8, 9), khaki);
    k.add('matte', pipe([[0.19, 0.91, s * 0.235], [0.33, 0.93, s * 0.29], [0.47, 1.0, s * 0.31]], 0.034, 12, 9), skin).add('matte', ball(0.042, 10), skin, { x: 0.49, y: 1.0, z: s * 0.31, s: [1, 0.85, 1.2] });
    k.add('matte', pipe([[0.12, 0.69, s * 0.09], [0.4, 0.71, s * 0.13], [0.46, 0.52, s * 0.14], [0.47, 0.33, s * 0.14]], 0.062, 16, 9), '#5c4527').add('matte', box(0.2, 0.05, 0.085, 0.02), '#2b1a10', { x: 0.52, y: 0.305, z: s * 0.14 });
  }
}
/** Two Sivakasi rockets roped to the roof, and the fire that comes out of them. */
function boosters(k = new Kit()) {
  const flames = new THREE.Group(), stripe = (z: number) => (x: number, y: number, w: number) => { const a = Math.atan2(y - 1.715, w - z) / 6.283, q = (((x * 5.2 + a) % 1) + 1) % 1; return q < 0.4 ? '#d3122f' : q < 0.5 ? '#ffd76a' : q < 0.9 ? '#f3ead6' : '#ffd76a'; };
  const hot = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const outer = hot('#ff6a10', 0.75), inner = hot('#ffe9a0', 1); outer.color.multiplyScalar(2.2); inner.color.multiplyScalar(3);
  for (const s of [-1, 1]) {
    const z = s * 0.3;
    k.add('paint', new THREE.CylinderGeometry(0.075, 0.075, 0.66, 20, 22), stripe(z), { x: -0.62, y: 1.715, z, rz: -Math.PI / 2 });
    k.add('paint', turned([[0, 0.2], [0.02, 0.18], [0.055, 0.09], [0.088, 0], [0, 0]], 20), '#d3122f', { x: -0.29, y: 1.715, z, rz: -Math.PI / 2 });
    for (const x of [-0.94, -0.3]) k.add('steel', new THREE.TorusGeometry(0.077, 0.009, 6, 22), '#e8b64a', { x, y: 1.715, z, ry: Math.PI / 2 });
    k.add('matte', turned([[0.03, 0], [0.05, 0], [0.066, 0.05], [0.055, 0.05], [0.03, 0.01]], 18), '#2a2320', { x: -0.95, y: 1.715, z, rz: Math.PI / 2 });
    // Rope, a wooden cradle, and the stick every rocket has.
    for (const x of [-0.8, -0.45]) { for (const o of [-0.016, 0, 0.016]) k.add('matte', new THREE.TorusGeometry(0.083, 0.008, 5, 20), '#c9a26a', { x: x + o, y: 1.715, z, ry: Math.PI / 2 }); k.add('matte', box(0.07, 0.06, 0.2, 0.012), '#7a4526', { x, y: 1.632, z }); }
    k.add('matte', rod(0.011, 1.0, 0.011, 7), '#c79a5b', { x: -0.72, y: 1.715, z: z + s * 0.084, rz: Math.PI / 2 });
    for (const [m, r, l] of [[outer, 0.115, 1.3], [inner, 0.06, 0.75]] as const) { const f = new THREE.Mesh(new THREE.ConeGeometry(r, l, 14, 1, true).translate(0, l / 2, 0), m); f.rotation.z = Math.PI / 2; f.position.set(-0.985, 1.715, z); f.renderOrder = 4; flames.add(f); }
  }
  for (const x of [-0.8, -0.45]) k.add('matte', pipe([[x, 1.66, -0.3], [x, 1.64, 0], [x, 1.66, 0.3]], 0.012, 8, 6), '#c9a26a');
  flames.visible = false;
  return { parts: k.build().children.slice(), flames };
}
/** How big the auto is, on the road and in every stop. */
export const AUTO = 0.88;
export function autoModel(): AutoModel {
  const real = rickshaw();
  if (real) {
    const k = new Kit(), man = realDriver();
    if (!man) driver(k);
    // Marigolds over the windscreen.
    for (let i = 0; i < 15; i++) { const s = i / 14 - 0.5; k.add('matte', new THREE.IcosahedronGeometry(0.034 + (i % 3) * 0.004, 1), i % 2 ? '#ff7a00' : '#ffb700', { x: 0.7 - (0.25 - s * s) * 0.06, y: 1.44 - (0.25 - s * s) * 0.34, z: s * 0.9, rx: i, ry: i * 2 }); }
    const { parts, flames } = boosters(k), body = new THREE.Group(); body.add(...real.body, ...parts, flames); if (man) body.add(man);
    const wheels = ([[0.98, 0, true], [-0.85, 0.5, false], [-0.85, -0.5, false]] as const).map(([x, z, front]) => {
      const mesh = new THREE.Group(); mesh.add(real.wheel.clone()); mesh.rotation.order = 'YXZ'; mesh.position.set(x, 0.235, z);
      return { mesh, front, r: 0.235 };
    });
    return { body, wheels, flames, real: true, grade: man ? 2 : 1 };
  }
  const k = new Kit();
  const taper = (p: THREE.Vector3) => { const t = Math.max(0, p.x - 0.25); p.z *= 1 - t * 0.44 - t * t * 0.1; };

  // Tub: floor, sides and the long round nose, in one skin.
  const tub = new THREE.Shape();
  tub.moveTo(-1.26, 0.4); tub.lineTo(-1.32, 0.92); tub.quadraticCurveTo(-1.32, 1.0, -1.24, 1.0);
  tub.lineTo(-0.42, 1.0); tub.quadraticCurveTo(-0.34, 1.0, -0.32, 0.9); tub.lineTo(-0.26, 0.56); tub.quadraticCurveTo(-0.24, 0.48, -0.14, 0.48);
  tub.lineTo(0.36, 0.48); tub.quadraticCurveTo(0.46, 0.48, 0.48, 0.6); tub.lineTo(0.54, 1.0); tub.quadraticCurveTo(0.58, 1.09, 0.68, 1.06);
  tub.bezierCurveTo(1.0, 0.98, 1.28, 0.86, 1.3, 0.62); tub.quadraticCurveTo(1.3, 0.44, 1.14, 0.42); tub.lineTo(-1.26, 0.4);
  k.add('paint', shaped(slab(tub, 1.38, 0.07, 14), taper), (x, y) => (y < 0.5 ? '#d18f00' : yellow));
  // Hollow the cabin with a dark well so it reads as open.
  k.add('matte', box(0.74, 0.06, 1.16), '#26242c', { x: 0.1, y: 0.5 });
  // Stripe and sill along the side.
  for (const s of [-1, 1]) {
    k.add('paint', box(0.92, 0.075, 0.03, 0.012), green, { x: -0.8, y: 0.83, z: s * 0.695 });
    k.add('paint', box(0.92, 0.03, 0.03, 0.01), '#fff3dc', { x: -0.8, y: 0.755, z: s * 0.695 });
    k.add('matte', pipe([[-1.24, 0.4, s * 0.68], [-0.2, 0.4, s * 0.7], [0.5, 0.41, s * 0.6]], 0.035, 12), black);
    // Rear mudguards.
    k.add('paint', shaped(new THREE.TorusGeometry(0.34, 0.075, 8, 20, Math.PI), (p) => { p.z *= 1.5; }), '#f0ad00', { x: -0.85, y: 0.29, z: s * 0.6 });
    // Hood posts and the rail a passenger holds.
    k.add('steel', pipe([[0.6, 1.02, s * 0.5], [0.6, 1.4, s * 0.58], [0.5, 1.72, s * 0.6]], 0.024, 14), chrome);
    k.add('steel', pipe([[-0.38, 0.98, s * 0.63], [-0.36, 1.35, s * 0.64], [-0.4, 1.7, s * 0.62]], 0.022, 10), chrome);
    // Mirrors, tail lamps, indicators.
    k.add('steel', pipe([[0.66, 1.1, s * 0.46], [0.74, 1.22, s * 0.66], [0.74, 1.3, s * 0.74]], 0.013, 10, 6), chrome);
    k.add('matte', ball(0.075, 12), black, { x: 0.74, y: 1.34, z: s * 0.76, s: [0.45, 1, 0.8] });
    k.add('lamp', box(0.02, 0.07, 0.11, 0.01), '#ff2a2a', { x: -1.335, y: 0.86, z: s * 0.56 });
    k.add('lamp', ball(0.04, 10), '#ff9a1f', { x: 1.1, y: 0.8, z: s * 0.36 });
  }
  // Front mudguard, headlamp in a chrome ring, bumper.
  k.add('paint', shaped(new THREE.TorusGeometry(0.33, 0.07, 8, 20, Math.PI * 0.95), (p) => { p.z *= 1.7; }), '#f0ad00', { x: 0.98, y: 0.3, rz: 0.08 });
  k.add('steel', turned([[0, 0], [0.13, 0], [0.15, 0.03], [0.14, 0.07], [0.115, 0.075]], 24), chrome, { x: 1.2, y: 0.74, rz: -Math.PI / 2 - 0.12 });
  k.add('lamp', ball(0.115, 16), '#fff0c0', { x: 1.24, y: 0.735, s: [0.45, 1, 1] });
  k.add('steel', pipe([[1.1, 0.47, -0.4], [1.33, 0.46, -0.2], [1.36, 0.46, 0], [1.33, 0.46, 0.2], [1.1, 0.47, 0.4]], 0.022, 16), chrome);
  // Canvas hood: a soft arch with ribs.
  const hood = new THREE.Shape();
  hood.moveTo(-0.7, 0); hood.bezierCurveTo(-0.72, 0.2, -0.56, 0.27, 0, 0.29); hood.bezierCurveTo(0.56, 0.27, 0.72, 0.2, 0.7, 0);
  hood.lineTo(0.64, 0); hood.bezierCurveTo(0.65, 0.15, 0.5, 0.215, 0, 0.23); hood.bezierCurveTo(-0.5, 0.215, -0.65, 0.15, -0.64, 0); hood.lineTo(-0.7, 0);
  const cover = slab(hood, 2.1, 0.025, 14, 14);
  cover.rotateY(Math.PI / 2);
  k.add('matte', shaped(cover, (p) => { p.y += 1.6 + Math.cos(p.x * 21) * 0.008 ; if (p.x < -0.8) p.y -= (p.x + 0.8) ** 2 * 0.35; }), black, { x: -0.24 });
  // A painted visor over the windscreen.
  const visor = slab(hood, 0.2, 0.03, 14);
  visor.rotateY(Math.PI / 2);
  k.add('paint', shaped(visor, (p) => { p.y = p.y * 1.05 + 1.6 - (0.75 + p.x) * 0.02 - (p.x + 0.1) * 0.25; p.z *= 1.03; }), yellow, { x: 0.8, y: -0.08 });
  // Rear canvas with a small window.
  k.add('matte', box(0.05, 0.72, 1.3, 0.02), black, { x: -1.27, y: 1.32 });
  k.add('glass', box(0.02, 0.24, 0.6, 0.01), '#ffffff', { x: -1.3, y: 1.42 });
  k.add('steel', box(0.015, 0.3, 0.68, 0.01), '#3b3942', { x: -1.292, y: 1.42 });
  // Windscreen: frame, glass, wiper, a string of marigolds along the top.
  k.add('matte', pipe([[0.72, 1.06, -0.5], [0.62, 1.66, -0.55], [0.62, 1.68, 0.55], [0.72, 1.06, 0.5]].map((p) => p as [number, number, number]), 0.022, 40), black);
  k.add('glass', shaped(new THREE.PlaneGeometry(1.04, 0.62, 8, 1), (p) => { p.z = 0; }), '#ffffff', { x: 0.67, y: 1.37, ry: Math.PI / 2, rx: 0, rz: 0 });
  k.add('steel', rod(0.007, 0.36), '#22222a', { x: 0.715, y: 1.24, z: 0.12, rx: 0.5 });
  for (let i = 0; i < 11; i++) { const s = i / 10 - 0.5; k.add('matte', new THREE.IcosahedronGeometry(0.045, 1), i % 2 ? '#ff7a00' : '#ffb700', { x: 0.7, y: 1.6 - (0.25 - s * s) * 0.3, z: s * 0.98, rx: i, ry: i * 2 }); }
  // Handlebar and the phone that listens to the road.
  k.add('steel', pipe([[0.42, 1.12, -0.34], [0.5, 1.1, -0.12], [0.5, 1.1, 0.12], [0.42, 1.12, 0.34]], 0.02, 14), chrome);
  for (const s of [-1, 1]) k.add('matte', rod(0.028, 0.13), black, { x: 0.43, y: 1.118, z: s * 0.32, rx: Math.PI / 2, rz: 0.25 });
  k.add('steel', rod(0.026, 0.6), '#7d8791', { x: 0.56, y: 0.82, rz: 0.2 });
  k.add('matte', box(0.03, 0.26, 0.15, 0.014), black, { x: 0.6, y: 1.2, z: 0.24, rz: 0.16 });
  k.add('lamp', box(0.012, 0.225, 0.125, 0.004), '#3fe0cd', { x: 0.582, y: 1.202, z: 0.24, rz: 0.16 });
  // Seats.
  k.add('matte', box(0.62, 0.2, 1.1, 0.07), maroon, { x: -0.8, y: 0.78 });
  k.add('matte', box(0.16, 0.56, 1.1, 0.07), maroon, { x: -1.14, y: 1.12, rz: 0.12 });
  for (let i = -2; i <= 2; i++) k.add('matte', box(0.012, 0.46, 0.012, 0.004), '#ffd23f', { x: -1.05, y: 1.12, z: i * 0.2, rz: 0.12 });
  k.add('matte', box(0.36, 0.14, 0.52, 0.06), maroon, { x: 0.02, y: 0.66 });
  // The driver.
  const khaki = '#c9a05f', skin = '#b8764a';
  k.add('matte', new THREE.CapsuleGeometry(0.17, 0.26, 4, 12), khaki, { x: 0.0, y: 0.98, rz: 0.06, s: [0.82, 1, 1.12] });
  head(k, { skin, hair: '#17100c', style: 'short', moustache: true }, { x: 0.05, y: 1.4, ry: Math.PI / 2 });
  k.add('matte', new THREE.TorusGeometry(0.105, 0.028, 8, 16), '#d8344f', { x: 0.03, y: 1.25, rx: Math.PI / 2 });
  for (const s of [-1, 1]) {
    k.add('matte', pipe([[0.0, 1.14, s * 0.18], [0.16, 1.02, s * 0.29], [0.3, 1.06, s * 0.31]], 0.05, 12), khaki);
    k.add('matte', pipe([[0.3, 1.06, s * 0.31], [0.42, 1.12, s * 0.32]], 0.036, 6), skin);
    k.add('matte', pipe([[0.02, 0.76, s * 0.12], [0.26, 0.78, s * 0.14], [0.3, 0.56, s * 0.14]], 0.066, 12), '#6e5433');
  }
  // The back board, painted like every proud auto's.
  const art = painted(256, 96, 1.5, (c, w, h) => {
    paint(c, w, h, { ...paints.lorry, art: 'sari', base: '#0f6f74', trim: '#f2145a', dot: '#ffd23f' });
    c.fillStyle = '#fff3dc'; c.font = '800 46px "Anek Latin", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Horn OK', w / 2, h / 2 + 1);
  });
  k.keep(panel(1.08, 0.4, art, { x: -1.338, y: 0.66, ry: -Math.PI / 2, rx: 0 }));

  const body = k.build();
  const wheels = ([[0.98, 0, true], [-0.85, 0.6, false], [-0.85, -0.6, false]] as const).map(([x, z, front]) => {
    const mesh = tyre();
    mesh.position.set(x, 0.29, z);
    return { mesh, front, r: 0.3 };
  });
  const { parts, flames } = boosters(), roof = new THREE.Group(); roof.add(...parts, flames); roof.position.y = 0.24; body.add(roof);
  return { body, wheels, flames, grade: 0 };
}
